'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { User, Mail, Phone, MapPin, Globe, Check, AlertCircle, Loader2, ArrowLeft, Shield } from 'lucide-react';
import { api } from '../../lib/api';

function ProfileFormContent() {
  const searchParams = useSearchParams();
  const isAdminMode = searchParams.get('role') === 'admin';

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [nationality, setNationality] = useState('United States');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const applyUserToForm = (u) => {
    if (!u) return;
    const nameParts = (u.name || '').trim().split(/\s+/).filter(Boolean);
    setEmail(u.email || '');
    setFirstName(u.firstName || nameParts[0] || '');
    setLastName(u.lastName || nameParts.slice(1).join(' ') || '');
    setPhoneNumber(u.phoneNumber || u.phone || '');
    setAddress(u.address || '');
    setNationality(u.nationality || u.country || 'United States');
  };

  useEffect(() => {
    try {
      const tokenKey = isAdminMode ? 'teddy_admin_token' : 'teddy_buyer_token';
      const userKey = isAdminMode ? 'teddy_admin_user' : 'teddy_buyer_user';
      const storedToken = localStorage.getItem(tokenKey);
      const storedUser = localStorage.getItem(userKey);

      if (storedToken) setToken(storedToken);
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        setUser(parsed);
        applyUserToForm(parsed);
      }

      if (storedToken) {
        api
          .getCurrentUser(storedToken)
          .then((freshUser) => {
            if (freshUser) {
              setUser(freshUser);
              applyUserToForm(freshUser);
              localStorage.setItem(userKey, JSON.stringify(freshUser));
            }
          })
          .catch(() => {});
      }
    } catch (e) {
      console.error('Error loading profile:', e);
    } finally {
      setLoaded(true);
    }
  }, [isAdminMode]);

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
      setSuccess(false);

      const payload = {
        email: email.trim().toLowerCase(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: phoneNumber.trim() || null,
        address: address.trim() || null,
        nationality: nationality.trim() || null,
      };

      const updated = await api.updateProfile(payload, token);
      const userKey = isAdminMode || user?.role === 'Admin' ? 'teddy_admin_user' : 'teddy_buyer_user';
      localStorage.setItem(userKey, JSON.stringify(updated));
      setUser(updated);
      applyUserToForm(updated);
      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const backHref = isAdminMode ? '/admin' : '/';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main)', padding: '24px 16px 60px' }}>
      <div style={{ maxWidth: '640px', margin: '0 auto' }}>
        <div style={{ marginBottom: '18px' }}>
          <Link
            href={backHref}
            className="btn-pill btn-secondary"
            style={{ textDecoration: 'none', padding: '8px 16px', fontSize: '0.88rem' }}
          >
            <ArrowLeft size={16} />
            <span>{isAdminMode ? 'Back to Admin Portal' : 'Back to Store'}</span>
          </Link>
        </div>

        <div
          style={{
            background: '#ffffff',
            borderRadius: '22px',
            border: '1.5px solid var(--border-light)',
            boxShadow: 'var(--shadow-md)',
            padding: '28px 24px',
          }}
        >
          {!loaded ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
              Loading profile...
            </div>
          ) : !token || !user ? (
            <div style={{ textAlign: 'center', padding: '32px 12px' }}>
              <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🔒</div>
              <h1 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>Sign In Required</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '20px' }}>
                Please sign in first to view and edit your profile details.
              </p>
              <Link href={backHref} className="btn-pill btn-primary" style={{ textDecoration: 'none' }}>
                {isAdminMode ? 'Go to Admin Login' : 'Go to Storefront'}
              </Link>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px', paddingBottom: '18px', borderBottom: '1px solid var(--border-light)' }}>
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '50%',
                    background: isAdminMode ? 'rgba(56, 189, 248, 0.15)' : 'var(--primary-light)',
                    color: isAdminMode ? '#0284c7' : 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {isAdminMode ? <Shield size={24} /> : <User size={24} />}
                </div>
                <div>
                  <h1 style={{ fontSize: '1.45rem', margin: 0, color: '#0f172a' }}>
                    {isAdminMode ? 'Edit Admin Profile' : 'Edit Buyer Profile'}
                  </h1>
                  <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    Update your account details, shipping address, and contact preferences
                  </p>
                </div>
              </div>

              {success && (
                <div
                  style={{
                    background: '#f0fdf4',
                    border: '1px solid #86efac',
                    color: '#15803d',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    fontSize: '0.88rem',
                    fontWeight: '600',
                    marginBottom: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <Check size={16} />
                  <span>Profile updated successfully!</span>
                </div>
              )}

              {error && (
                <div
                  style={{
                    background: '#fef2f2',
                    border: '1px solid #fca5a5',
                    color: '#dc2626',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    fontSize: '0.88rem',
                    marginBottom: '18px',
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
                      style={{ paddingLeft: '38px' }}
                    />
                    <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  </div>
                </div>

                <div className="modal-two-col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.84rem' }}>First Name *</label>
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
                    <label className="form-label" style={{ fontSize: '0.84rem' }}>Last Name *</label>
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

                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label" style={{ fontSize: '0.84rem' }}>Phone Number</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="tel"
                      className="form-input"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+1 (555) 234-5678"
                      style={{ paddingLeft: '38px' }}
                    />
                    <Phone size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label" style={{ fontSize: '0.84rem' }}>Address</label>
                  <div style={{ position: 'relative' }}>
                    <textarea
                      className="form-input"
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="123 Evergreen Terrace, Springfield, OR 97477"
                      style={{ paddingLeft: '38px', paddingTop: '10px' }}
                    />
                    <MapPin size={16} style={{ position: 'absolute', left: '12px', top: '14px', color: '#94a3b8' }} />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '24px' }}>
                  <label className="form-label" style={{ fontSize: '0.84rem' }}>Country / Nationality</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      className="form-input"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      placeholder="United States"
                      style={{ paddingLeft: '38px' }}
                    />
                    <Globe size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
                  <Link
                    href={backHref}
                    className="btn-pill btn-secondary"
                    style={{ textDecoration: 'none', padding: '10px 20px' }}
                  >
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    className="btn-pill"
                    disabled={saving}
                    style={{
                      background: isAdminMode ? '#0284c7' : 'var(--primary)',
                      color: '#ffffff',
                      padding: '10px 24px',
                      fontWeight: '700',
                    }}
                  >
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                    <span>{saving ? 'Saving...' : 'Save Profile'}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div style={{ padding: '40px', textAlign: 'center' }}>Loading profile...</div>}>
      <ProfileFormContent />
    </Suspense>
  );
}
