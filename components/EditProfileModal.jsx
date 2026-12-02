'use client';

import React, { useState, useEffect } from 'react';
import { X, User, Mail, Phone, MapPin, Globe, Check, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '../lib/api';

export default function EditProfileModal({
  isOpen,
  onClose,
  user,
  token,
  onProfileUpdated,
  title = 'Edit Profile',
}) {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [nationality, setNationality] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      const nameParts = (user.name || '').trim().split(/\s+/).filter(Boolean);
      setEmail(user.email || '');
      setFirstName(user.firstName || nameParts[0] || '');
      setLastName(user.lastName || nameParts.slice(1).join(' ') || '');
      setPhoneNumber(user.phoneNumber || user.phone || '');
      setAddress(user.address || '');
      setNationality(user.nationality || user.country || 'USA');
      setError('');
      setSuccess(false);
    }
  }, [user, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('A valid email address is required.');
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setError('First and last name are required.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const payload = {
        email: email.trim().toLowerCase(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: phoneNumber.trim() || null,
        address: address.trim() || null,
        nationality: nationality.trim() || null,
      };

      const updated = await api.updateProfile(payload, token);

      // Persist in localStorage
      if (user?.role === 'Admin') {
        localStorage.setItem('teddy_admin_user', JSON.stringify(updated));
      } else {
        localStorage.setItem('teddy_buyer_user', JSON.stringify(updated));
      }

      setSuccess(true);
      if (onProfileUpdated) {
        onProfileUpdated(updated);
      }

      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err) {
      setError(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(6px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.2s ease',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '18px',
          width: '100%',
          maxWidth: '520px',
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
          padding: '28px',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: user?.role === 'Admin' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 101, 132, 0.15)',
                color: user?.role === 'Admin' ? '#0284c7' : 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                {title}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                Update your account details and contact preferences
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              background: '#f1f5f9',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748b',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Success Alert */}
        {success && (
          <div
            style={{
              background: '#f0fdf4',
              border: '1px solid #86efac',
              color: '#15803d',
              borderRadius: '10px',
              padding: '10px 14px',
              fontSize: '0.86rem',
              fontWeight: '600',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Check size={16} />
            <span>Profile updated successfully!</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fca5a5',
              color: '#dc2626',
              borderRadius: '10px',
              padding: '10px 14px',
              fontSize: '0.86rem',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Email Address (Editable) */}
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label" style={{ fontSize: '0.84rem', color: '#475569' }}>
              Email Address <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="your.email@example.com"
                style={{
                  paddingLeft: '38px',
                }}
              />
              <Mail
                size={16}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
            </div>
            <span style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px', display: 'block' }}>
              Order updates, receipts, and store notifications will be sent to this email address.
            </span>
          </div>

          {/* Name Row */}
          <div className="modal-two-col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" style={{ fontSize: '0.84rem' }}>
                First Name *
              </label>
              <input
                type="text"
                className="form-input"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Lily"
              />
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" style={{ fontSize: '0.84rem' }}>
                Last Name *
              </label>
              <input
                type="text"
                className="form-input"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Miller"
              />
            </div>
          </div>

          {/* Phone Number */}
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label" style={{ fontSize: '0.84rem' }}>
              Phone Number
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="tel"
                className="form-input"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 (555) 234-5678"
                style={{ paddingLeft: '38px' }}
              />
              <Phone
                size={16}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
            </div>
          </div>

          {/* Shipping Address */}
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label" style={{ fontSize: '0.84rem' }}>
              Address
            </label>
            <div style={{ position: 'relative' }}>
              <textarea
                className="form-input"
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="123 Evergreen Terrace, Springfield, OR 97477"
                style={{ paddingLeft: '38px', paddingTop: '10px' }}
              />
              <MapPin
                size={16}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '14px',
                  color: '#94a3b8',
                }}
              />
            </div>
          </div>

          {/* Nationality / Country */}
          <div className="form-group" style={{ marginBottom: '24px' }}>
            <label className="form-label" style={{ fontSize: '0.84rem' }}>
              Country / Nationality
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-input"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                placeholder="United States"
                style={{ paddingLeft: '38px' }}
              />
              <Globe
                size={16}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
            </div>
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button
              type="button"
              className="btn-pill"
              onClick={onClose}
              disabled={saving}
              style={{
                background: '#f1f5f9',
                color: '#475569',
                border: '1px solid #cbd5e1',
                padding: '9px 18px',
                fontWeight: '600',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-pill"
              disabled={saving}
              style={{
                background: user?.role === 'Admin' ? '#0284c7' : 'var(--primary)',
                color: '#ffffff',
                padding: '9px 22px',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              <span>{saving ? 'Saving Changes...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

