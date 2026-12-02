'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X, Search, PackageCheck, Truck, Clock, CheckCircle, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import { formatShippingAddress } from '../lib/orderUtils';

export default function OrderTrackerModal({
  isOpen,
  onClose,
  initialCode = '',
  onOpenBuyerDashboard,
}) {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    setError('');
    setOrder(null);

    try {
      const res = await api.trackOrder(code.trim());
      setOrder(res);
    } catch (err) {
      setError(err.message || 'No order found with that tracking code or ID.');
    } finally {
      setLoading(false);
    }
  };

  const steps = ['Pending', 'Processing', 'Shipped', 'Delivered'];
  const currentStepIndex = order ? steps.indexOf(order.orderStatus) : -1;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '6px' }}>📦✨</div>
          <h2 style={{ fontSize: '1.5rem', color: '#1a202c' }}>Live Order Tracker</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Enter your Order ID or Tracking Number to view real-time delivery status.
          </p>
        </div>

        <form onSubmit={handleTrack} className="tracker-search-form" style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="e.g. 8f4a12c0-... or TRK-..."
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <button
            type="submit"
            className="btn-pill btn-primary"
            style={{ padding: '12px 20px', flexShrink: 0 }}
            disabled={loading}
          >
            <Search size={18} />
            <span>{loading ? 'Tracking...' : 'Track'}</span>
          </button>
        </form>

        {error && (
          <div
            style={{
              background: '#fff5f5',
              border: '1px solid #feb2b2',
              color: '#c53030',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.88rem',
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        {order && (
          <div style={{ background: '#f8fafc', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Order ID</div>
                <div style={{ fontWeight: '700', fontSize: '0.95rem' }}>{order.id}</div>
              </div>
              <div
                style={{
                  background: 'var(--primary-light)',
                  color: 'var(--primary)',
                  fontWeight: '700',
                  fontSize: '0.85rem',
                  padding: '4px 12px',
                  borderRadius: 'var(--radius-full)',
                }}
              >
                {order.orderStatus}
              </div>
            </div>

            {/* Stepper */}
            <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', margin: '24px 0 20px' }}>
              {steps.map((step, idx) => {
                const isPassed = currentStepIndex >= idx;
                return (
                  <div key={step} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1 }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: 'var(--radius-full)',
                        background: isPassed ? 'var(--primary)' : '#edf2f7',
                        color: isPassed ? '#fff' : '#a0aec0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        marginBottom: '6px',
                        transition: 'all 0.3s ease',
                      }}
                    >
                      {isPassed ? '✓' : idx + 1}
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: isPassed ? '700' : '500', color: isPassed ? 'var(--text-dark)' : 'var(--text-muted)' }}>
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Tracking Number Card if available */}
            {order.trackingNumber && (
              <div
                style={{
                  background: '#eff6ff',
                  border: '1.5px solid #bfdbfe',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  marginBottom: '16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <span
                      style={{
                        background: '#2563eb',
                        color: '#ffffff',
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
                    <span style={{ fontSize: '0.8rem', color: '#1e40af', fontWeight: '700' }}>
                      Tracking Number
                    </span>
                  </div>
                  <div style={{ fontFamily: 'monospace', fontWeight: '800', fontSize: '1rem', color: '#1e293b' }}>
                    {order.trackingNumber}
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
                      padding: '8px 16px',
                      fontSize: '0.82rem',
                      fontWeight: '700',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)',
                    }}
                  >
                    Track Package <ExternalLink size={13} />
                  </a>
                )}
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '14px', fontSize: '0.88rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Customer:</span>
                <span style={{ fontWeight: '600' }}>{order.customerName}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Destination:</span>
                <span style={{ fontWeight: '600' }}>{formatShippingAddress(order.shippingAddress)}</span>
              </div>
              {order.shippingMethod && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Shipping Method:</span>
                  <span style={{ fontWeight: '600', fontSize: '0.82rem', textAlign: 'right', maxWidth: '250px' }}>
                    {order.shippingMethod}
                  </span>
                </div>
              )}
              {order.shippedAt && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Shipped On:</span>
                  <span style={{ fontWeight: '600' }}>{new Date(order.shippedAt).toLocaleDateString()}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Total Paid:</span>
                <span style={{ fontWeight: '700', color: 'var(--primary)' }}>${Number(order.totalAmount).toFixed(2)}</span>
              </div>
            </div>

            <div style={{ marginTop: '16px', textAlign: 'center' }}>
              <Link
                href="/orders"
                onClick={onClose}
                className="btn-pill btn-secondary"
                style={{
                  fontSize: '0.82rem',
                  padding: '9px 18px',
                  fontWeight: '700',
                  width: '100%',
                  justifyContent: 'center',
                  textDecoration: 'none',
                  display: 'inline-flex',
                }}
              >
                View All My Purchases & Tracking Page 🛍️
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
