'use client';

import React from 'react';
import { Sparkles, HeartHandshake, ArrowRight } from 'lucide-react';

export default function Hero({ onExploreClick }) {
  return (
    <section className="hero-section">
      <div className="container">
        <div className="hero-card">
          <div>
            <div className="hero-tag">
              <Sparkles size={16} />
              <span>Magical Plushies & Joyful School Supplies</span>
            </div>

            <h1 className="hero-title">
              Cuddles, Stories & <span>Everyday Adventures</span> 🎈
            </h1>

            <p className="hero-desc">
              Discover child-safe huggable teddy bears, illustrated storybooks, pastel kawaii
              stationery sets, and delightful bundles crafted to inspire imagination.
            </p>

            <div className="hero-buttons">
              <button
                type="button"
                className="btn-pill btn-primary"
                style={{ padding: '14px 28px', fontSize: '1.05rem' }}
                onClick={onExploreClick}
              >
                <span>Explore Catalog</span>
                <ArrowRight size={18} />
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: '600' }}>
                <HeartHandshake size={20} color="var(--primary)" />
                <span>100% Non-Toxic & Child-Safe Materials</span>
              </div>
            </div>
          </div>

          <div className="hero-graphic">
            <div className="hero-logo-card">
              <img
                src="/logo.jpg"
                alt="Teddy and Tales - Children's Plushies, Storybooks & Stationery"
                className="hero-logo-img"
              />
              <div className="hero-bubble hero-bubble-top">🧸 Story Time</div>
              <div className="hero-bubble hero-bubble-bottom">✨ Pure Cuddles</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
