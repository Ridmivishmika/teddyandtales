'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Truck,
  Clock,
  Lock,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  UserCheck,
  CreditCard,
  ShoppingBag,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { api } from '../../lib/api';
import Navbar from '../../components/Navbar';
import CartDrawer from '../../components/CartDrawer';
import OrderTrackerModal from '../../components/OrderTrackerModal';
import AuthModal from '../../components/AuthModal';
import Toast from '../../components/Toast';
import {
  ALL_USA_SHIPPING_METHODS,
  parseProductShippingMethods,
  parseProductStructuredShipping,
  calculateArrivalRange,
  resolveShippingMethod,
} from '../../lib/shipping';

export default function CheckoutPage() {
  const router = useRouter();

  // Authentication & Cart State
  const [buyerUser, setBuyerUser] = useState(null);
  const [buyerToken, setBuyerToken] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [toasts, setToasts] = useState([]);

  // Checkout Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('CA');
  const [zipCode, setZipCode] = useState('');
  const [selectedShippingMethod, setSelectedShippingMethod] = useState(ALL_USA_SHIPPING_METHODS[0].name);
  const [orderNotes, setOrderNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const showToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Load user & cart on mount
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('teddy_buyer_token');
      const storedUser = localStorage.getItem('teddy_buyer_user');
      const storedCart = localStorage.getItem('teddy_cart');

      if (storedToken && storedUser) {
        const parsed = JSON.parse(storedUser);
        setBuyerToken(storedToken);
        setBuyerUser(parsed);
        setFullName(`${parsed.firstName || ''} ${parsed.lastName || ''}`.trim());
        setEmail(parsed.email || '');
        setPhone(parsed.phoneNumber || '');

        // Try reading stored structured address details first
        try {
          const storedAddr = JSON.parse(localStorage.getItem('teddy_buyer_address_details') || '{}');
          if (storedAddr.streetAddress) setStreetAddress(storedAddr.streetAddress);
          if (storedAddr.city) setCity(storedAddr.city);
          if (storedAddr.state) setState(storedAddr.state);
          if (storedAddr.zipCode) setZipCode(storedAddr.zipCode);
          if (storedAddr.phone) setPhone(storedAddr.phone);
        } catch (e) {
          // ignore
        }

        if (!streetAddress && parsed.address) {
          setStreetAddress(parsed.address);
        }
      }

      if (storedCart) {
        setCartItems(JSON.parse(storedCart));
      }
    } catch (e) {
      console.error('Error loading checkout session:', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const handleLoginSuccess = (user, token) => {
    setBuyerUser(user);
    setBuyerToken(token);
    setFullName(`${user.firstName || ''} ${user.lastName || ''}`.trim());
    setEmail(user.email || '');
    setPhone(user.phoneNumber || '');

    try {
      const storedAddr = JSON.parse(localStorage.getItem('teddy_buyer_address_details') || '{}');
      if (storedAddr.streetAddress) setStreetAddress(storedAddr.streetAddress);
      if (storedAddr.city) setCity(storedAddr.city);
      if (storedAddr.state) setState(storedAddr.state);
      if (storedAddr.zipCode) setZipCode(storedAddr.zipCode);
      if (storedAddr.phone) setPhone(storedAddr.phone);
    } catch (e) {
      // ignore
    }

    if (!streetAddress && user.address) {
      setStreetAddress(user.address);
    }

    localStorage.setItem('teddy_buyer_user', JSON.stringify(user));
    localStorage.setItem('teddy_buyer_token', token);
    showToast(`Welcome back, ${user.firstName}! Ready to complete checkout.`, 'success');
  };

  // Compute item-level dynamic offer prices
  const computedItems = cartItems.map((item) => {
    const hasOffer = Boolean(item.hasOffer);
    const isSingle = hasOffer && item.offerType === 'SINGLE';
    const isVolume = hasOffer && item.offerType === 'BUY_X_GET_Y';
    const discountPct = Number(item.offerDiscountPercent) || 0;
    const minQty = Number(item.offerMinQuantity) || 2;
    const isVolumeUnlocked = isVolume && item.quantity >= minQty;
    const isOfferActive = isSingle || isVolumeUnlocked;

    let unitPrice = Number(item.price);
    if (isOfferActive && discountPct > 0) {
      unitPrice = Number(item.price) * (1 - discountPct / 100);
    }

    const itemRegularTotal = Number(item.price) * item.quantity;
    const itemTotal = unitPrice * item.quantity;
    const itemSavings = itemRegularTotal - itemTotal;

    return {
      ...item,
      hasOffer,
      isSingle,
      isVolume,
      isVolumeUnlocked,
      isOfferActive,
      discountPct,
      minQty,
      effectiveUnitPrice: unitPrice,
      itemTotal,
      itemRegularTotal,
      itemSavings,
    };
  });

  const rawSubtotal = computedItems.reduce((acc, item) => acc + item.itemRegularTotal, 0);
  const discountedSubtotal = computedItems.reduce((acc, item) => acc + item.itemTotal, 0);
  const totalOfferSavings = rawSubtotal - discountedSubtotal;
  const freeShippingThreshold = 30;

  // Catalog products for enriching cart items with fresh shipping configuration
  const [catalogProducts, setCatalogProducts] = useState([]);
  useEffect(() => {
    api.getProducts({ pageSize: 100 }).then((res) => {
      const list = Array.isArray(res) ? res : (Array.isArray(res?.items) ? res.items : []);
      if (list.length > 0) setCatalogProducts(list);
    }).catch(() => {});
  }, []);

  // Enriched cart items with up-to-date shipping options from catalog
  const enrichedCartItems = useMemo(() => {
    return cartItems.map((ci) => {
      const match = catalogProducts.find((p) => p.id === ci.id);
      if (match) {
        return {
          ...ci,
          shippingOptions: match.shippingOptions || ci.shippingOptions,
          shippingMethod: match.shippingMethod || ci.shippingMethod,
          handlingTime: match.handlingTime || ci.handlingTime,
        };
      }
      return ci;
    });
  }, [cartItems, catalogProducts]);

  // Extract Admin Handling Time from products
  const adminHandlingTime = enrichedCartItems.find((i) => Boolean(i.handlingTime))?.handlingTime || '1 Business Day';

  // Collect and display ALL shipping methods included when adding the product(s) - Strictly Deduplicated
  const effectiveShippingOptions = useMemo(() => {
    const methodsList = [];
    const seenKeys = new Set();

    enrichedCartItems.forEach((item) => {
      // 1. Parse structured shipping methods configured in Admin
      const structured = parseProductStructuredShipping(item.shippingOptions, item.shippingMethod);
      if (Array.isArray(structured) && structured.length > 0) {
        structured.forEach((m) => {
          const cleanName = (m.name || 'Standard Shipping').trim();
          const costNum = parseFloat(m.cost) || 0;
          const timeStr = (m.deliveryTime || '3-5 business days').trim();
          const normKey = `${cleanName.toLowerCase()}_${costNum.toFixed(2)}_${timeStr.toLowerCase()}`;
          if (!seenKeys.has(normKey)) {
            seenKeys.add(normKey);
            const resolved = resolveShippingMethod(m);
            methodsList.push({
              ...resolved,
              name: cleanName,
              displayName: cleanName,
              cost: costNum,
              deliveryTime: timeStr,
            });
          }
        });
      } else {
        // 2. Fallback to string methods only if no structured options exist
        const strMethods = parseProductShippingMethods(item.shippingOptions, item.shippingMethod);
        strMethods.forEach((m) => {
          const cleanName = String(m).split(' (')[0].split(' - ')[0].trim();
          const normKey = cleanName.toLowerCase();
          if (!seenKeys.has(normKey)) {
            seenKeys.add(normKey);
            const resolved = resolveShippingMethod(m);
            methodsList.push({
              ...resolved,
              name: cleanName,
              displayName: cleanName,
            });
          }
        });
      }
    });

    if (methodsList.length > 0) {
      return methodsList;
    }
    return ALL_USA_SHIPPING_METHODS.slice(0, 3).map((m) => ({
      ...m,
      displayName: m.name.split(' (')[0],
    }));
  }, [enrichedCartItems]);

  // Auto-select valid shipping method if current selection isn't supported
  useEffect(() => {
    if (effectiveShippingOptions.length > 0) {
      const exists = effectiveShippingOptions.some((m) => m.name === selectedShippingMethod);
      if (!exists) {
        setSelectedShippingMethod(effectiveShippingOptions[0].name);
      }
    }
  }, [effectiveShippingOptions, selectedShippingMethod]);

  // Selected Shipping calculation
  const activeMethodObj = effectiveShippingOptions.find((m) => m.name === selectedShippingMethod) || effectiveShippingOptions[0];
  const isFreeEligible = activeMethodObj.freeEligible && discountedSubtotal >= freeShippingThreshold;
  const shippingCost = isFreeEligible || discountedSubtotal === 0 ? 0 : activeMethodObj.cost;
  const finalTotal = Math.max(0, discountedSubtotal + shippingCost);
  const arrivalText = calculateArrivalRange(activeMethodObj, adminHandlingTime);

  // Handle Order Placement & Stripe Checkout
  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (cartItems.length === 0) {
      setErrorMessage('Your cart is empty. Please add items before checking out.');
      return;
    }

    if (!buyerUser || !buyerToken) {
      setErrorMessage('Please log in or create an account to complete checkout.');
      setIsAuthOpen(true);
      return;
    }

    if (!streetAddress.trim() || !city.trim() || !zipCode.trim()) {
      setErrorMessage('Please provide a complete USA delivery address.');
      return;
    }

    setSubmittingOrder(true);

    try {
      const fullDeliveryAddress = `${streetAddress.trim()}, ${city.trim()}, ${state} ${zipCode.trim()}, United States`;

      const orderPayload = {
        customerName: fullName.trim() || `${buyerUser.firstName} ${buyerUser.lastName}`.trim() || 'Valued Customer',
        customerEmail: email.trim() || buyerUser.email.toLowerCase(),
        shippingAddress: fullDeliveryAddress,
        customerPhone: phone.trim() || buyerUser.phoneNumber || null,
        country: 'US',
        shippingMethod: `${selectedShippingMethod} • Handling: ${adminHandlingTime} • ${arrivalText}`,
        shippingCost: shippingCost,
        items: computedItems.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
          unitPrice: Number(item.effectiveUnitPrice.toFixed(2)),
          productName: item.name,
          productImageUrl: item.imageUrl,
        })),
      };

      // 1. Create order in database
      const createdOrder = await api.createOrder(orderPayload, buyerToken);

      // 2. Initiate Stripe Checkout Session
      try {
        const origin = window.location.origin;
        const successUrl = `${origin}?payment_success=true&order_id=${createdOrder.id}&session_id={CHECKOUT_SESSION_ID}`;
        const cancelUrl = `${origin}/checkout?payment_canceled=true&order_id=${createdOrder.id}`;

        const stripeRes = await api.createStripeCheckoutSession(createdOrder.id, successUrl, cancelUrl);
        const redirectUrl = stripeRes?.sessionUrl || stripeRes?.url;

        if (redirectUrl) {
          // Clear local shopping cart only after Stripe checkout session is ready
          localStorage.removeItem('teddy_cart');
          setCartItems([]);
          showToast('Redirecting to Stripe secure checkout... 💳', 'info');
          window.location.href = redirectUrl;
          return;
        }

        throw new Error('Stripe did not return a valid checkout URL.');
      } catch (stripeErr) {
        setErrorMessage(stripeErr.message || 'Failed to initialize Stripe payment. Please check your Stripe keys.');
        setSubmittingOrder(false);
        return;
      }

      showToast('Order confirmed!', 'success');
      router.push(`/?order_placed=${createdOrder.id}`);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to process checkout. Please try again.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (!isLoaded) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center', color: '#64748b' }}>
          <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🧸</div>
          <div>Loading Checkout...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      {/* Unified Global Store Navbar */}
      <Navbar
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        cartCount={cartItems.reduce((acc, i) => acc + i.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenTracker={() => setIsTrackerOpen(true)}
        buyerUser={buyerUser}
        buyerToken={buyerToken}
        onProfileUpdated={(updated) => setBuyerUser(updated)}
        onLogoutBuyer={() => {
          localStorage.removeItem('teddy_buyer_token');
          localStorage.removeItem('teddy_buyer_user');
          setBuyerToken(null);
          setBuyerUser(null);
          showToast('Signed out of buyer account.', 'info');
        }}
      />

      {/* Main Checkout Body */}
      <main className="container checkout-main-container" style={{ padding: '36px 24px', flex: 1 }}>
        {/* Breadcrumb indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#64748b', marginBottom: '24px' }}>
          <Link href="/" style={{ color: '#64748b', textDecoration: 'none' }}>Store</Link>
          <ChevronRight size={14} />
          <span style={{ color: '#0f172a', fontWeight: '700' }}>Checkout</span>
        </div>

        {cartItems.length === 0 ? (
          /* Empty Cart State */
          <div
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              border: '1px solid #e2e8f0',
              padding: '60px 24px',
              textAlign: 'center',
              maxWidth: '540px',
              margin: '40px auto',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
            }}
          >
            <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🛒</div>
            <h2 style={{ fontSize: '1.4rem', color: '#1e293b', marginBottom: '8px', fontWeight: '800' }}>
              Your shopping cart is empty
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.92rem', marginBottom: '24px' }}>
              You don&apos;t have any items in your cart to checkout yet.
            </p>
            <Link href="/" className="btn-pill btn-primary" style={{ padding: '12px 28px', textDecoration: 'none' }}>
              Browse Plushies & Stationery
            </Link>
          </div>
        ) : (
          /* 2-Column Checkout Layout */
          <div className="checkout-grid" style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '32px', alignItems: 'start' }}>
            {/* LEFT COLUMN: Checkout Form */}
            <div>
              {/* Unauthenticated User Notice Card */}
              {!buyerUser && (
                <div
                  className="checkout-section-card"
                  style={{
                    background: '#fff2f5',
                    border: '1.5px solid #fecdd3',
                    borderRadius: '16px',
                    padding: '20px 24px',
                    marginBottom: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <h3 style={{ margin: '0 0 4px 0', fontSize: '1.05rem', fontWeight: '700', color: '#9f1239' }}>
                      Have an account or need to register?
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#881337' }}>
                      Sign in or create a customer account to save your delivery address and track orders.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-pill btn-primary"
                    onClick={() => setIsAuthOpen(true)}
                    style={{ whiteSpace: 'nowrap', padding: '10px 20px', fontSize: '0.88rem' }}
                  >
                    Log In / Register
                  </button>
                </div>
              )}

              {/* Authenticated User Badge */}
              {buyerUser && (
                <div
                  className="checkout-section-card"
                  style={{
                    background: '#f0fdf4',
                    border: '1.5px solid #bbf7d0',
                    borderRadius: '14px',
                    padding: '14px 20px',
                    marginBottom: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <UserCheck size={22} color="#16a34a" />
                    <div>
                      <div style={{ fontWeight: '700', fontSize: '0.92rem', color: '#166534' }}>
                        Signed in as {buyerUser.firstName} {buyerUser.lastName}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#15803d' }}>
                        {buyerUser.email}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAuthOpen(true)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#15803d',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    Switch Account
                  </button>
                </div>
              )}

              {errorMessage && (
                <div
                  style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    borderRadius: '12px',
                    padding: '14px 18px',
                    fontSize: '0.88rem',
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <AlertCircle size={18} color="#ef4444" style={{ flexShrink: 0 }} />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handlePlaceOrder}>
                {/* Section 1: Customer Contact & Shipping Destination */}
                <div
                  className="checkout-section-card"
                  style={{
                    background: '#ffffff',
                    borderRadius: '18px',
                    border: '1px solid #e2e8f0',
                    padding: '24px',
                    marginBottom: '24px',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.02)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: '#e0f2fe',
                        color: '#0284c7',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '800',
                        fontSize: '0.9rem',
                      }}
                    >
                      1
                    </div>
                    <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '800', color: '#0f172a' }}>
                      Delivery Address (USA)
                    </h3>
                  </div>

                  <div className="checkout-name-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    <div className="form-group">
                      <label className="form-label">Full Name *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        placeholder="e.g. Lily Watson"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Email Address *</label>
                      <input
                        type="email"
                        className="form-input"
                        required
                        placeholder="lily@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Street Address *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      placeholder="e.g. 742 Evergreen Terrace, Apt 4B"
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                    />
                  </div>

                  <div className="checkout-city-state-zip-row" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '14px' }}>
                    <div className="form-group">
                      <label className="form-label">City *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        placeholder="Springfield"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">State *</label>
                      <select
                        className="form-input"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                      >
                        {['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'].map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">ZIP Code *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        placeholder="97477"
                        value={zipCode}
                        onChange={(e) => setZipCode(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="checkout-country-phone-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    <div className="form-group">
                      <label className="form-label">Country</label>
                      <input
                        type="text"
                        className="form-input"
                        value="United States (USA)"
                        disabled
                        style={{ background: '#f8fafc', color: '#64748b' }}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Phone Number (Optional)</label>
                      <input
                        type="tel"
                        className="form-input"
                        placeholder="(555) 000-0000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: USA Shipping Method Selection & Handling Time */}
                <div
                  className="checkout-section-card"
                  style={{
                    background: '#ffffff',
                    borderRadius: '18px',
                    border: '1px solid #e2e8f0',
                    padding: '24px',
                    marginBottom: '24px',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.02)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: '#fef3c7',
                        color: '#b45309',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '800',
                        fontSize: '0.9rem',
                      }}
                    >
                      2
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '800', color: '#0f172a' }}>
                        Shipping Method
                      </h3>
                      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        Fast USA delivery options
                      </span>
                    </div>
                  </div>

                  {/* Handling Time configured by Admin banner */}
                  <div
                    style={{
                      background: '#f0fdf4',
                      border: '1.5px solid #bbf7d0',
                      borderRadius: '12px',
                      padding: '12px 16px',
                      marginBottom: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <Clock size={20} color="#16a34a" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: '700', color: '#166534' }}>
                        Store Handling Time: {adminHandlingTime}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#15803d' }}>
                        Order is packaged and prepared for carrier pickup within {adminHandlingTime}.
                      </div>
                    </div>
                  </div>

                  {/* Shipping Options Radio List (Displays ONLY Admin-enabled methods for items in cart) */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {effectiveShippingOptions.map((method) => {
                      const isFree = method.freeEligible && discountedSubtotal >= freeShippingThreshold;
                      const isSelected = selectedShippingMethod === method.name;
                      const methodArrival = calculateArrivalRange(method, adminHandlingTime);

                      return (
                        <label
                          key={method.id}
                          style={{
                            display: 'block',
                            padding: '14px 18px',
                            borderRadius: '14px',
                            border: isSelected ? '2px solid var(--primary)' : '1px solid #cbd5e1',
                            background: isSelected ? '#fff2f5' : '#ffffff',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            boxShadow: isSelected ? '0 2px 10px rgba(236, 72, 153, 0.12)' : 'none',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <input
                                type="radio"
                                name="usaShippingMethod"
                                checked={isSelected}
                                onChange={() => setSelectedShippingMethod(method.name)}
                                style={{ accentColor: 'var(--primary)' }}
                              />
                              <div>
                                <span style={{ fontSize: '0.92rem', fontWeight: isSelected ? '800' : '600', color: '#1e293b' }}>
                                  {method.displayName || method.name.split(' (')[0]}
                                </span>
                                <div style={{ fontSize: '0.8rem', color: isSelected ? '#be185d' : '#64748b', fontWeight: '600', marginTop: '2px' }}>
                                  📅 {methodArrival} {method.deliveryTime ? `• ⏱️ ${method.deliveryTime}` : ''}
                                </div>
                              </div>
                            </div>

                            <span
                              style={{
                                fontSize: '0.95rem',
                                fontWeight: '800',
                                color: isFree ? '#10b981' : 'var(--primary)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {isFree ? 'FREE' : `$${method.cost.toFixed(2)}`}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Submit Action Button */}
                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="btn-pill"
                  style={{
                    width: '100%',
                    justifyContent: 'center',
                    padding: '16px',
                    fontSize: '1.1rem',
                    fontWeight: '800',
                    background: '#635bff',
                    color: '#ffffff',
                    border: 'none',
                    boxShadow: '0 4px 15px rgba(99, 91, 255, 0.35)',
                    cursor: submittingOrder ? 'not-allowed' : 'pointer',
                  }}
                >
                  <Lock size={18} />
                  <span>
                    {submittingOrder ? 'Connecting to Stripe...' : `Pay with Stripe ($${finalTotal.toFixed(2)}) 💳`}
                  </span>
                </button>
              </form>
            </div>

            {/* RIGHT COLUMN: Order Summary */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '20px',
                border: '1px solid #e2e8f0',
                padding: '24px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
                position: 'sticky',
                top: '90px',
              }}
            >
              <h3 style={{ margin: '0 0 16px 0', fontSize: '1.2rem', fontWeight: '800', color: '#0f172a' }}>
                Order Summary ({cartItems.reduce((acc, i) => acc + i.quantity, 0)})
              </h3>

              {/* Items List */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  maxHeight: '340px',
                  overflowY: 'auto',
                  marginBottom: '20px',
                  paddingRight: '4px',
                }}
              >
                {computedItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '8px 0',
                      borderBottom: '1px solid #f1f5f9',
                    }}
                  >
                    <div
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '10px',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        position: 'relative',
                      }}
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <span style={{ fontSize: '1.4rem' }}>🧸</span>
                      )}
                      <span
                        style={{
                          position: 'absolute',
                          top: 0,
                          right: 0,
                          background: '#0f172a',
                          color: 'white',
                          fontSize: '0.68rem',
                          fontWeight: '800',
                          padding: '1px 5px',
                          borderBottomLeftRadius: '6px',
                        }}
                      >
                        x{item.quantity}
                      </span>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: '700',
                          fontSize: '0.88rem',
                          color: '#1e293b',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        Qty: {item.quantity} &bull; ${item.effectiveUnitPrice.toFixed(2)}/ea
                      </div>
                      {item.isOfferActive && (
                        <span style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: '700' }}>
                          🎉 {item.isSingle ? item.offerName || 'Special Offer' : `Buy ${item.minQty}+ Deal`}: {item.discountPct}% OFF
                        </span>
                      )}
                    </div>

                    <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '0.92rem', textAlign: 'right' }}>
                      ${item.itemTotal.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.9rem', marginBottom: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                  <span>Items Subtotal</span>
                  <span>${rawSubtotal.toFixed(2)}</span>
                </div>

                {totalOfferSavings > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a', fontWeight: '700' }}>
                    <span>Promotional Savings</span>
                    <span>-${totalOfferSavings.toFixed(2)}</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                  <span>Shipping Fee</span>
                  <span style={{ fontWeight: isFreeEligible ? '700' : 'normal', color: isFreeEligible ? '#10b981' : '#1e293b' }}>
                    {shippingCost === 0 ? 'FREE' : `$${shippingCost.toFixed(2)}`}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: '800',
                    fontSize: '1.3rem',
                    color: '#0f172a',
                    paddingTop: '12px',
                    borderTop: '2px solid #f1f5f9',
                  }}
                >
                  <span>Total (USD)</span>
                  <span style={{ color: 'var(--primary)' }}>${finalTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Method below Order Summary */}
              <div
                style={{
                  border: '1.5px solid #c7d2fe',
                  background: '#f8f9ff',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  marginBottom: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CreditCard size={18} color="#635bff" />
                    <span style={{ fontWeight: '800', fontSize: '0.88rem', color: '#0f172a' }}>
                      Stripe Secure Checkout
                    </span>
                  </div>
                  <span
                    style={{
                      background: '#635bff',
                      color: '#ffffff',
                      fontWeight: '900',
                      fontSize: '0.68rem',
                      padding: '2px 7px',
                      borderRadius: '5px',
                      letterSpacing: '0.5px',
                    }}
                  >
                    STRIPE
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569', lineHeight: '1.45' }}>
                  Supports all major credit &amp; debit cards (Visa, Mastercard, AMEX), plus Apple Pay and Google Pay. You will be redirected to Stripe&apos;s hosted payment page.
                </p>
              </div>

              {/* Trust Badges */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '14px',
                  fontSize: '0.78rem',
                  color: '#64748b',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={15} color="#16a34a" />
                  <span>Encrypted Stripe checkout protection</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={15} color="#16a34a" />
                  <span>Real-time tracking link with every order</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={15} color="#16a34a" />
                  <span>30-Day happiness & quality guarantee</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQty={(productId, newQty) => {
          if (newQty <= 0) {
            setCartItems((prev) => {
              const updated = prev.filter((i) => i.id !== productId);
              localStorage.setItem('teddy_cart', JSON.stringify(updated));
              return updated;
            });
            return;
          }
          setCartItems((prev) => {
            const updated = prev.map((i) => (i.id === productId ? { ...i, quantity: newQty } : i));
            localStorage.setItem('teddy_cart', JSON.stringify(updated));
            return updated;
          });
        }}
        onRemoveItem={(productId) => {
          setCartItems((prev) => {
            const updated = prev.filter((i) => i.id !== productId);
            localStorage.setItem('teddy_cart', JSON.stringify(updated));
            return updated;
          });
        }}
        onClearCart={() => {
          setCartItems([]);
          localStorage.removeItem('teddy_cart');
        }}
        buyerUser={buyerUser}
        buyerToken={buyerToken}
        onOpenAuth={() => setIsAuthOpen(true)}
        showToast={showToast}
        onOrderPlaced={(order) => {
          router.push(`/orders`);
        }}
      />

      {/* Order Tracker Modal */}
      <OrderTrackerModal
        isOpen={isTrackerOpen}
        onClose={() => setIsTrackerOpen(false)}
      />

      {/* Auth Modal for Unauthenticated Users */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        showToast={showToast}
      />

      {/* Toast notifications */}
      <Toast toasts={toasts} />
    </div>
  );
}

