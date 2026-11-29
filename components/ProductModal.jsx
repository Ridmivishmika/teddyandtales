'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X, Plus, Minus, ShoppingCart, ShieldCheck, Truck, Clock, ExternalLink } from 'lucide-react';
import { parseProductShippingMethods } from '../lib/shipping';

export default function ProductModal({ product, isOpen, onClose, onAddToCart }) {
  const [quantity, setQuantity] = useState(1);

  if (!isOpen || !product) return null;

  const isOutOfStock = product.stockQuantity <= 0;
  const maxQty = Math.max(1, product.stockQuantity || 1);

  const hasOffer = Boolean(product.hasOffer);
  const isSingleOffer = hasOffer && product.offerType === 'SINGLE';
  const isVolumeOffer = hasOffer && product.offerType === 'BUY_X_GET_Y';
  const discountPercent = product.offerDiscountPercent || 0;
  const minQty = product.offerMinQuantity || 2;

  const isVolumeUnlocked = isVolumeOffer && quantity >= minQty;
  const isDiscountActive = isSingleOffer || isVolumeUnlocked;

  let effectiveUnitPrice = Number(product.price);
  if (isSingleOffer || isVolumeUnlocked) {
    effectiveUnitPrice = Number(product.price) * (1 - discountPercent / 100);
  }

  const effectiveTotalPrice = effectiveUnitPrice * quantity;
  const originalTotalPrice = Number(product.price) * quantity;
  const totalSavings = originalTotalPrice - effectiveTotalPrice;

  const handleAdd = () => {
    onAddToCart(product, quantity);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-box"
        style={{ maxWidth: '680px', padding: 0, overflow: 'hidden' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="modal-close-btn"
          onClick={onClose}
          style={{ zIndex: 10, top: '16px', right: '16px' }}
        >
          <X size={20} />
        </button>

        <div className="product-modal-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr' }}>
          <div className="product-modal-img-wrap" style={{ background: '#fff2f5', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '340px' }}>
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'https://images.unsplash.com/photo-1558877385-81a1c7e67d72?auto=format&fit=crop&w=500&q=80';
                }}
              />
            ) : (
              <div style={{ fontSize: '6rem' }}>🧸</div>
            )}
          </div>

          <div className="product-modal-body" style={{ padding: '32px', display: 'flex', flexDirection: 'column' }}>
            {product.categoryName && (
              <div
                style={{
                  color: 'var(--primary)',
                  fontWeight: '700',
                  fontSize: '0.8rem',
                  textTransform: 'uppercase',
                  marginBottom: '6px',
                }}
              >
                {product.categoryName}
              </div>
            )}

            <h2 style={{ fontSize: '1.6rem', color: '#1a202c', marginBottom: '10px', lineHeight: '1.25' }}>
              {product.name}
            </h2>

            {/* Special Offer Alert Banner */}
            {hasOffer && (
              <div
                style={{
                  marginBottom: '14px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  background: isDiscountActive ? '#ecfdf5' : '#fffbeb',
                  border: isDiscountActive ? '1.5px solid #10b981' : '1.5px solid #fde68a',
                  color: isDiscountActive ? '#065f46' : '#92400e',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <span>{isDiscountActive ? '🎉' : '🎁'}</span>
                <div>
                  {isSingleOffer && (
                    <span>
                      <strong>{product.offerName || 'Special Offer'}:</strong> {discountPercent}% OFF applied to every unit!
                    </span>
                  )}
                  {isVolumeOffer && isVolumeUnlocked && (
                    <span>
                      <strong>Volume Offer Unlocked!</strong> Buy {minQty}+ for {discountPercent}% OFF applied!
                    </span>
                  )}
                  {isVolumeOffer && !isVolumeUnlocked && (
                    <span>
                      <strong>Special Deal:</strong> Buy {minQty} or more to get {discountPercent}% OFF! (Add {minQty - quantity} more)
                    </span>
                  )}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '14px' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: '800', color: isDiscountActive ? '#16a34a' : 'var(--primary)' }}>
                ${effectiveUnitPrice.toFixed(2)}
              </div>
              {isDiscountActive && (
                <div style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '1.1rem', fontWeight: '600' }}>
                  ${Number(product.price).toFixed(2)}
                </div>
              )}
              {isDiscountActive && (
                <span style={{ background: '#dcfce7', color: '#15803d', fontSize: '0.78rem', fontWeight: '800', padding: '2px 8px', borderRadius: 'var(--radius-full)' }}>
                  {discountPercent}% OFF
                </span>
              )}
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.6', marginBottom: '20px' }}>
              {product.description || 'Gentle plushie toy handcrafted with safe materials.'}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
              <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-dark)' }}>
                Quantity:
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  border: '2px solid var(--border-light)',
                  borderRadius: 'var(--radius-full)',
                  padding: '4px',
                }}
              >
                <button
                  type="button"
                  style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus size={16} />
                </button>
                <span style={{ width: '36px', textAlign: 'center', fontWeight: '700' }}>
                  {quantity}
                </span>
                <button
                  type="button"
                  style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  onClick={() => setQuantity(Math.min(maxQty, quantity + 1))}
                  disabled={quantity >= maxQty}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <button
              type="button"
              className="btn-pill btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '1rem' }}
              onClick={handleAdd}
              disabled={isOutOfStock}
            >
              <ShoppingCart size={18} />
              <span>
                {isOutOfStock
                  ? 'Out of Stock'
                  : `Add ${quantity} to Cart • $${effectiveTotalPrice.toFixed(2)}${isDiscountActive ? ` (Save $${totalSavings.toFixed(2)})` : ''}`}
              </span>
            </button>

            <div
              style={{
                marginTop: '20px',
                paddingTop: '16px',
                borderTop: '1px dashed var(--border-light)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                fontSize: '0.82rem',
                color: 'var(--text-muted)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={16} color="var(--primary)" />
                <span>Estimated Handling Time: <strong style={{ color: '#0f172a' }}>{product.handlingTime || '1 Business Day'}</strong></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Truck size={16} color="var(--primary)" />
                <span>Delivery Window: <strong style={{ color: '#0f172a' }}>{product.estimatedDeliveryTime || '3-5 business days'}</strong></span>
              </div>
              {(() => {
                const rawMethods = parseProductShippingMethods(product.shippingOptions, product.shippingMethod);
                const uniqueMethodNames = Array.from(new Set((rawMethods || []).map((m) => m.split(' (')[0].trim()))).filter(Boolean);
                if (uniqueMethodNames.length === 0) return null;
                return (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <span style={{ fontSize: '0.9rem', marginTop: '1px' }}>📦</span>
                    <div>
                      <span style={{ color: '#475569', fontWeight: '600' }}>Available Shipping Methods:</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                        {uniqueMethodNames.map((name) => (
                          <span
                            key={name}
                            style={{
                              background: '#f1f5f9',
                              color: '#334155',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '0.72rem',
                              fontWeight: '700',
                            }}
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={16} color="#10b981" />
                <span>Safe & verified materials for babies and children</span>
              </div>

              <Link
                href={`/products/${product.id}`}
                onClick={onClose}
                className="btn-pill"
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '8px',
                  marginTop: '12px',
                  textDecoration: 'none',
                  background: '#f8fafc',
                  color: '#0f172a',
                  border: '1.5px solid #cbd5e1',
                  fontWeight: '700',
                  fontSize: '0.88rem',
                  padding: '10px 16px',
                }}
              >
                <span>View Full Page, Reviews &amp; Photos</span>
                <ExternalLink size={15} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
