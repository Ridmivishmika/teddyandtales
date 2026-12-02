'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Package,
  Truck,
  ExternalLink,
  Copy,
  Check,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  ShoppingBag,
  MapPin,
  Calendar,
  Search,
} from 'lucide-react';
import { api } from '../../lib/api';
import { loadUserCart, saveUserCart, clearUserCart } from '../../lib/cartUtils';
import { formatShippingAddress } from '../../lib/orderUtils';
import Navbar from '../../components/Navbar';
import CartDrawer from '../../components/CartDrawer';
import OrderTrackerModal from '../../components/OrderTrackerModal';
import AuthModal from '../../components/AuthModal';
import Toast from '../../components/Toast';

export default function BuyerOrdersPage() {
  const router = useRouter();

  // Authentication State
  const [buyerUser, setBuyerUser] = useState(null);
  const [buyerToken, setBuyerToken] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Cart & Modals State
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [navbarSearchTerm, setNavbarSearchTerm] = useState('');

  // Orders State
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedTracking, setCopiedTracking] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  // Load user session and cart on mount
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('teddy_buyer_token');
      const storedUser = localStorage.getItem('teddy_buyer_user');

      if (storedToken && storedUser) {
        const parsed = JSON.parse(storedUser);
        setBuyerToken(storedToken);
        setBuyerUser(parsed);
        setCartItems(loadUserCart(parsed));
      }
    } catch (e) {
      console.error('Error loading session or cart:', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Fetch orders when token becomes available with background auto-refresh
  useEffect(() => {
    if (buyerToken) {
      loadOrders();

      // Auto-refresh orders every 15 seconds
      const interval = setInterval(() => {
        loadOrders(true);
      }, 15000);

      // Refresh when user returns to window/tab
      const handleFocus = () => {
        loadOrders(true);
      };
      window.addEventListener('focus', handleFocus);

      return () => {
        clearInterval(interval);
        window.removeEventListener('focus', handleFocus);
      };
    } else if (isLoaded && !buyerToken) {
      setLoading(false);
    }
  }, [buyerToken, isLoaded]);

  const loadOrders = async (isBackground = false) => {
    if (!buyerToken) return;
    if (!isBackground) {
      setLoading(true);
      setError('');
    }
    try {
      const res = await api.getMyOrders(buyerToken);
      setOrders(Array.isArray(res) ? res : []);
    } catch (err) {
      if (!isBackground) {
        setError(err.message || 'Unable to retrieve your orders. Please try again.');
      }
    } finally {
      if (!isBackground) {
        setLoading(false);
      }
    }
  };

  // Cart Handlers
  const handleUpdateCartQty = (productId, newQty) => {
    if (newQty <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    setCartItems((prev) => {
      const updated = prev.map((item) => (item.id === productId ? { ...item, quantity: newQty } : item));
      saveUserCart(buyerUser, updated);
      return updated;
    });
  };

  const handleRemoveFromCart = (productId) => {
    setCartItems((prev) => {
      const updated = prev.filter((item) => item.id !== productId);
      saveUserCart(buyerUser, updated);
      return updated;
    });
    showToast('Item removed from cart', 'info');
  };

  const handleClearCart = () => {
    setCartItems([]);
    clearUserCart(buyerUser);
  };

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const handleCopyTracking = (trackingNum) => {
    if (!trackingNum) return;
    navigator.clipboard.writeText(trackingNum);
    setCopiedTracking(trackingNum);
    showToast(`Copied tracking number: ${trackingNum}`, 'success');
    setTimeout(() => setCopiedTracking(''), 2500);
  };

  const handleLogout = () => {
    localStorage.removeItem('teddy_buyer_token');
    localStorage.removeItem('teddy_buyer_user');
    setBuyerToken(null);
    setBuyerUser(null);
    setCartItems([]);
    setOrders([]);
    showToast('Signed out of customer account.', 'info');
  };

  // Status Badge Helper
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Delivered':
        return {
          bg: '#dcfce7',
          color: '#15803d',
          label: 'Delivered',
          icon: <CheckCircle size={14} />,
        };
      case 'Shipped':
        return {
          bg: '#dbeafe',
          color: '#1d4ed8',
          label: 'Shipped',
          icon: <Truck size={14} />,
        };
      case 'Processing':
        return {
          bg: '#fef3c7',
          color: '#b45309',
          label: 'Processing',
          icon: <Clock size={14} />,
        };
      case 'Cancelled':
        return {
          bg: '#fee2e2',
          color: '#b91c1c',
          label: 'Cancelled',
          icon: <AlertCircle size={14} />,
        };
      default:
        return {
          bg: '#f1f5f9',
          color: '#475569',
          label: status || 'Pending',
          icon: <Clock size={14} />,
        };
    }
  };

  const steps = ['Pending', 'Processing', 'Shipped', 'Delivered'];

  // Filtered orders (Only display confirmed, paid orders in the customer portal)
  const filteredOrders = useMemo(() => {
    const activeSearch = searchQuery.trim() || navbarSearchTerm.trim();
    return orders.filter((o) => {
      // Show ONLY orders after payment is completed
      const isPaid = String(o.paymentStatus || '').toLowerCase() === 'paid';
      if (!isPaid) return false;

      // Status filter
      if (statusFilter === 'ACTIVE') {
        if (o.orderStatus === 'Delivered' || o.orderStatus === 'Cancelled') return false;
      } else if (statusFilter === 'SHIPPED') {
        if (o.orderStatus !== 'Shipped') return false;
      } else if (statusFilter === 'DELIVERED') {
        if (o.orderStatus !== 'Delivered') return false;
      }

      // Search query (Order ID, product name, or tracking number)
      if (activeSearch) {
        const q = activeSearch.toLowerCase();
        const matchesId = o.id.toLowerCase().includes(q);
        const matchesTracking = o.trackingNumber && o.trackingNumber.toLowerCase().includes(q);
        const matchesItems = o.items && o.items.some((i) => i.productName && i.productName.toLowerCase().includes(q));
        if (!matchesId && !matchesTracking && !matchesItems) return false;
      }

      return true;
    });
  }, [orders, statusFilter, searchQuery, navbarSearchTerm]);

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      {/* Unified Global Store Navbar */}
      <Navbar
        searchTerm={navbarSearchTerm}
        setSearchTerm={setNavbarSearchTerm}
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenTracker={() => setIsTrackerOpen(true)}
        buyerUser={buyerUser}
        buyerToken={buyerToken}
        onLogoutBuyer={handleLogout}
        onProfileUpdated={(updated) => setBuyerUser(updated)}
      />

      {/* Main Page Content */}
      <main className="container orders-container" style={{ flex: 1, padding: '36px 20px', maxWidth: '1050px', margin: '0 auto', width: '100%' }}>
        {/* Page Banner / Title */}
        <div
          className="orders-banner"
          style={{
            background: 'linear-gradient(135deg, #ffffff 0%, #fdf2f8 100%)',
            border: '1.5px solid #fce7f3',
            borderRadius: '24px',
            padding: '28px 32px',
            marginBottom: '28px',
            boxShadow: '0 4px 20px rgba(236, 72, 153, 0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  background: '#fce7f3',
                  color: 'var(--primary)',
                  fontSize: '0.75rem',
                  fontWeight: '800',
                  padding: '3px 10px',
                  borderRadius: '20px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                Customer Portal 🧸
              </span>
              {buyerUser && (
                <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                  Signed in as <strong>{buyerUser.email}</strong>
                </span>
              )}
            </div>
            <h1 style={{ fontSize: '2rem', fontWeight: '800', color: '#1e293b', margin: '0 0 6px' }}>
              My Purchases & Order History
            </h1>
            <p style={{ color: '#64748b', fontSize: '0.92rem', margin: 0, maxWidth: '560px' }}>
              Track the progress of your shipments, view purchased plushies and stationery, and copy your live carrier tracking codes.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <Link
              href="/#catalog-section"
              className="btn-pill btn-primary"
              style={{
                textDecoration: 'none',
                padding: '10px 20px',
                fontSize: '0.88rem',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <ShoppingBag size={16} />
              <span>Continue Shopping</span>
            </Link>
          </div>
        </div>

        {/* Not Logged In View */}
        {!buyerToken && isLoaded && (
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid #e2e8f0',
              borderRadius: '20px',
              padding: '60px 24px',
              textAlign: 'center',
              boxShadow: '0 4px 14px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontSize: '3.5rem', marginBottom: '16px' }}>🔒</div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1e293b', marginBottom: '10px' }}>
              Please Sign In to View Your Orders
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.95rem', maxWidth: '460px', margin: '0 auto 24px' }}>
              Sign in with the email address you used during checkout to view all your purchased products, real-time fulfillment status, and carrier tracking numbers.
            </p>
            <button
              type="button"
              className="btn-pill btn-primary"
              onClick={() => setIsAuthOpen(true)}
              style={{ padding: '12px 32px', fontSize: '0.95rem', fontWeight: '700' }}
            >
              Sign In / Create Account
            </button>
          </div>
        )}

        {/* Loading View */}
        {buyerToken && loading && orders.length === 0 && (
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '20px',
              padding: '80px 20px',
              textAlign: 'center',
              color: '#64748b',
            }}
          >
            <RefreshCw size={36} className="spin-animation" style={{ color: 'var(--primary)', margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: '1.15rem', color: '#1e293b', marginBottom: '6px' }}>Loading your purchase records...</h3>
            <p style={{ fontSize: '0.88rem', margin: 0 }}>Connecting with live order tracking services</p>
          </div>
        )}

        {/* Error State */}
        {buyerToken && error && (
          <div
            style={{
              background: '#fff5f5',
              border: '1.5px solid #fed7d7',
              color: '#c53030',
              padding: '20px',
              borderRadius: '16px',
              marginBottom: '24px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontWeight: '700', marginBottom: '4px' }}>Could not load purchases</div>
            <div style={{ fontSize: '0.9rem' }}>{error}</div>
            <button
              type="button"
              onClick={loadOrders}
              className="btn-pill"
              style={{ marginTop: '12px', background: '#c53030', color: '#fff', border: 'none', padding: '6px 16px', fontSize: '0.82rem' }}
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {buyerToken && !loading && orders.length === 0 && !error && (
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid #e2e8f0',
              borderRadius: '20px',
              padding: '60px 24px',
              textAlign: 'center',
              boxShadow: '0 4px 14px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontSize: '3.5rem', marginBottom: '16px' }}>🛍️</div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#1e293b', marginBottom: '8px' }}>
              No purchases found yet!
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.92rem', maxWidth: '420px', margin: '0 auto 24px' }}>
              You haven't placed any orders yet. Discover our adorable plushies, kawaii gel pens, and charming storybooks!
            </p>
            <Link
              href="/#catalog-section"
              className="btn-pill btn-primary"
              style={{ textDecoration: 'none', padding: '12px 28px', fontWeight: '700', fontSize: '0.92rem' }}
            >
              Explore the Cute Catalog
            </Link>
          </div>
        )}

        {/* Active Orders List with Filter Toolbar */}
        {buyerToken && orders.length > 0 && (
          <>
            {/* Filter and Search Bar */}
            <div
              className="orders-filter-bar"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '14px 20px',
                marginBottom: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '14px',
              }}
            >
              {/* Filter Tabs */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { id: 'ALL', label: `All Orders (${orders.length})` },
                  { id: 'ACTIVE', label: 'Processing & Pending' },
                  { id: 'SHIPPED', label: 'In Transit / Shipped 🚚' },
                  { id: 'DELIVERED', label: 'Delivered ✅' },
                ].map((tab) => {
                  const isActive = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      style={{
                        background: isActive ? 'var(--primary)' : '#f1f5f9',
                        color: isActive ? '#ffffff' : '#475569',
                        border: 'none',
                        padding: '6px 14px',
                        borderRadius: '20px',
                        fontSize: '0.82rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Search input */}
              <div style={{ position: 'relative', minWidth: '240px' }}>
                <Search size={15} style={{ position: 'absolute', left: '12px', top: '11px', color: '#94a3b8' }} />
                <input
                  type="text"
                  placeholder="Filter by product name or order #..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input"
                  style={{
                    paddingLeft: '34px',
                    paddingTop: '7px',
                    paddingBottom: '7px',
                    fontSize: '0.82rem',
                    width: '100%',
                  }}
                />
              </div>
            </div>

            {/* Orders Cards */}
            {filteredOrders.length === 0 ? (
              <div
                style={{
                  background: '#ffffff',
                  border: '1px dashed #cbd5e1',
                  borderRadius: '16px',
                  padding: '40px 20px',
                  textAlign: 'center',
                  color: '#64748b',
                }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🔍</div>
                <div style={{ fontWeight: '700', color: '#1e293b' }}>No orders match this filter</div>
                <div style={{ fontSize: '0.85rem', marginTop: '4px' }}>Try switching tabs or clearing your search term.</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {filteredOrders.map((order) => {
                  const badge = getStatusBadge(order.orderStatus);
                  const currentStepIdx = steps.indexOf(order.orderStatus);
                  const isShippedOrDelivered = order.orderStatus === 'Shipped' || order.orderStatus === 'Delivered';

                  return (
                    <div
                      key={order.id}
                      style={{
                        background: '#ffffff',
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '20px',
                        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)',
                        overflow: 'hidden',
                        transition: 'box-shadow 0.2s ease',
                      }}
                    >
                      {/* Order Card Header */}
                      <div
                        className="orders-card-header"
                        style={{
                          background: '#f8fafc',
                          borderBottom: '1.5px solid #e2e8f0',
                          padding: '16px 24px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '14px',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: '600' }}>
                              Order Reference
                            </span>
                            <span style={{ fontFamily: 'monospace', fontWeight: '800', fontSize: '1.05rem', color: '#0f172a' }}>
                              #{order.id.slice(0, 8).toUpperCase()}
                            </span>
                            <span
                              style={{
                                background: badge.bg,
                                color: badge.color,
                                fontSize: '0.78rem',
                                fontWeight: '700',
                                padding: '3px 12px',
                                borderRadius: '20px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                              }}
                            >
                              {badge.icon}
                              <span>{badge.label}</span>
                            </span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '4px' }}>
                            Placed on {new Date(order.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Total Paid</div>
                          <div style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--primary)' }}>
                            ${Number(order.totalAmount).toFixed(2)}
                          </div>
                        </div>
                      </div>

                      {/* Fulfillment Progress Stepper */}
                      <div className="orders-stepper-wrap" style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
                          {steps.map((st, idx) => {
                            const isCompleted = currentStepIdx >= idx;
                            const isCurrent = currentStepIdx === idx;
                            return (
                              <div
                                key={st}
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  flex: 1,
                                  position: 'relative',
                                }}
                              >
                                <div
                                  style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    background: isCompleted ? 'var(--primary)' : '#edf2f7',
                                    color: isCompleted ? '#ffffff' : '#94a3b8',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: '800',
                                    fontSize: '0.82rem',
                                    marginBottom: '6px',
                                    boxShadow: isCurrent ? '0 0 0 4px rgba(236, 72, 153, 0.2)' : 'none',
                                    transition: 'all 0.2s ease',
                                  }}
                                >
                                  {isCompleted ? '✓' : idx + 1}
                                </div>
                                <span
                                  style={{
                                    fontSize: '0.78rem',
                                    fontWeight: isCompleted ? '700' : '500',
                                    color: isCompleted ? '#1e293b' : '#94a3b8',
                                  }}
                                >
                                  {st}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* TRACKING NUMBER CARD (Displayed when Shipped or Tracking is available) */}
                      {(isShippedOrDelivered || order.trackingNumber) && (
                        <div
                          className="orders-tracking-card"
                          style={{
                            margin: '18px 24px 0',
                            padding: '16px 20px',
                            background: 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)',
                            border: '1.5px solid #bfdbfe',
                            borderRadius: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '14px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div
                              style={{
                                width: '44px',
                                height: '44px',
                                borderRadius: '12px',
                                background: '#2563eb',
                                color: '#ffffff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                boxShadow: '0 4px 10px rgba(37, 99, 235, 0.2)',
                              }}
                            >
                              <Truck size={22} />
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span
                                  style={{
                                    background: '#dbeafe',
                                    color: '#1e40af',
                                    fontSize: '0.72rem',
                                    fontWeight: '800',
                                    padding: '2px 8px',
                                    borderRadius: '4px',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px',
                                  }}
                                >
                                  {order.shippingCarrier || 'USPS'}
                                </span>
                                <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#1e3a8a' }}>
                                  Carrier Tracking Code
                                </span>
                              </div>

                              {order.trackingNumber ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                                  <span style={{ fontFamily: 'monospace', fontWeight: '800', fontSize: '1.15rem', color: '#0f172a' }}>
                                    {order.trackingNumber}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyTracking(order.trackingNumber)}
                                    style={{
                                      background: '#ffffff',
                                      border: '1px solid #cbd5e1',
                                      borderRadius: '6px',
                                      padding: '3px 9px',
                                      fontSize: '0.75rem',
                                      fontWeight: '600',
                                      color: copiedTracking === order.trackingNumber ? '#16a34a' : '#475569',
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                    }}
                                    title="Copy tracking number"
                                  >
                                    {copiedTracking === order.trackingNumber ? (
                                      <>
                                        <Check size={13} /> Copied!
                                      </>
                                    ) : (
                                      <>
                                        <Copy size={13} /> Copy
                                      </>
                                    )}
                                  </button>
                                </div>
                              ) : (
                                <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>
                                  Your package has been prepared. Carrier tracking number will be posted here shortly.
                                </div>
                              )}

                              {order.shippedAt && (
                                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '3px' }}>
                                  Dispatched on {new Date(order.shippedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                                </div>
                              )}
                            </div>
                          </div>

                          {order.trackingUrl && (
                            <a
                              href={order.trackingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-pill"
                              style={{
                                background: '#2563eb',
                                color: '#ffffff',
                                padding: '9px 20px',
                                fontSize: '0.85rem',
                                fontWeight: '700',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                boxShadow: '0 2px 10px rgba(37, 99, 235, 0.25)',
                              }}
                            >
                              <span>Track on {order.shippingCarrier || 'Carrier'}</span>
                              <ExternalLink size={14} />
                            </a>
                          )}
                        </div>
                      )}

                      {/* Purchased Items Section */}
                      <div style={{ padding: '20px 24px' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: '700', color: '#475569', marginBottom: '12px' }}>
                          Purchased Products ({order.items?.length || 0})
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {order.items?.map((item, idx) => (
                            <div
                              key={item.id || idx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 16px',
                                background: '#f8fafc',
                                borderRadius: '14px',
                                border: '1px solid #f1f5f9',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                {item.productImageUrl ? (
                                  <img
                                    src={item.productImageUrl}
                                    alt={item.productName || 'Product'}
                                    style={{
                                      width: '52px',
                                      height: '52px',
                                      objectFit: 'cover',
                                      borderRadius: '12px',
                                      border: '1px solid #e2e8f0',
                                    }}
                                  />
                                ) : (
                                  <div
                                    style={{
                                      width: '52px',
                                      height: '52px',
                                      borderRadius: '12px',
                                      background: '#e2e8f0',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '1.4rem',
                                    }}
                                  >
                                    🧸
                                  </div>
                                )}
                                <div>
                                  <div style={{ fontWeight: '700', fontSize: '0.95rem', color: '#1e293b' }}>
                                    {item.productName || 'Cute Item'}
                                  </div>
                                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
                                    Qty: <strong>{item.quantity}</strong> × ${Number(item.unitPrice).toFixed(2)}
                                  </div>
                                </div>
                              </div>

                              <div style={{ fontWeight: '800', fontSize: '1rem', color: '#0f172a' }}>
                                ${Number(item.lineTotal || item.unitPrice * item.quantity).toFixed(2)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Card Details Footer */}
                      <div
                        style={{
                          padding: '14px 24px',
                          background: '#f8fafc',
                          borderTop: '1px solid #e2e8f0',
                          fontSize: '0.82rem',
                          color: '#64748b',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <MapPin size={14} style={{ color: '#94a3b8' }} />
                          <span>
                            <strong>Ship to:</strong> {formatShippingAddress(order.shippingAddress)}
                          </span>
                        </div>
                        {order.shippingMethod && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Truck size={14} style={{ color: '#94a3b8' }} />
                            <span>
                              <strong>Shipping Method:</strong> {order.shippingMethod}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer
        style={{
          background: '#ffffff',
          borderTop: '1px solid #e2e8f0',
          padding: '24px',
          textAlign: 'center',
          fontSize: '0.82rem',
          color: '#94a3b8',
        }}
      >
        © {new Date().getFullYear()} Teddy and Tales — Handcrafted with warmth for children and story lovers.
      </footer>

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveFromCart}
        onClearCart={handleClearCart}
        buyerUser={buyerUser}
        buyerToken={buyerToken}
        onOpenAuth={() => setIsAuthOpen(true)}
        showToast={showToast}
        onOrderPlaced={() => {
          loadOrders();
        }}
      />

      {/* Order Tracker Modal */}
      <OrderTrackerModal
        isOpen={isTrackerOpen}
        onClose={() => setIsTrackerOpen(false)}
      />

      {/* Auth Modal for signing in if not logged in */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(user, token) => {
          setBuyerUser(user);
          setBuyerToken(token);
          setCartItems(loadUserCart(user));
          loadOrders();
        }}
        showToast={showToast}
      />

      <Toast toasts={toasts} />
    </div>
  );
}
