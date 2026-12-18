/**
 * Database Seed Script for Teddy & Tales (PostgreSQL / Prisma)
 * Run: npm run seed
 */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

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

const prisma = new PrismaClient();

async function seed() {
  console.log('Connecting to Neon PostgreSQL...');

  // 1. Seed Admin
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@teddyandtales.com').toLowerCase();
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const password = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
    await prisma.user.create({
      data: {
        name: 'Teddy Admin',
        email: adminEmail,
        password,
        role: 'Admin',
        phone: '+1 555-0199',
      },
    });
    console.log('✅ Created Admin user:', adminEmail);
  } else {
    console.log('ℹ️ Admin user already exists:', adminEmail);
  }

  // 2. Seed Sample Customer
  const customerEmail = 'customer@teddyandtales.com';
  const existingCustomer = await prisma.user.findUnique({ where: { email: customerEmail } });
  if (!existingCustomer) {
    const password = await bcrypt.hash('Customer123!', 10);
    await prisma.user.create({
      data: {
        name: 'Lily Watson',
        email: customerEmail,
        password,
        role: 'User',
        phone: '(555) 234-5678',
        address: '123 Sunny Lane',
        city: 'Springfield',
        postalCode: '62704',
        country: 'United States',
      },
    });
    console.log('✅ Created Customer user:', customerEmail);
  }

  // 3. Seed Categories
  const categories = [
    { name: 'Plush & Companions', description: 'Lovable handmade teddy bears, cuddly plush toys and companions.', isActive: true },
    { name: 'Journals & Notebooks', description: 'Hardcover diaries, blank sketchbooks and grid notebooks.', isActive: true },
    { name: 'Pens, Ink & Writing', description: 'Fine gel pens, fountain pens, pastel highlighters and calligraphy ink.', isActive: true },
    { name: 'Washi Tape & Stickers', description: 'Decorative vintage tapes, vinyl sticker sheets and planner accessories.', isActive: true },
    { name: 'Desk Accessories & Gifts', description: 'Pencil pouches, bookends, enamel pins and desk organizers.', isActive: true },
  ];

  const categoryMap = {};
  for (const cat of categories) {
    const upserted = await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
    categoryMap[cat.name] = upserted;
  }
  console.log('✅ Categories seeded.');

  // 4. Seed Sample Products
  const prodCount = await prisma.product.count();
  if (prodCount === 0) {
    const sampleProducts = [
      {
        title: 'The Storyteller Teddy Bear',
        description: 'A cozy vintage-style plush teddy bear with embroidered paws and a timeless corduroy bow tie.',
        price: 34.99,
        compareAtPrice: 42.0,
        categoryId: categoryMap['Plush & Companions']?.id,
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
      },
      {
        title: 'Linen Bound Botanical Journal',
        description: '240 pages of 120gsm fountain-pen friendly paper with gold foil stamping and ribbon bookmark.',
        price: 22.5,
        compareAtPrice: 28.0,
        categoryId: categoryMap['Journals & Notebooks']?.id,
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
      },
      {
        title: 'Vintage Brass Fountain Pen',
        description: 'Solid brass body pen with a fine German iridium nib and refillable ink converter.',
        price: 29.0,
        categoryId: categoryMap['Pens, Ink & Writing']?.id,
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
      },
    ];

    for (const p of sampleProducts) {
      await prisma.product.create({ data: p });
    }
    console.log('✅ Sample products seeded.');
  }

  // 5. Seed Site Settings
  const settingsCount = await prisma.siteSettings.count();
  if (settingsCount === 0) {
    await prisma.siteSettings.create({
      data: {
        siteName: 'Teddy & Tales',
        tagline: 'Whimsical stationery, art supplies & gifts',
        announcementText: 'Free shipping on orders over $50! 🧸',
        supportEmail: 'support@teddyandtales.com',
        shippingFee: 5.0,
        freeShippingThreshold: 50.0,
      },
    });
    console.log('✅ Site settings seeded.');
  }

  console.log('\n🎉 Neon PostgreSQL seeding complete!');
  await prisma.$disconnect();
}

seed().catch(async (err) => {
  console.error('Seeding error:', err);
  await prisma.$disconnect();
  process.exit(1);
});
