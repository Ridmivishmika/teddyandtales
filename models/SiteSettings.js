import mongoose from 'mongoose';

const SiteSettingsSchema = new mongoose.Schema(
  {
    siteName: { type: String, default: 'Teddy & Tales' },
    tagline: { type: String, default: 'Whimsical stationery, art supplies & gifts' },
    announcementText: { type: String, default: 'Free shipping on orders over $50! 🧸' },
    heroTitle: { type: String, default: 'Stories written with love & whimsy' },
    heroSubtitle: { type: String, default: 'Explore handcrafted journals, cute plushies, fine stationery & joyful gifts.' },
    supportEmail: { type: String, default: 'support@teddyandtales.com' },
    supportPhone: { type: String, default: '+1 (555) 345-6789' },
    shippingFee: { type: Number, default: 5.0 },
    freeShippingThreshold: { type: Number, default: 50.0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export default mongoose.models.SiteSettings || mongoose.model('SiteSettings', SiteSettingsSchema);
