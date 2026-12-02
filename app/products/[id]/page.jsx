'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import {
  Star,
  Truck,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowLeft,
  ShoppingBag,
  ShoppingCart,
  CreditCard,
  Camera,
  X,
  UploadCloud,
  ChevronRight,
  Sparkles,
  AlertCircle,
  ThumbsUp,
  Image as ImageIcon,
  Loader2,
  Package
} from 'lucide-react';
import { api } from '../../../lib/api';
import { loadUserCart, saveUserCart } from '../../../lib/cartUtils';
import Navbar from '../../../components/Navbar';
import CartDrawer from '../../../components/CartDrawer';
import AuthModal from '../../../components/AuthModal';
import OrderTrackerModal from '../../../components/OrderTrackerModal';
import Toast from '../../../components/Toast';
import { parseProductStructuredShipping } from '../../../lib/shipping';

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params?.id;

  // Global Page States
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState('');

  // Cart & Modals
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [buyerUser, setBuyerUser] = useState(null);
  const [buyerToken, setBuyerToken] = useState(null);
  const [toast, setToast] = useState({ show: false, message: '', type: 'info' });

  // Reviews State
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewEmail, setReviewEmail] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImages, setReviewImages] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewError, setReviewError] = useState('');

  // Lightbox Modal for Previewing Review / Product Images
  const [lightboxImage, setLightboxImage] = useState(null);

  // Load User & Cart from localStorage
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('teddy_buyer_user');
      const storedToken = localStorage.getItem('teddy_buyer_token');
      if (storedUser && storedToken) {
        const u = JSON.parse(storedUser);
        setBuyerUser(u);
        setBuyerToken(storedToken);
        setReviewAuthor(`${u.firstName || ''} ${u.lastName || ''}`.trim());
        setReviewEmail(u.email || '');
        setCartItems(loadUserCart(u));
      } else if (storedUser) {
        const u = JSON.parse(storedUser);
        setBuyerUser(u);
        setReviewAuthor(`${u.firstName || ''} ${u.lastName || ''}`.trim());
        setReviewEmail(u.email || '');
      }
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }, []);

  const showToast = (message, type = 'info') => {
    setToast({ show: true, message, type });
  };

  // Fetch Product Details
  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    setError('');

    api
      .getProductById(productId)
      .then((data) => {
        setProduct(data);
        setActiveImage(data.imageUrl || '');
      })
      .catch((err) => {
        console.error('Failed to load product:', err);
        setError(err.message || 'Product not found.');
      })
      .finally(() => setLoading(false));
  }, [productId]);

  // Fetch Product Reviews
  const fetchReviews = () => {
    if (!productId) return;
    setLoadingReviews(true);
    api
      .getProductReviews(productId)
      .then((data) => {
        if (Array.isArray(data)) setReviews(data);
      })
      .catch((err) => {
        console.warn('Failed to load reviews:', err);
      })
      .finally(() => setLoadingReviews(false));
  };

  useEffect(() => {
    fetchReviews();
  }, [productId]);

  // Pricing & Offer Calculations
  const hasOffer = Boolean(product?.hasOffer);
  const isSingleOffer = hasOffer && product?.offerType === 'SINGLE';
  const isVolumeOffer = hasOffer && product?.offerType === 'BUY_X_GET_Y';
  const discountPct = Number(product?.offerDiscountPercent) || 0;
  const minQty = Number(product?.offerMinQuantity) || 2;
  const isVolumeActive = isVolumeOffer && quantity >= minQty;
  const isOfferActive = isSingleOffer || isVolumeActive;

  const regularPrice = Number(product?.price) || 0;
  const effectiveUnitPrice = isOfferActive && discountPct > 0
    ? regularPrice * (1 - discountPct / 100)
    : regularPrice;
  const totalPrice = effectiveUnitPrice * quantity;

  // Shipping Methods parsed for this product
  const structuredShipping = useMemo(() => {
    if (!product) return [];
    return parseProductStructuredShipping(product.shippingOptions, product.shippingMethod);
  }, [product]);

  // Reviews Aggregations
  const averageRating = useMemo(() => {
    if (!reviews || reviews.length === 0) return 5.0;
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  // All Customer Photos aggregated across reviews
  const allReviewPhotos = useMemo(() => {
    const photos = [];
    reviews.forEach((r) => {
      if (Array.isArray(r.images) && r.images.length > 0) {
        r.images.forEach((img) => photos.push({ url: img, author: r.userFullName, date: r.createdAt }));
      }
    });
    return photos;
  }, [reviews]);

  // Add to Cart Handler
  const handleAddToCart = (redirectCheckout = false) => {
    if (!product) return;
    if (!buyerUser || !buyerToken) {
      showToast('Please log in to add items to your cart. 🧸', 'info');
      setIsAuthOpen(true);
      return;
    }
    if (product.stockQuantity <= 0) {
      showToast('This item is currently out of stock.', 'error');
      return;
    }

    const currentCart = [...cartItems];
    const existingIdx = currentCart.findIndex((i) => i.id === product.id);

    if (existingIdx > -1) {
      currentCart[existingIdx].quantity += quantity;
    } else {
      currentCart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        imageUrl: product.imageUrl,
        quantity: quantity,
        shippingOptions: product.shippingOptions,
        shippingMethod: product.shippingMethod,
        handlingTime: product.handlingTime,
        hasOffer: product.hasOffer,
        offerType: product.offerType,
        offerName: product.offerName,
        offerDiscountPercent: product.offerDiscountPercent,
        offerMinQuantity: product.offerMinQuantity,
      });
    }

    setCartItems(currentCart);
    saveUserCart(buyerUser, currentCart);

    if (redirectCheckout) {
      router.push('/checkout');
    } else {
      showToast(`Added ${quantity} ${product.name} to cart! 🧸`, 'success');
      setIsCartOpen(true);
    }
  };

  // Review Image Upload Handler
  const handleReviewImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (reviewImages.length + files.length > 5) {
      setReviewError('You can attach a maximum of 5 images per review.');
      return;
    }

    setUploadingImage(true);
    setReviewError('');

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        setReviewError('Please select a valid image file (PNG, JPG, WEBP).');
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        setReviewError('Images must be smaller than 10MB.');
        continue;
      }

      try {
        // 1. Try server-side Cloudinary upload
        const serverFormData = new FormData();
        serverFormData.append('file', file);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: serverFormData,
        });

        if (res.ok) {
          const data = await res.json();
          const imgUrl = data.secureUrl || data.url;
          if (imgUrl) {
            setReviewImages((prev) => [...prev, imgUrl]);
            continue;
          }
        }
      } catch (err) {
        console.warn('Cloudinary upload fallback to device reader...', err);
      }

      // 2. Fallback to Local Base64 Preview
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setReviewImages((prev) => [...prev, event.target.result]);
        }
      };
      reader.readAsDataURL(file);
    }

    setUploadingImage(false);
  };

  const handleRemoveReviewImage = (indexToRemove) => {
    setReviewImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Submit Review Handler
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');

    if (!reviewComment.trim()) {
      setReviewError('Please write your thoughts in the review comment.');
      return;
    }

    setSubmittingReview(true);

    try {
      const payload = {
        productId: product.id,
        authorName: reviewAuthor.trim() || 'Verified Customer',
        userEmail: reviewEmail.trim() || null,
        rating: reviewRating,
        comment: reviewComment.trim(),
        images: reviewImages,
      };

      const created = await api.submitProductReview(product.id, payload, buyerToken);

      // Prepend review into state immediately
      setReviews((prev) => [created, ...prev]);
      setReviewSuccess('Thank you! Your review and photos have been posted.');
      setReviewComment('');
      setReviewImages([]);
      setShowReviewForm(false);
      showToast('Review submitted successfully! ⭐', 'success');
    } catch (err) {
      console.error('Submit review error:', err);
      setReviewError(err.message || 'Failed to submit review. Please try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center', color: '#64748b' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>🧸</div>
          <div style={{ fontSize: '1.1rem', fontWeight: '700', color: '#1e293b' }}>Loading Product Details...</div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '4px' }}>Fetching shipping schedule & verified reviews</div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>
        <Navbar
          cartCount={cartItems.reduce((acc, i) => acc + i.quantity, 0)}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenTracker={() => setIsTrackerOpen(true)}
          buyerUser={buyerUser}
          buyerToken={buyerToken}
        />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
          <div style={{ maxWidth: '480px', textAlign: 'center', background: '#ffffff', padding: '36px', borderRadius: '18px', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
            <AlertCircle size={48} color="#ef4444" style={{ margin: '0 auto 16px' }} />
            <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#0f172a', margin: '0 0 10px' }}>Product Not Found</h2>
            <p style={{ color: '#64748b', fontSize: '0.92rem', marginBottom: '24px' }}>
              The item you are looking for may have been removed or is temporarily unavailable.
            </p>
            <Link href="/" className="btn-pill btn-primary" style={{ textDecoration: 'none', padding: '12px 24px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <ArrowLeft size={16} />
              <span>Back to Store Catalog</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      {/* Global Navigation Bar */}
      <Navbar
        cartCount={cartItems.reduce((acc, i) => acc + i.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenTracker={() => setIsTrackerOpen(true)}
        buyerUser={buyerUser}
        buyerToken={buyerToken}
      />

      <main className="product-detail-main" style={{ flex: 1, maxWidth: '1240px', width: '100%', margin: '0 auto', padding: '24px 20px 80px' }}>
        {/* Breadcrumb Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '0.85rem', color: '#64748b', marginBottom: '24px' }}>
          <Link href="/" style={{ color: '#64748b', textDecoration: 'none', fontWeight: '600' }}>
            Store Catalog
          </Link>
          <ChevronRight size={14} color="#94a3b8" />
          <span style={{ color: '#64748b', fontWeight: '600' }}>{product.categoryName || 'Plushies & Stationery'}</span>
          <ChevronRight size={14} color="#94a3b8" />
          <span style={{ color: '#0f172a', fontWeight: '700', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '280px' }}>{product.name}</span>
        </div>

        {/* ============================================================== */}
        {/* PRODUCT HERO / SHOWCASE (2 Columns) */}
        {/* ============================================================== */}
        <div
          className="product-detail-hero"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
            gap: '36px',
            background: '#ffffff',
            borderRadius: '24px',
            border: '1px solid #e2e8f0',
            padding: '36px',
            boxShadow: '0 4px 25px rgba(0,0,0,0.03)',
            marginBottom: '40px',
          }}
        >
          {/* Left Column: Image Showcase */}
          <div>
            <div
              style={{
                width: '100%',
                aspectRatio: '1 / 1',
                borderRadius: '20px',
                background: '#f1f5f9',
                overflow: 'hidden',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1.5px solid #e2e8f0',
                cursor: 'zoom-in',
              }}
              onClick={() => setLightboxImage(activeImage || product.imageUrl)}
            >
              {activeImage || product.imageUrl ? (
                <img
                  src={activeImage || product.imageUrl}
                  alt={product.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.04)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                />
              ) : (
                <span style={{ fontSize: '6rem' }}>🧸</span>
              )}

              {/* Offer Badge Overlay */}
              {hasOffer && (
                <div
                  style={{
                    position: 'absolute',
                    top: '16px',
                    left: '16px',
                    background: isSingleOffer ? '#ef4444' : '#f59e0b',
                    color: '#ffffff',
                    padding: '6px 14px',
                    borderRadius: '9999px',
                    fontSize: '0.82rem',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.15)',
                  }}
                >
                  <Sparkles size={14} />
                  <span>
                    {isSingleOffer
                      ? `${product.offerName || 'Special Offer'}: ${discountPct}% OFF`
                      : `Buy ${minQty}+ Deal: ${discountPct}% OFF`}
                  </span>
                </div>
              )}
            </div>

            {/* Gallery Thumbnails (if galleryImages available) */}
            {product.galleryImages && (
              <div style={{ display: 'flex', gap: '10px', marginTop: '14px', overflowX: 'auto', paddingBottom: '4px' }}>
                <button
                  type="button"
                  onClick={() => setActiveImage(product.imageUrl)}
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '12px',
                    border: activeImage === product.imageUrl ? '2px solid var(--primary)' : '1px solid #cbd5e1',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    background: '#f8fafc',
                    padding: 0,
                  }}
                >
                  <img src={product.imageUrl} alt="Main" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Details & Actions */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Category & Rating Row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '8px' }}>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: '800',
                  color: 'var(--primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                }}
              >
                {product.categoryName || 'Plushies & Collectibles'}
              </span>

              {/* Reviews Summary Pill */}
              <a
                href="#customer-reviews"
                style={{
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#fef3c7',
                  border: '1px solid #fde68a',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  cursor: 'pointer',
                }}
              >
                <Star size={14} fill="#f59e0b" color="#f59e0b" />
                <span style={{ fontWeight: '800', fontSize: '0.82rem', color: '#92400e' }}>
                  {averageRating}
                </span>
                <span style={{ fontSize: '0.78rem', color: '#b45309' }}>
                  ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                </span>
              </a>
            </div>

            {/* Product Title */}
            <h1 className="product-detail-title" style={{ fontSize: '2rem', fontWeight: '900', color: '#0f172a', margin: '0 0 12px', lineHeight: '1.2' }}>
              {product.name}
            </h1>

            {/* Pricing Card */}
            <div
              style={{
                background: '#f8fafc',
                border: '1.5px solid #e2e8f0',
                borderRadius: '16px',
                padding: '16px 20px',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'baseline',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: '2.1rem', fontWeight: '900', color: 'var(--primary)' }}>
                ${effectiveUnitPrice.toFixed(2)}
              </span>

              {isOfferActive && discountPct > 0 && (
                <>
                  <span style={{ fontSize: '1.2rem', textDecoration: 'line-through', color: '#94a3b8', fontWeight: '600' }}>
                    ${regularPrice.toFixed(2)}
                  </span>
                  <span
                    style={{
                      background: '#dcfce7',
                      color: '#15803d',
                      fontSize: '0.78rem',
                      fontWeight: '800',
                      padding: '3px 8px',
                      borderRadius: '6px',
                    }}
                  >
                    SAVE {discountPct}%
                  </span>
                </>
              )}

              {isVolumeOffer && !isVolumeActive && (
                <div style={{ width: '100%', fontSize: '0.8rem', color: '#d97706', fontWeight: '700', marginTop: '4px' }}>
                  🎉 Volume Deal: Buy {minQty} or more to unlock {discountPct}% OFF (${(regularPrice * (1 - discountPct / 100)).toFixed(2)}/ea)!
                </div>
              )}
            </div>

            {/* Description Excerpt */}
            {product.description && (
              <p style={{ color: '#475569', fontSize: '0.94rem', lineHeight: '1.6', margin: '0 0 20px' }}>
                {product.description}
              </p>
            )}

            {/* Stock Availability */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', marginBottom: '22px' }}>
              {product.stockQuantity > 0 ? (
                <>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#16a34a' }} />
                  <span style={{ color: '#16a34a', fontWeight: '700' }}>
                    In Stock ({product.stockQuantity} units available)
                  </span>
                </>
              ) : (
                <>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }} />
                  <span style={{ color: '#ef4444', fontWeight: '700' }}>Currently Out of Stock</span>
                </>
              )}
            </div>

            {/* Quantity Selector & Dual Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: '700', color: '#1e293b' }}>Quantity:</span>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '10px',
                    background: '#ffffff',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    style={{
                      width: '36px',
                      height: '36px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      fontWeight: '800',
                      color: '#475569',
                    }}
                  >
                    -
                  </button>
                  <span style={{ width: '36px', textAlign: 'center', fontWeight: '800', fontSize: '0.95rem', color: '#0f172a' }}>
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stockQuantity || 99, q + 1))}
                    style={{
                      width: '36px',
                      height: '36px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      fontWeight: '800',
                      color: '#475569',
                    }}
                  >
                    +
                  </button>
                </div>

                <span style={{ fontSize: '0.84rem', color: '#64748b' }}>
                  Subtotal: <strong style={{ color: '#0f172a' }}>${totalPrice.toFixed(2)}</strong>
                </span>
              </div>

              {/* ACTION BUTTONS: Add to Cart & Buy Now Checkout */}
              <div className="product-detail-actions" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => handleAddToCart(false)}
                  disabled={product.stockQuantity <= 0}
                  className="btn-pill"
                  style={{
                    justifyContent: 'center',
                    padding: '14px 22px',
                    fontSize: '0.96rem',
                    fontWeight: '800',
                    background: '#ffffff',
                    color: 'var(--primary)',
                    border: '2px solid var(--primary)',
                    cursor: product.stockQuantity <= 0 ? 'not-allowed' : 'pointer',
                    opacity: product.stockQuantity <= 0 ? 0.6 : 1,
                  }}
                >
                  <ShoppingCart size={18} />
                  <span>Add to Cart</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddToCart(true)}
                  disabled={product.stockQuantity <= 0}
                  className="btn-pill btn-primary"
                  style={{
                    justifyContent: 'center',
                    padding: '14px 22px',
                    fontSize: '0.96rem',
                    fontWeight: '800',
                    cursor: product.stockQuantity <= 0 ? 'not-allowed' : 'pointer',
                    opacity: product.stockQuantity <= 0 ? 0.6 : 1,
                    boxShadow: '0 4px 14px rgba(236, 72, 153, 0.3)',
                  }}
                >
                  <CreditCard size={18} />
                  <span>Buy Now &bull; Checkout 💳</span>
                </button>
              </div>
            </div>

            {/* ============================================================== */}
            {/* SHIPPING METHODS & DELIVERY SCHEDULE CARD */}
            {/* ============================================================== */}
            <div
              className="product-detail-shipping-schedule"
              style={{
                background: '#f8faf9',
                border: '1.5px solid #d4e7d7',
                borderRadius: '18px',
                padding: '20px',
                marginTop: 'auto',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <Truck size={20} color="#1c3f24" strokeWidth={2.3} />
                <div>
                  <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '800', color: '#1c3f24' }}>
                    Shipping Methods &amp; Delivery Schedule
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: '#5f7566' }}>
                    Available carrier options for this product
                  </span>
                </div>
              </div>

              {/* Shipping Methods List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                {structuredShipping.map((method, idx) => {
                  const costNum = typeof method.cost === 'number' ? method.cost : parseFloat(method.cost) || 0;
                  const isFree = costNum === 0;

                  return (
                    <div
                      key={method.id || idx}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #c2dec5',
                        borderRadius: '10px',
                        padding: '10px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '0.86rem', color: '#1e293b' }}>
                          {method.name}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                          ⏱️ Estimated Delivery: <strong>{method.deliveryTime || '3-5 business days'}</strong>
                        </div>
                      </div>

                      <span
                        style={{
                          fontWeight: '800',
                          fontSize: '0.88rem',
                          color: isFree ? '#16a34a' : 'var(--primary)',
                          background: isFree ? '#ecfdf5' : '#fff2f5',
                          padding: '3px 9px',
                          borderRadius: '6px',
                        }}
                      >
                        {isFree ? 'FREE' : `$${costNum.toFixed(2)}`}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Handling Time & Policy Info */}
              <div className="product-detail-shipping-features" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.78rem', color: '#475569' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={14} color="#1c3f24" />
                  <span>
                    Dispatches in <strong>{product.handlingTime || '1 business day'}</strong>
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={14} color="#1c3f24" />
                  <span>
                    30-Day returns guaranteed
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* CUSTOMER REVIEWS & PHOTO GALLERY SECTION */}
        {/* ============================================================== */}
        <section
          id="customer-reviews"
          className="product-detail-reviews-section"
          style={{
            background: '#ffffff',
            borderRadius: '24px',
            border: '1px solid #e2e8f0',
            padding: '36px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
          }}
        >
          {/* Section Header */}
          <div
            className="product-detail-reviews-header"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
              paddingBottom: '24px',
              borderBottom: '2px solid #f1f5f9',
              marginBottom: '28px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.6rem', fontWeight: '900', color: '#0f172a', margin: '0 0 6px' }}>
                Customer Reviews &amp; Photos
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={18}
                      fill={star <= Math.round(Number(averageRating)) ? '#f59e0b' : '#e2e8f0'}
                      color={star <= Math.round(Number(averageRating)) ? '#f59e0b' : '#cbd5e1'}
                    />
                  ))}
                </div>
                <span style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0f172a' }}>
                  {averageRating} out of 5
                </span>
                <span style={{ fontSize: '0.88rem', color: '#64748b' }}>
                  &bull; Based on {reviews.length} {reviews.length === 1 ? 'customer review' : 'customer reviews'}
                </span>
              </div>
            </div>

            {/* Write a Review Button */}
            <button
              type="button"
              onClick={() => setShowReviewForm((v) => !v)}
              className="btn-pill product-detail-write-btn"
              style={{
                background: showReviewForm ? '#f1f5f9' : 'var(--primary)',
                color: showReviewForm ? '#1e293b' : '#ffffff',
                border: 'none',
                fontWeight: '800',
                fontSize: '0.92rem',
                padding: '12px 22px',
                cursor: 'pointer',
              }}
            >
              {showReviewForm ? '✕ Close Review Form' : '✍️ Write a Review'}
            </button>
          </div>

          {/* ============================================================== */}
          {/* CUSTOMER PHOTO GALLERY (Uploaded by Reviewers) */}
          {/* ============================================================== */}
          {allReviewPhotos.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Camera size={18} color="var(--primary)" />
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: '#0f172a' }}>
                  Customer Photo Gallery ({allReviewPhotos.length} photos)
                </h3>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  overflowX: 'auto',
                  paddingBottom: '8px',
                  WebkitOverflowScrolling: 'touch',
                }}
              >
                {allReviewPhotos.map((photo, pIdx) => (
                  <div
                    key={pIdx}
                    onClick={() => setLightboxImage(photo.url)}
                    style={{
                      minWidth: '110px',
                      width: '110px',
                      height: '110px',
                      borderRadius: '14px',
                      overflow: 'hidden',
                      border: '1.5px solid #e2e8f0',
                      cursor: 'zoom-in',
                      position: 'relative',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src={photo.url}
                      alt={`Customer photo by ${photo.author}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.2s ease' }}
                      onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.08)')}
                      onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* WRITE REVIEW FORM (Collapsible) */}
          {/* ============================================================== */}
          {showReviewForm && (
            <form
              onSubmit={handleSubmitReview}
              className="review-form-box"
              style={{
                background: '#f8fafc',
                border: '1.5px solid #cbd5e1',
                borderRadius: '18px',
                padding: '26px',
                marginBottom: '36px',
              }}
            >
              <h3 style={{ margin: '0 0 16px', fontSize: '1.15rem', fontWeight: '800', color: '#0f172a' }}>
                Write Your Review for {product.name}
              </h3>

              {reviewError && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px' }}>
                  {reviewError}
                </div>
              )}

              {/* Star Rating Selector */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: '700', color: '#1e293b', marginBottom: '6px' }}>
                  Overall Rating *
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      onMouseEnter={() => setReviewHoverRating(star)}
                      onMouseLeave={() => setReviewHoverRating(0)}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '2px' }}
                    >
                      <Star
                        size={28}
                        fill={(reviewHoverRating || reviewRating) >= star ? '#f59e0b' : 'none'}
                        color={(reviewHoverRating || reviewRating) >= star ? '#f59e0b' : '#cbd5e1'}
                        strokeWidth={1.8}
                      />
                    </button>
                  ))}
                  <span style={{ fontSize: '0.9rem', fontWeight: '800', color: '#0f172a', marginLeft: '6px' }}>
                    {reviewRating} of 5 Stars
                  </span>
                </div>
              </div>

              {/* Name & Email Row */}
              <div className="review-name-email-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '700', color: '#1e293b', marginBottom: '6px' }}>
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah M."
                    value={reviewAuthor}
                    onChange={(e) => setReviewAuthor(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.92rem',
                      background: '#ffffff',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '700', color: '#1e293b', marginBottom: '6px' }}>
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="sarah@example.com"
                    value={reviewEmail}
                    onChange={(e) => setReviewEmail(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.92rem',
                      background: '#ffffff',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Review Textarea */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '700', color: '#1e293b', marginBottom: '6px' }}>
                  Your Review Comments *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Tell us what you love about this item, the material softness, colors, stitching, or packaging..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.92rem',
                    background: '#ffffff',
                    boxSizing: 'border-box',
                    lineHeight: '1.5',
                  }}
                />
              </div>

              {/* Image Upload for Reviews */}
              <div style={{ marginBottom: '22px' }}>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: '700', color: '#1e293b', marginBottom: '6px' }}>
                  Add Photos (Up to 5 pictures)
                </label>

                {/* Upload Action Button */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <label
                    style={{
                      background: '#ffffff',
                      border: '1.5px dashed #cbd5e1',
                      borderRadius: '12px',
                      padding: '12px 18px',
                      cursor: uploadingImage ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.88rem',
                      fontWeight: '700',
                      color: 'var(--primary)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleReviewImageUpload}
                      disabled={uploadingImage || reviewImages.length >= 5}
                      style={{ display: 'none' }}
                    />
                    {uploadingImage ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Uploading photo...</span>
                      </>
                    ) : (
                      <>
                        <Camera size={16} />
                        <span>Upload Photos from Device</span>
                      </>
                    )}
                  </label>

                  <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                    {reviewImages.length}/5 photos attached
                  </span>
                </div>

                {/* Thumbnails of Attached Images */}
                {reviewImages.length > 0 && (
                  <div style={{ display: 'flex', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
                    {reviewImages.map((img, imgIdx) => (
                      <div
                        key={imgIdx}
                        style={{
                          width: '70px',
                          height: '70px',
                          borderRadius: '10px',
                          overflow: 'hidden',
                          position: 'relative',
                          border: '1.5px solid #cbd5e1',
                        }}
                      >
                        <img src={img} alt="Upload preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <button
                          type="button"
                          onClick={() => handleRemoveReviewImage(imgIdx)}
                          title="Remove image"
                          style={{
                            position: 'absolute',
                            top: '3px',
                            right: '3px',
                            background: 'rgba(0,0,0,0.6)',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '50%',
                            width: '18px',
                            height: '18px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Action Button */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowReviewForm(false)}
                  style={{
                    background: 'transparent',
                    border: '1px solid #cbd5e1',
                    borderRadius: '10px',
                    padding: '10px 18px',
                    fontWeight: '700',
                    fontSize: '0.88rem',
                    color: '#64748b',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="btn-pill btn-primary"
                  style={{
                    padding: '10px 24px',
                    fontSize: '0.92rem',
                    fontWeight: '800',
                    cursor: submittingReview ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submittingReview ? 'Posting Review...' : 'Submit Review ⭐'}
                </button>
              </div>
            </form>
          )}

          {/* ============================================================== */}
          {/* REVIEWS LIST */}
          {/* ============================================================== */}
          {reviews.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>💬</div>
              <h4 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: '800', color: '#0f172a' }}>
                No Customer Reviews Yet
              </h4>
              <p style={{ margin: 0, fontSize: '0.88rem' }}>
                Be the first customer to share photos and review this product!
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {reviews.map((r) => {
                const reviewDate = r.createdAt
                  ? new Date(r.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
                  : 'Recent Purchase';

                return (
                  <div
                    key={r.id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      paddingBottom: '20px',
                    }}
                  >
                    {/* Review Author & Rating */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {/* Avatar */}
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '50%',
                            background: '#fce7f3',
                            color: 'var(--primary)',
                            fontWeight: '800',
                            fontSize: '0.9rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {(r.userFullName || 'C').charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: '800', fontSize: '0.92rem', color: '#0f172a' }}>
                              {r.userFullName || 'Verified Customer'}
                            </span>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                background: '#ecfdf5',
                                color: '#059669',
                                fontSize: '0.72rem',
                                fontWeight: '800',
                                padding: '2px 7px',
                                borderRadius: '9999px',
                              }}
                            >
                              <CheckCircle2 size={12} />
                              Verified Buyer
                            </span>
                          </div>

                          <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
                            Reviewed on {reviewDate}
                          </div>
                        </div>
                      </div>

                      {/* Stars */}
                      <div style={{ display: 'flex', gap: '2px' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={15}
                            fill={star <= r.rating ? '#f59e0b' : '#e2e8f0'}
                            color={star <= r.rating ? '#f59e0b' : '#cbd5e1'}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Review Text */}
                    <p style={{ margin: '0 0 12px', fontSize: '0.92rem', color: '#334155', lineHeight: '1.6' }}>
                      {r.comment}
                    </p>

                    {/* Attached Review Photos */}
                    {Array.isArray(r.images) && r.images.length > 0 && (
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '10px' }}>
                        {r.images.map((imgUrl, iIdx) => (
                          <div
                            key={iIdx}
                            onClick={() => setLightboxImage(imgUrl)}
                            style={{
                              width: '84px',
                              height: '84px',
                              borderRadius: '12px',
                              overflow: 'hidden',
                              border: '1px solid #cbd5e1',
                              cursor: 'zoom-in',
                              boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                            }}
                          >
                            <img
                              src={imgUrl}
                              alt="Review attachment"
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Lightbox Zoom Modal for Images */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.85)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            cursor: 'zoom-out',
          }}
        >
          <div style={{ position: 'relative', maxWidth: '850px', maxHeight: '85vh' }}>
            <img
              src={lightboxImage}
              alt="Enlarged preview"
              style={{ width: '100%', height: '100%', maxHeight: '85vh', objectFit: 'contain', borderRadius: '14px' }}
            />
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                background: 'rgba(255, 255, 255, 0.95)',
                border: 'none',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              }}
            >
              <X size={20} color="#0f172a" />
            </button>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQty={(pId, newQty) => {
          if (newQty <= 0) {
            const updated = cartItems.filter((i) => i.id !== pId);
            setCartItems(updated);
            saveUserCart(buyerUser, updated);
          } else {
            const updated = cartItems.map((i) => (i.id === pId ? { ...i, quantity: newQty } : i));
            setCartItems(updated);
            saveUserCart(buyerUser, updated);
          }
        }}
        onRemoveItem={(pId) => {
          const updated = cartItems.filter((i) => i.id !== pId);
          setCartItems(updated);
          saveUserCart(buyerUser, updated);
        }}
        buyerUser={buyerUser}
        buyerToken={buyerToken}
        onOpenAuth={() => setIsAuthOpen(true)}
        showToast={showToast}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(user, token) => {
          setBuyerUser(user);
          setBuyerToken(token);
          setCartItems(loadUserCart(user));
          setReviewAuthor(`${user.firstName || ''} ${user.lastName || ''}`.trim());
          setReviewEmail(user.email || '');
          showToast(`Welcome back, ${user.firstName}!`, 'success');
        }}
      />

      {/* Order Tracker Modal */}
      <OrderTrackerModal
        isOpen={isTrackerOpen}
        onClose={() => setIsTrackerOpen(false)}
      />

      {/* Toast Notification */}
      {toast.show && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ show: false, message: '', type: 'info' })}
        />
      )}
    </div>
  );
}

