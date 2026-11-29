'use client';

import React, { useState } from 'react';
import { api } from '../lib/api';
import { X, User, Lock, Mail, MapPin, Phone, ShieldAlert, Sparkles, Truck } from 'lucide-react';

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'
];

export default function AuthModal({ isOpen, onClose, onLoginSuccess, showToast }) {
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('CA');
  const [zipCode, setZipCode] = useState('');
  const [country] = useState('United States (USA)');
  const [phone, setPhone] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        if (!fullName.trim() || !email.trim() || !password.trim()) {
          setError('Please fill in your name, email, and password.');
          setLoading(false);
          return;
        }

        if (!streetAddress.trim() || !city.trim() || !zipCode.trim()) {
          setError('Please provide a complete USA delivery address (Street, City, State, ZIP).');
          setLoading(false);
          return;
        }

        const nameParts = fullName.trim().split(/\s+/);
        const fName = nameParts[0] || 'Customer';
        const lName = nameParts.slice(1).join(' ') || fName;

        const fullDeliveryAddress = `${streetAddress.trim()}, ${city.trim()}, ${state} ${zipCode.trim()}, United States`;

        const addressDetails = {
          fullName: fullName.trim(),
          streetAddress: streetAddress.trim(),
          city: city.trim(),
          state: state.trim(),
          zipCode: zipCode.trim(),
          country: 'United States (USA)',
          phone: phone.trim() || '',
        };

        const registerData = {
          firstName: fName,
          lastName: lName,
          email: email.trim().toLowerCase(),
          password: password,
          address: fullDeliveryAddress,
          zipCode: zipCode.trim(),
          nationality: 'United States',
          phoneNumber: phone.trim() || null,
          role: 'Customer', // Explicitly registering as Customer/Buyer
        };

        const res = await api.register(registerData);

        // Store structured address details for instant prefill
        localStorage.setItem('teddy_buyer_address_details', JSON.stringify(addressDetails));

        if (res?.token && res?.user) {
          localStorage.setItem('teddy_buyer_token', res.token);
          localStorage.setItem('teddy_buyer_user', JSON.stringify(res.user));
          onLoginSuccess(res.user, res.token);
          showToast(`🎉 Account created! Welcome to Teddy and Tales, ${res.user.firstName}!`, 'success');
          onClose();
        } else {
          showToast('🎉 Account registered successfully! You can now log in.', 'success');
          setIsRegister(false);
          setPassword('');
        }
      } else {
        // Buyer Login Flow
        const res = await api.login(email.trim().toLowerCase(), password);

        // Admin accounts CANNOT log in through the buyer storefront
        if (res?.user?.role === 'Admin') {
          setError('This login is for customer accounts only.');
          setLoading(false);
          return;
        }

        // Successfully authenticated as a Buyer
        localStorage.setItem('teddy_buyer_token', res.token);
        localStorage.setItem('teddy_buyer_user', JSON.stringify(res.user));

        onLoginSuccess(res.user, res.token);
        showToast(`🧸 Welcome back, ${res.user.firstName}!`, 'success');
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 1100, padding: '16px', overflowY: 'auto' }}>
      <div
        className="modal-box"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: isRegister ? '560px' : '440px',
          maxHeight: '92vh',
          overflowY: 'auto',
          borderRadius: '20px',
          padding: '32px 28px',
          background: '#ffffff',
          position: 'relative',
          margin: 'auto',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        <button className="modal-close-btn" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <img
              src="/logo.jpg"
              alt="Teddy and Tales"
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2.5px solid #ffccd5',
                boxShadow: '0 6px 18px rgba(255, 101, 132, 0.2)',
              }}
            />
          </div>
          <h2 style={{ fontSize: '1.45rem', color: '#1a202c', margin: '0 0 6px 0', fontWeight: '800' }}>
            {isRegister ? 'Create Buyer Account' : 'Welcome Back!'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', margin: 0 }}>
            {isRegister
              ? 'Enter your contact and USA shipping address for fast checkout & delivery tracking.'
              : 'Sign in to access your saved cart and orders.'}
          </p>
        </div>

        {error && (
          <div
            style={{
              background: '#fff5f5',
              border: '1.5px solid #feb2b2',
              color: '#c53030',
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.86rem',
              fontWeight: '600',
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              lineHeight: '1.4',
            }}
          >
            <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label className="form-label" style={{ fontSize: '0.84rem' }}>Full Name *</label>
              <input
                type="text"
                className="form-input"
                required
                placeholder="Lily Watson"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoFocus
              />
            </div>
          )}

          <div className="modal-two-col" style={{ display: 'grid', gridTemplateColumns: isRegister ? '1fr 1fr' : '1fr', gap: '12px' }}>
            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label className="form-label" style={{ fontSize: '0.84rem' }}>Email Address *</label>
              <input
                type="email"
                className="form-input"
                required
                placeholder="lily@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label className="form-label" style={{ fontSize: '0.84rem' }}>Password *</label>
              <input
                type="password"
                className="form-input"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {/* USA SHIPPING & DELIVERY DETAILS SECTION (ASKED ON SIGNUP) */}
          {isRegister && (
            <div
              style={{
                marginTop: '10px',
                marginBottom: '16px',
                padding: '16px',
                background: '#f8fafc',
                borderRadius: '14px',
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Truck size={17} color="var(--primary)" />
                <span style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0f172a' }}>
                  USA Shipping & Delivery Details
                </span>
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label" style={{ fontSize: '0.8rem' }}>Street Address *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="123 Sunny Lane, Sunshine City"
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  style={{ padding: '8px 12px', fontSize: '0.88rem' }}
                />
              </div>

              <div className="modal-two-col" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>City *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    placeholder="Spronn"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    style={{ padding: '8px 10px', fontSize: '0.88rem' }}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>State *</label>
                  <select
                    className="form-input"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    style={{ padding: '8px 10px', fontSize: '0.88rem' }}
                  >
                    {US_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-two-col" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>ZIP Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    placeholder="23232"
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                    style={{ padding: '8px 10px', fontSize: '0.88rem' }}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>Country</label>
                  <input
                    type="text"
                    className="form-input"
                    value={country}
                    disabled
                    style={{ padding: '8px 10px', fontSize: '0.84rem', background: '#e2e8f0', color: '#475569' }}
                  />
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontSize: '0.8rem' }}>Phone Number (Optional)</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="(555) 234-5678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ padding: '8px 12px', fontSize: '0.88rem' }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn-pill btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '13px', marginTop: '6px', fontSize: '0.98rem', fontWeight: '700' }}
            disabled={loading}
          >
            {loading ? 'Processing...' : isRegister ? 'Sign Up as Buyer 🚀' : 'Sign In as Buyer 🧸'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '18px', fontSize: '0.88rem' }}>
          {isRegister ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Already registered?{' '}
              <button
                type="button"
                style={{ color: 'var(--primary)', fontWeight: '700', background: 'none', border: 'none', cursor: 'pointer' }}
                onClick={() => {
                  setIsRegister(false);
                  setError('');
                }}
              >
                Sign In
              </button>
            </p>
          ) : (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              New customer?{' '}
              <button
                type="button"
                style={{ color: 'var(--primary)', fontWeight: '700', background: 'none', border: 'none', cursor: 'pointer' }}
                onClick={() => {
                  setIsRegister(true);
                  setError('');
                }}
              >
                Create Account & Save Address
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
