/**
 * Database Seed Script for Teddy & Tales (MongoDB)
 * Run: npm run seed
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

// Read environment variables from .env.local if present
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const idx = trimmed.indexOf('=');
      if (idx !== -1) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim();
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  });
}

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/teddyandtales';

async function seed() {
  console.log('Connecting to MongoDB at:', MONGODB_URI.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@'));
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB.');

  const db = mongoose.connection.db;

  // 1. Seed Admin
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@teddyandtales.com').toLowerCase();
  const existingAdmin = await db.collection('users').findOne({ email: adminEmail });
  if (!existingAdmin) {
    const salt = await bcrypt.genSalt(10);
    const password = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin123!', salt);
    await db.collection('users').insertOne({
      name: 'Teddy Admin',
      email: adminEmail,
      password,
      role: 'Admin',
      phone: '+1 555-0199',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log('✅ Created Admin user:', adminEmail);
  } else {
    console.log('ℹ️ Admin user already exists:', adminEmail);
  }

  // 2. Seed Categories
  const categories = [
    { name: 'Plush & Companions', description: 'Lovable handmade teddy bears, cuddly plush toys and companions.', isActive: true },
    { name: 'Journals & Notebooks', description: 'Hardcover diaries, blank sketchbooks and grid notebooks.', isActive: true },
    { name: 'Pens, Ink & Writing', description: 'Fine gel pens, fountain pens, pastel highlighters and calligraphy ink.', isActive: true },
    { name: 'Washi Tape & Stickers', description: 'Decorative vintage tapes, vinyl sticker sheets and planner accessories.', isActive: true },
    { name: 'Desk Accessories & Gifts', description: 'Pencil pouches, bookends, enamel pins and desk organizers.', isActive: true },
  ];

  for (const cat of categories) {
    const exists = await db.collection('categories').findOne({ name: cat.name });
    if (!exists) {
      await db.collection('categories').insertOne({ ...cat, createdAt: new Date(), updatedAt: new Date() });
    }
  }
  console.log('✅ Categories seeded.');

  // 3. Seed Sample Products
  const prodCount = await db.collection('products').countDocuments();
  if (prodCount === 0) {
    const plushCat = await db.collection('categories').findOne({ name: 'Plush & Companions' });
    const journalCat = await db.collection('categories').findOne({ name: 'Journals & Notebooks' });
    const penCat = await db.collection('categories').findOne({ name: 'Pens, Ink & Writing' });

    const sampleProducts = [
      {
        title: 'The Storyteller Teddy Bear',
        description: 'A cozy vintage-style plush teddy bear with embroidered paws and a timeless corduroy bow tie.',
        price: 34.99,
        compareAtPrice: 42.0,
        category: plushCat ? plushCat._id : null,
        categoryName: 'Plush & Companions',
        imageUrl: 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=800&auto=format&fit=crop&q=80',
        images: ['https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=800&auto=format&fit=crop&q=80'],
        stockQuantity: 25,
        isActive: true,
        isFeatured: true,
        badge: 'Bestseller',
        tags: ['plush', 'teddy', 'gift', 'handmade'],
        variants: [],
        ratings: { average: 5.0, count: 8 },
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        title: 'Linen Bound Botanical Journal',
        description: '240 pages of 120gsm fountain-pen friendly paper with gold foil stamping and ribbon bookmark.',
        price: 22.5,
        compareAtPrice: 28.0,
        category: journalCat ? journalCat._id : null,
        categoryName: 'Journals & Notebooks',
        imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80',
        images: ['https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80'],
        stockQuantity: 40,
        isActive: true,
        isFeatured: true,
        badge: 'Featured',
        tags: ['journal', 'stationery', 'paper'],
        variants: [],
        ratings: { average: 4.8, count: 12 },
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        title: 'Vintage Brass Fountain Pen',
        description: 'Solid brass body pen with a fine German iridium nib and refillable ink converter.',
        price: 29.0,
        category: penCat ? penCat._id : null,
        categoryName: 'Pens, Ink & Writing',
        imageUrl: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&auto=format&fit=crop&q=80',
        images: ['https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&auto=format&fit=crop&q=80'],
        stockQuantity: 18,
        isActive: true,
        isFeatured: true,
        badge: 'Staff Pick',
        tags: ['pen', 'fountain pen', 'brass', 'writing'],
        variants: [],
        ratings: { average: 4.9, count: 5 },
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    await db.collection('products').insertMany(sampleProducts);
    console.log('✅ Sample products seeded.');
  }

  // 4. Seed Site Settings
  const settingsCount = await db.collection('sitesettings').countDocuments();
  if (settingsCount === 0) {
    await db.collection('sitesettings').insertOne({
      siteName: 'Teddy & Tales',
      tagline: 'Whimsical stationery, art supplies & gifts',
      announcementText: 'Free shipping on orders over $50! 🧸',
      supportEmail: 'support@teddyandtales.com',
      shippingFee: 5.0,
      freeShippingThreshold: 50.0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log('✅ Site settings seeded.');
  }

  console.log('\n🎉 Database seeding complete!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding error:', err);
  process.exit(1);
});
