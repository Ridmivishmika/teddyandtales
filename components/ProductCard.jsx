'use client';

import React from 'react';
import { Plus, Check, Star } from 'lucide-react';

export default function ProductCard({ product, onSelect, onAddToCart }) {
  const isOutOfStock = product.stockQuantity <= 0;
  const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= 5;

  const hasOffer = Boolean(product.hasOffer);
  const isSingleOffer = hasOffer && product.offerType === 'SINGLE';
  const isVolumeOffer = hasOffer && product.offerType === 'BUY_X_GET_Y';
  const discountPercent = product.offerDiscountPercent || 0;
  const singleDiscountedPrice = isSingleOffer ? product.price * (1 - discountPercent / 100) : product.price;
  const volumeDiscountedUnitPrice = isVolumeOffer ? product.price * (1 - discountPercent / 100) : product.price;

  const handleCardClick = () => {
    onSelect(product);
  };

  const handleAddClick = (e) => {
    e.stopPropagation();
    if (!isOutOfStock) {
      onAddToCart(product);
    }
  };

  return (
    <div className="product-card" onClick={handleCardClick} style={{ cursor: 'pointer' }}>
      <div className="card-img-wrap">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="card-img"
            loading="lazy"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = 'https://images.unsplash.com/photo-1558877385-81a1c7e67d72?auto=format&fit=crop&w=500&q=80';
            }}
          />
        ) : (
          <div style={{ fontSize: '4.5rem' }}>🧸</div>
        )}

        {product.categoryName && (
          <div className="badge-tag">{product.categoryName}</div>
        )}

        {hasOffer && (
          <div
            className="product-offer-badge"
            style={{
              position: 'absolute',
              top: '12px',
              left: '12px',
              background: isSingleOffer ? '#ef4444' : '#f59e0b',
              color: '#ffffff',
              padding: '4px 10px',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.74rem',
              fontWeight: '800',
              boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              zIndex: 2,
            }}
          >
            {isSingleOffer
              ? `🏷️ ${product.offerName || 'Special'}: ${discountPercent}% OFF`
              : `🎁 Buy ${product.offerMinQuantity || 2} Get ${discountPercent}% OFF`}
          </div>
        )}
      </div>

      <div className="card-content">
        <div className="card-cat">
          {product.brand || (product.isBestSeller ? '⭐ Bestseller' : 'Teddy and Tales')}
        </div>
        <h3 className="card-title">{product.name}</h3>
        <p className="card-desc">
          {product.description || 'Gentle, soft, and crafted to bring joy and warm smiles every single day.'}
        </p>

        <div className="card-footer">
          <div>
            {isSingleOffer ? (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                <span className="card-price" style={{ color: '#16a34a' }}>
                  ${singleDiscountedPrice.toFixed(2)}
                </span>
                <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.82rem', fontWeight: '600' }}>
                  ${Number(product.price).toFixed(2)}
                </span>
              </div>
            ) : (
              <div>
                <div className="card-price">${Number(product.price).toFixed(2)}</div>
                {isVolumeOffer && (
                  <div style={{ fontSize: '0.72rem', color: '#b45309', fontWeight: '700' }}>
                    Buy {product.offerMinQuantity || 2}+ for ${volumeDiscountedUnitPrice.toFixed(2)} ea
                  </div>
                )}
              </div>
            )}
            <div style={{ fontSize: '0.78rem', color: isOutOfStock ? '#e53e3e' : isLowStock ? '#d97706' : '#10b981', fontWeight: '700', marginTop: '2px' }}>
              {isOutOfStock ? 'Out of Stock' : isLowStock ? `Only ${product.stockQuantity} left!` : 'In Stock'}
            </div>
          </div>

          <button
            type="button"
            className="btn-add-cart"
            onClick={handleAddClick}
            disabled={isOutOfStock}
            style={{ opacity: isOutOfStock ? 0.5 : 1 }}
          >
            <Plus size={16} />
            <span>Add</span>
          </button>
        </div>
      </div>
    </div>
  );
}
