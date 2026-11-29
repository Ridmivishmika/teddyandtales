'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { X, Trash2, Plus, Minus, ArrowRight, ShoppingBag } from 'lucide-react';

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  buyerUser,
  buyerToken,
  onOpenAuth,
  showToast,
}) {
  const router = useRouter();

  if (!isOpen) return null;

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
  const totalItemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const handleCheckoutClick = () => {
    if (cartItems.length === 0) return;

    if (!buyerUser || !buyerToken) {
      if (showToast) {
        showToast('Please log in or create an account to proceed to Checkout.', 'info');
      }
      if (onOpenAuth) onOpenAuth();
      return;
    }

    onClose();
    router.push('/checkout');
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        {/* Drawer Header */}
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.4rem' }}>🛒</span>
            <div>
              <h2 style={{ fontSize: '1.3rem', margin: 0, fontWeight: '800', color: '#1e293b' }}>
                Your Shopping Cart
              </h2>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
              </span>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {/* Drawer Body: Shows ONLY Cart Items */}
        <div className="drawer-body">
          {cartItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🧸</div>
              <h3 style={{ fontSize: '1.25rem', color: '#1a202c', marginBottom: '8px', fontWeight: '700' }}>
                Your cart is empty
              </h3>
              <p style={{ fontSize: '0.9rem', marginBottom: '24px', color: '#64748b' }}>
                Explore our soft plushies, adorable stationery sets, and storybooks!
              </p>
              <button
                type="button"
                className="btn-pill btn-primary"
                onClick={onClose}
              >
                Browse Products
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {computedItems.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    padding: '12px 14px',
                    background: '#f8fafc',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-light)',
                  }}
                >
                  {/* Item Image */}
                  <div
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: 'var(--radius-sm)',
                      background: '#ffffff',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ fontSize: '1.8rem' }}>🧸</span>
                    )}
                  </div>

                  {/* Details */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: '700',
                        fontSize: '0.92rem',
                        color: '#1e293b',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={item.name}
                    >
                      {item.name}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '2px' }}>
                      <span style={{ color: item.isOfferActive ? '#16a34a' : 'var(--primary)', fontWeight: '800', fontSize: '0.92rem' }}>
                        ${item.effectiveUnitPrice.toFixed(2)}
                      </span>
                      {item.isOfferActive && (
                        <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.78rem' }}>
                          ${Number(item.price).toFixed(2)}
                        </span>
                      )}
                    </div>

                    {/* Offer Tag */}
                    {item.isSingle && (
                      <div style={{ fontSize: '0.74rem', color: '#16a34a', fontWeight: '700', marginTop: '2px' }}>
                        🏷️ {item.offerName || 'Special'}: {item.discountPct}% OFF
                      </div>
                    )}
                    {item.isVolume && item.isVolumeUnlocked && (
                      <div style={{ fontSize: '0.74rem', color: '#16a34a', fontWeight: '700', marginTop: '2px' }}>
                        🎉 Buy {item.minQty}+ Deal: {item.discountPct}% OFF applied!
                      </div>
                    )}
                    {item.isVolume && !item.isVolumeUnlocked && (
                      <div style={{ fontSize: '0.74rem', color: '#b45309', fontWeight: '600', marginTop: '2px' }}>
                        🎁 Buy {item.minQty}+ for {item.discountPct}% OFF (add {item.minQty - item.quantity} more)
                      </div>
                    )}

                    {/* Quantity Controls */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          border: '1px solid var(--border-light)',
                          borderRadius: 'var(--radius-full)',
                          background: '#fff',
                          padding: '2px 6px',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, Math.max(1, item.quantity - 1))}
                          style={{ padding: '2px 4px', background: 'none', border: 'none', cursor: 'pointer' }}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={12} />
                        </button>
                        <span style={{ fontSize: '0.85rem', fontWeight: '700', padding: '0 8px' }}>
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                          style={{ padding: '2px 4px', background: 'none', border: 'none', cursor: 'pointer' }}
                          aria-label="Increase quantity"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        style={{ color: '#94a3b8', padding: '4px', background: 'none', border: 'none', cursor: 'pointer' }}
                        title="Remove Item"
                        aria-label="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Line Total */}
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: '800', color: '#1a202c', fontSize: '0.95rem' }}>
                      ${item.itemTotal.toFixed(2)}
                    </div>
                    {item.itemSavings > 0 && (
                      <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: '700' }}>
                        Save ${item.itemSavings.toFixed(2)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {cartItems.length > 0 && (
          <div className="drawer-footer">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.9rem', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
                <span>Subtotal</span>
                <span>${rawSubtotal.toFixed(2)}</span>
              </div>
              {totalOfferSavings > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a', fontWeight: '700' }}>
                  <span>Promotional Savings</span>
                  <span>-${totalOfferSavings.toFixed(2)}</span>
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontWeight: '800',
                  fontSize: '1.25rem',
                  color: 'var(--text-dark)',
                  paddingTop: '8px',
                  borderTop: '1px solid var(--border-light)',
                }}
              >
                <span>Estimated Total</span>
                <span style={{ color: 'var(--primary)' }}>${discountedSubtotal.toFixed(2)}</span>
              </div>
              <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                Shipping method & delivery details are calculated at Checkout.
              </span>
            </div>

            <button
              type="button"
              className="btn-pill btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '1.05rem', fontWeight: '700' }}
              onClick={handleCheckoutClick}
            >
              <span>Checkout</span>
              <ArrowRight size={18} />
            </button>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
              <button
                type="button"
                onClick={onClearCart}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  padding: '4px 8px',
                }}
              >
                Clear Cart
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
