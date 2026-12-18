import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';

export async function GET() {
  return POST();
}

export async function POST() {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@teddyandtales.com').toLowerCase();
    const adminPass = process.env.ADMIN_PASSWORD || 'admin123';

    let admin = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!admin) {
      const hashedPassword = await hashPassword(adminPass);
      admin = await prisma.user.create({
        data: {
          name: 'Teddy Admin',
          email: adminEmail,
          password: hashedPassword,
          role: 'Admin',
          phone: '+1 555-0199',
        },
      });
    }

    const categoriesData = [
      { name: 'Plush & Companions', description: 'Lovable handmade teddy bears, cuddly plush toys and companions.' },
      { name: 'Journals & Notebooks', description: 'Hardcover diaries, blank sketchbooks and grid notebooks.' },
      { name: 'Pens, Ink & Writing', description: 'Fine gel pens, fountain pens, pastel highlighters and calligraphy ink.' },
      { name: 'Washi Tape & Stickers', description: 'Decorative vintage tapes, vinyl sticker sheets and planner accessories.' },
      { name: 'Desk Accessories & Gifts', description: 'Pencil pouches, bookends, enamel pins and desk organizers.' },
    ];

    const categoryMap = {};
    for (const cat of categoriesData) {
      const upserted = await prisma.category.upsert({
        where: { name: cat.name },
        update: {},
        create: cat,
      });
      categoryMap[cat.name] = upserted;
    }

    const productCount = await prisma.product.count();
    if (productCount === 0) {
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
          isFeatured: true,
          badge: 'Bestseller',
          tags: ['plush', 'teddy', 'gift', 'handmade'],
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
          isFeatured: true,
          badge: 'Featured',
          tags: ['journal', 'stationery', 'paper'],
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
          isFeatured: true,
          badge: 'Staff Pick',
          tags: ['pen', 'fountain pen', 'brass', 'writing'],
        },
        {
          title: 'Forest Tale Washi Tape Set (Set of 6)',
          description: 'Gold-foiled Japanese paper tape set featuring whimsical woodland critters, mushrooms, and floral motifs.',
          price: 14.99,
          compareAtPrice: 18.0,
          categoryId: categoryMap['Washi Tape & Stickers']?.id,
          categoryName: 'Washi Tape & Stickers',
          imageUrl: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=800&auto=format&fit=crop&q=80',
          images: ['https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=800&auto=format&fit=crop&q=80'],
          stockQuantity: 50,
          isFeatured: false,
          tags: ['washi tape', 'stickers', 'craft'],
        },
      ];

      for (const p of sampleProducts) {
        await prisma.product.create({ data: p });
      }
    }

    const settings = await prisma.siteSettings.findFirst();
    if (!settings) {
      await prisma.siteSettings.create({
        data: {
          siteName: 'Teddy & Tales',
          tagline: 'Whimsical stationery, art supplies & gifts',
          announcementText: 'Free shipping on orders over $50! 🧸',
          supportEmail: 'support@teddyandtales.com',
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'PostgreSQL (Neon) database initialized and seeded successfully!',
      adminUser: {
        email: adminEmail,
      },
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
