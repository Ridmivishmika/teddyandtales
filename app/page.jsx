'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import CartDrawer from '../components/CartDrawer';
import AuthModal from '../components/AuthModal';
import OrderTrackerModal from '../components/OrderTrackerModal';
import Toast from '../components/Toast';
import { api } from '../lib/api';
import { loadUserCart, saveUserCart, clearUserCart } from '../lib/cartUtils';
import { Sparkles, SlidersHorizontal, Package, RefreshCw } from 'lucide-react';

export default function StorefrontPage() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [sortBy, setSortBy] = useState('featured');

  // Modals & Drawers
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [recentOrderCode, setRecentOrderCode] = useState('');

  // Cart & Buyer State
  const [cartItems, setCartItems] = useState([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [buyerUser, setBuyerUser] = useState(null);
  const [buyerToken, setBuyerToken] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Load Buyer session and Cart from localStorage on mount
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('teddy_buyer_token');
      const storedUser = localStorage.getItem('teddy_buyer_user');
      if (storedToken && storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setBuyerToken(storedToken);
        setBuyerUser(parsedUser);
        setCartItems(loadUserCart(parsedUser));

        // Verify stored session still exists in PostgreSQL; clear stale sessions automatically
        api.getCurrentUser(storedToken).catch((err) => {
          const msg = (err?.message || '').toLowerCase();
          if (msg.includes('not found') || msg.includes('unauthorized')) {
            localStorage.removeItem('teddy_buyer_token');
            localStorage.removeItem('teddy_buyer_user');
            clearUserCart(parsedUser);
            setBuyerToken(null);
            setBuyerUser(null);
            setCartItems([]);
          }
        });
      }
    } catch (e) {
      console.error('Error loading stored state:', e);
    } finally {
      setCartLoaded(true);
    }
  }, []);

  // Save Cart to localStorage whenever changed (only when logged in)
  useEffect(() => {
    if (!cartLoaded || !buyerUser || !buyerToken) return;
    saveUserCart(buyerUser, cartItems);
  }, [cartItems, cartLoaded, buyerUser, buyerToken]);

  const showToast = (message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  // Fetch catalog (with background auto-refresh support)
  const loadCatalog = async (isBackground = false) => {
    if (!isBackground) {
      setLoading(true);
      setError(null);
    }
    try {
      const [prodRes, catRes] = await Promise.allSettled([
        api.getProducts(),
        api.getCategories(),
      ]);

      if (prodRes.status === 'fulfilled') {
        const list = prodRes.value.items || prodRes.value || [];
        setProducts(list);
      } else if (!isBackground) {
        throw new Error(prodRes.reason?.message || 'Failed to load products');
      }

      if (catRes.status === 'fulfilled') {
        setCategories(catRes.value || []);
      }
    } catch (err) {
      if (!isBackground) {
        setError(err.message || 'Unable to connect to Teddy and Tales backend API.');
      }
    } finally {
      if (!isBackground) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadCatalog();

    // Auto-refresh catalog every 20 seconds
    const interval = setInterval(() => {
      loadCatalog(true);
    }, 20000);

    // Refresh when user returns to window/tab
    const handleFocus = () => {
      loadCatalog(true);
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Handle return from Stripe Checkout
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const paymentSuccess = params.get('payment_success');
    const paymentCanceled = params.get('payment_canceled');
    const orderId = params.get('order_id');
    const sessionId = params.get('session_id');
    const orderPlaced = params.get('order_placed');

    const clearPaidCart = () => {
      try {
        const rawUser = localStorage.getItem('teddy_buyer_user');
        if (rawUser) {
          clearUserCart(JSON.parse(rawUser));
        }
      } catch {
        // ignore
      }
      setCartItems([]);
    };

    if (orderPlaced) {
      clearPaidCart();
      showToast('🎉 Order placed successfully! You can track your order anytime.', 'success');
      setRecentOrderCode(orderPlaced);
      setIsTrackerOpen(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (paymentSuccess === 'true' && orderId) {
      clearPaidCart();
      if (sessionId) {
        api.verifyStripeSession(sessionId, orderId)
          .then((res) => {
            showToast('🎉 Payment successful via Stripe! Order confirmed.', 'success');
          })
          .catch(() => {
            showToast('Order confirmed. Verifying Stripe status...', 'info');
          });
      } else {
        showToast('🎉 Order placed successfully!', 'success');
      }
      setRecentOrderCode(orderId);
      setIsTrackerOpen(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (paymentCanceled === 'true' && orderId) {
      showToast('Stripe checkout was canceled. Your order is pending payment.', 'info');
      setRecentOrderCode(orderId);
      setIsTrackerOpen(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Filtered & Sorted products
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const matchesSearch =
          !searchTerm ||
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()));

        const catList = (p.categoryName || '').toLowerCase().split(',').map((s) => s.trim());
        const selectedCatStr = String(selectedCategory || '').toLowerCase();
        const matchesCat =
          !selectedCategory ||
          p.categoryId === selectedCategory ||
          String(p.categoryId) === selectedCatStr ||
          catList.includes(selectedCatStr) ||
          (p.categoryName && p.categoryName.toLowerCase() === selectedCatStr);

        return matchesSearch && matchesCat;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return 0; // default/featured
      });
  }, [products, searchTerm, selectedCategory, sortBy]);

  // Cart actions
  const handleAddToCart = (product, quantity = 1) => {
    if (!buyerUser || !buyerToken) {
      showToast('Please log in to add items to your cart. 🧸', 'info');
      setIsAuthOpen(true);
      return;
    }

    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? {
                ...item,
                hasOffer: product.hasOffer ?? item.hasOffer,
                offerType: product.offerType ?? item.offerType,
                offerName: product.offerName ?? item.offerName,
                offerDiscountPercent: product.offerDiscountPercent ?? item.offerDiscountPercent,
                offerMinQuantity: product.offerMinQuantity ?? item.offerMinQuantity,
                handlingTime: product.handlingTime ?? item.handlingTime,
                estimatedDeliveryTime: product.estimatedDeliveryTime ?? item.estimatedDeliveryTime,
                shippingMethod: product.shippingMethod ?? item.shippingMethod,
                shippingOptions: product.shippingOptions ?? item.shippingOptions,
                quantity: item.quantity + quantity,
              }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price),
          imageUrl: product.imageUrl,
          hasOffer: product.hasOffer,
          offerType: product.offerType,
          offerName: product.offerName,
          offerDiscountPercent: product.offerDiscountPercent,
          offerMinQuantity: product.offerMinQuantity,
          handlingTime: product.handlingTime || '1 Business Day',
          estimatedDeliveryTime: product.estimatedDeliveryTime || '3-5 Business Days',
          shippingMethod: product.shippingMethod || null,
          shippingOptions: product.shippingOptions || null,
          quantity: quantity,
        },
      ];
    });
    showToast(`Added ${quantity} × ${product.name} to cart! 🧸`, 'success');
  };

  const handleUpdateCartQty = (id, newQty) => {
    setCartItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: newQty } : item))
    );
  };

  const handleRemoveFromCart = (id) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
    showToast('Item removed from cart', 'info');
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const handleLogoutBuyer = () => {
    localStorage.removeItem('teddy_buyer_token');
    localStorage.removeItem('teddy_buyer_user');
    setBuyerToken(null);
    setBuyerUser(null);
    setCartItems([]);
    showToast('You have signed out of your buyer account.', 'info');
  };

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenTracker={() => setIsTrackerOpen(true)}
        buyerUser={buyerUser}
        buyerToken={buyerToken}
        onLogoutBuyer={handleLogoutBuyer}
        onProfileUpdated={(updated) => setBuyerUser(updated)}
      />

      <main style={{ flex: 1 }}>
        <Hero
          onExploreClick={() => {
            const el = document.getElementById('catalog-section');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <section id="catalog-section" className="container filter-section">
          <div className="catalog-header-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '14px' }}>
            <div>
              <h2 style={{ fontSize: '1.75rem', color: '#1a202c' }}>
                Featured Treasures & Stationery 🎨
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                Handpicked, super-soft plushies and lovely study accessories for curious minds.
              </p>
            </div>

            <div className="catalog-sort-wrap" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <SlidersHorizontal size={16} color="var(--text-muted)" />
              <select
                className="form-input"
                style={{ padding: '8px 16px', borderRadius: 'var(--radius-full)', fontSize: '0.88rem', fontWeight: '700' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">✨ Featured Selection</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name">Alphabetical (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="category-pills">
            <button
              type="button"
              className={`pill-item ${selectedCategory === null ? 'active' : ''}`}
              onClick={() => setSelectedCategory(null)}
            >
              <span>🧸 All Treasures</span>
            </button>

            {categories.map((cat) => (
              <button
                key={cat.id || cat.name}
                type="button"
                className={`pill-item ${selectedCategory === (cat.id || cat.name) ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat.id || cat.name)}
              >
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          {/* Catalog Listing */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '3rem', animation: 'spin 1.5s linear infinite', display: 'inline-block' }}>
                🧸
              </div>
              <p style={{ marginTop: '16px', fontWeight: '600' }}>Loading magical treasures from database...</p>
            </div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff5f5', borderRadius: 'var(--radius-md)', border: '1px solid #feb2b2', margin: '20px 0' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>⚠️</div>
              <h3 style={{ color: '#c53030', marginBottom: '8px' }}>Unable to load catalog</h3>
              <p style={{ color: '#742a2a', fontSize: '0.9rem', marginBottom: '16px' }}>{error}</p>
              <button
                type="button"
                className="btn-pill btn-primary"
                onClick={loadCatalog}
              >
                <RefreshCw size={16} />
                <span>Retry Connection</span>
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 20px', background: '#ffffff', borderRadius: 'var(--radius-lg)', border: '2px dashed var(--border-light)', margin: '20px 0' }}>
              <div style={{ fontSize: '4.5rem', marginBottom: '12px' }}>🧸🎒</div>
              <h3 style={{ fontSize: '1.4rem', color: '#1a202c', marginBottom: '8px' }}>
                No matching products found
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', maxWidth: '440px', margin: '0 auto 20px' }}>
                {searchTerm
                  ? `No treasures matched "${searchTerm}". Try another keyword or clear filters!`
                  : 'Your database is currently empty. Store Admins can add products via the Admin Console.'}
              </p>
              {searchTerm && (
                <button
                  type="button"
                  className="btn-pill btn-secondary"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCategory(null);
                  }}
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <div className="products-grid">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={(p) => router.push(`/products/${p.id}`)}
                  onAddToCart={(p) => handleAddToCart(p, 1)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer style={{ background: '#ffffff', borderTop: '2px solid #f0e6e6', padding: '48px 0 32px' }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '32px', marginBottom: '40px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '1.4rem', fontWeight: '800', color: 'var(--primary)', marginBottom: '12px' }}>
              <img
                src="/logo.jpg"
                alt="Teddy and Tales Logo"
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid #ffccd5',
                  boxShadow: '0 3px 10px rgba(255, 101, 132, 0.15)'
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
                <span>Teddy and Tales</span>
                <span style={{ fontSize: '0.78rem', fontWeight: '600', color: 'var(--text-muted)' }}>
                  And Treasure Hunt
                </span>
              </div>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: '1.6' }}>
              A delightful haven for children&apos;s plushies, gentle bedtime tales, and cute school stationery designed to spark joy.
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: '1rem', marginBottom: '14px', color: '#1a202c' }}>Help & Care</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              <li>
                <button
                  type="button"
                  onClick={() => setIsTrackerOpen(true)}
                  style={{ color: 'var(--primary)', fontWeight: '700' }}
                >
                  Live Order Tracker →
                </button>
              </li>
              <li>
                <Link
                  href="/orders"
                  style={{ color: '#0284c7', fontWeight: '700', textDecoration: 'none' }}
                >
                  My Purchases & Orders 🛍️ →
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontSize: '1rem', marginBottom: '14px', color: '#1a202c' }}>Our Promise to Parents</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.6' }}>
              Every toy, plushie, and stationery accessory is rigorously tested, made with non-toxic hypoallergenic fibers, and safely packed with love.
            </p>
          </div>
        </div>

        <div className="container" style={{ textAlign: 'center', borderTop: '1px solid var(--border-light)', paddingTop: '20px', fontSize: '0.82rem', color: 'var(--text-light)' }}>
          © {new Date().getFullYear()} Teddy and Tales And Treasure Hunt — Handcrafted with warmth for children and story lovers.
        </div>
      </footer>

      {/* Modals & Overlays */}
      <ProductModal
        product={selectedProduct}
        isOpen={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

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
        onOrderPlaced={(order) => {
          setRecentOrderCode(order.id);
          setIsTrackerOpen(true);
        }}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(user, token) => {
          setBuyerUser(user);
          setBuyerToken(token);
          setCartItems(loadUserCart(user));
        }}
        showToast={showToast}
      />

      <OrderTrackerModal
        isOpen={isTrackerOpen}
        onClose={() => {
          setIsTrackerOpen(false);
          setRecentOrderCode('');
        }}
        initialCode={recentOrderCode}
      />

      <Toast toasts={toasts} />
    </div>
  );
}
