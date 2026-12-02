'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Search, ShoppingCart, User, LogOut, PackageSearch, Package, UserCog, ShoppingBag, Menu, X } from 'lucide-react';
import EditProfileModal from './EditProfileModal';

export default function Navbar({
  searchTerm,
  setSearchTerm,
  cartCount,
  onOpenCart,
  onOpenAuth,
  onOpenTracker,
  buyerUser,
  buyerToken,
  onLogoutBuyer,
  onProfileUpdated,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleShopClick = (e) => {
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      const el = document.getElementById('catalog-section');
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <header className="navbar-wrapper">
      <div className="container">
        <div className="navbar">
            <Link href="/" className="brand">
              <img src="/logo.jpg" alt="Teddy and Tales And Treasure Hunt Logo" className="brand-logo-img" />
              <span className="brand-text">
                <span>Teddy and Tales</span>
                <span className="brand-subtitle">And Treasure Hunt</span>
              </span>
            </Link>

            <div className="search-bar-wrap">
              <Search className="search-icon-svg" size={20} />
              <input
                type="text"
                className="search-input"
                placeholder="Search soft plushies, storybooks, pencils, erasers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Mobile Right Controls: Cart + Hamburger */}
            <div className="mobile-nav-controls">
              <button
                type="button"
                className="cart-btn"
                onClick={onOpenCart}
                aria-label="Shopping Cart"
              >
                <ShoppingCart size={20} />
                <span className="cart-badge">{cartCount}</span>
              </button>
              <button
                type="button"
                className="mobile-hamburger-btn"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>

            <div className="nav-actions">
              <Link
                href="/#catalog-section"
                className="btn-pill btn-secondary"
                title="Browse full catalog products"
                onClick={handleShopClick}
                style={{ fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <ShoppingBag size={17} />
                <span>Shop</span>
              </Link>

              <button
                type="button"
                className="btn-pill btn-secondary"
                onClick={onOpenTracker}
                title="Track your order delivery"
              >
                <PackageSearch size={18} />
                <span>Track Order</span>
              </button>

              <Link
                href="/orders"
                className="btn-pill btn-secondary"
                title="View your purchased items and live tracking"
                style={{ fontWeight: '700', textDecoration: 'none' }}
              >
                <Package size={17} />
                <span>My Purchases &amp; Orders</span>
              </Link>

              {buyerUser ? (
                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="btn-pill btn-outline"
                    onClick={() => setProfileOpen(!profileOpen)}
                  >
                    <User size={18} />
                    <span>Hi, {buyerUser.firstName || 'Buyer'}!</span>
                  </button>

                  {profileOpen && (
                    <div
                      className="nav-profile-dropdown"
                      style={{
                        position: 'absolute',
                        top: '120%',
                        right: 0,
                        background: '#ffffff',
                        boxShadow: 'var(--shadow-lg)',
                        borderRadius: 'var(--radius-md)',
                        padding: '16px',
                        width: '240px',
                        zIndex: 200,
                        border: '1px solid var(--border-light)',
                      }}
                    >
                      <div style={{ paddingBottom: '12px', borderBottom: '1px solid var(--border-light)' }}>
                        <div style={{ fontWeight: '700', color: 'var(--text-dark)' }}>
                          {buyerUser.firstName} {buyerUser.lastName}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {buyerUser.email}
                        </div>
                        <div
                          style={{
                            marginTop: '6px',
                            display: 'inline-block',
                            background: '#e6fcf5',
                            color: '#0ca678',
                            fontSize: '0.72rem',
                            fontWeight: '700',
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-full)',
                          }}
                        >
                          Customer Account 🌟
                        </div>
                      </div>

                      {/* Edit Profile Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          setEditProfileOpen(true);
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          color: '#1e293b',
                          padding: '10px 0',
                          fontWeight: '700',
                          fontSize: '0.88rem',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          textAlign: 'left',
                          borderBottom: '1px solid var(--border-light)',
                        }}
                      >
                        <UserCog size={16} style={{ color: 'var(--primary)' }} />
                        <span>Edit Profile</span>
                      </button>

                      {/* Buyer Orders Page Link */}
                      <Link
                        href="/orders"
                        onClick={() => setProfileOpen(false)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          color: '#1e293b',
                          padding: '10px 0',
                          fontWeight: '700',
                          fontSize: '0.88rem',
                          textDecoration: 'none',
                          borderBottom: '1px solid var(--border-light)',
                        }}
                      >
                        <Package size={16} style={{ color: 'var(--primary)' }} />
                        <span>My Purchases & Orders 📦</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onLogoutBuyer();
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          color: '#e53e3e',
                          padding: '10px 0 4px',
                          fontWeight: '600',
                          fontSize: '0.9rem',
                        }}
                      >
                        <LogOut size={16} />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-pill btn-primary"
                  onClick={onOpenAuth}
                >
                  <User size={18} />
                  <span>Buyer Login</span>
                </button>
              )}

              <button
                type="button"
                className="cart-btn"
                onClick={onOpenCart}
                aria-label="Shopping Cart"
              >
                <ShoppingCart size={20} />
                <span>Cart</span>
                <span className="cart-badge">{cartCount}</span>
              </button>
            </div>
          </div>

          {/* Mobile Hamburger Dropdown Menu */}
          {mobileMenuOpen && (
            <nav className="mobile-nav-menu" aria-label="Mobile Navigation">
              <Link href="/#catalog-section" className="mobile-nav-item" onClick={handleShopClick}>
                <ShoppingBag size={18} />
                <span>Shop</span>
              </Link>

              <button
                type="button"
                className="mobile-nav-item"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenTracker();
                }}
              >
                <PackageSearch size={18} />
                <span>Track Order</span>
              </button>

              <Link
                href="/orders"
                className="mobile-nav-item"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Package size={18} />
                <span>My Purchases &amp; Orders</span>
              </Link>

              {buyerUser ? (
                <div className="mobile-nav-user-box">
                  <div className="mobile-nav-user-info">
                    <div style={{ fontWeight: '700', color: 'var(--text-dark)' }}>
                      {buyerUser.firstName} {buyerUser.lastName}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {buyerUser.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="mobile-nav-item"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setEditProfileOpen(true);
                    }}
                  >
                    <UserCog size={18} style={{ color: 'var(--primary)' }} />
                    <span>Edit Profile</span>
                  </button>
                  <button
                    type="button"
                    className="mobile-nav-item"
                    style={{ color: '#e53e3e' }}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogoutBuyer();
                    }}
                  >
                    <LogOut size={18} />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-pill btn-primary"
                  style={{ width: '100%', justifyContent: 'center', marginTop: '6px' }}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth();
                  }}
                >
                  <User size={18} />
                  <span>Buyer Login</span>
                </button>
              )}
            </nav>
          )}
        </div>

        {buyerUser && (
          <EditProfileModal
            isOpen={editProfileOpen}
            onClose={() => setEditProfileOpen(false)}
            user={buyerUser}
            token={buyerToken || (typeof window !== 'undefined' ? localStorage.getItem('teddy_buyer_token') : null)}
            onProfileUpdated={onProfileUpdated}
            title="Edit Buyer Profile"
          />
        )}
      </header>
  );
}
