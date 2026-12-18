import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';

function formatProduct(prod) {
  const imgs = Array.isArray(prod.images) ? prod.images : [];
  return {
    ...prod,
    name: prod.title,
    stock: prod.stockQuantity,
    image: prod.imageUrl || imgs[0] || '',
  };
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const categoryId = searchParams.get('categoryId') || '';
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const sortBy = searchParams.get('sortBy') || '';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('pageSize') || '50', 10);

    const where = { isActive: true };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { categoryName: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (categoryId && categoryId !== 'all') {
      where.OR = [
        ...(where.OR || []),
        { categoryId },
        { categoryName: { equals: categoryId, mode: 'insensitive' } },
      ];
    }

    if (minPrice !== null && minPrice !== '') {
      where.price = { ...(where.price || {}), gte: parseFloat(minPrice) };
    }
    if (maxPrice !== null && maxPrice !== '') {
      where.price = { ...(where.price || {}), lte: parseFloat(maxPrice) };
    }

    let orderBy;
    switch (sortBy) {
      case 'price_asc':
        orderBy = { price: 'asc' };
        break;
      case 'price_desc':
        orderBy = { price: 'desc' };
        break;
      case 'name_asc':
        orderBy = { title: 'asc' };
        break;
      case 'name_desc':
        orderBy = { title: 'desc' };
        break;
      case 'featured':
        orderBy = [{ isFeatured: 'desc' }, { createdAt: 'desc' }];
        break;
      default:
        orderBy = { createdAt: 'desc' };
    }

    const skip = (page - 1) * pageSize;
    const [items, totalCount] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      items: items.map(formatProduct),
      totalCount,
      page,
      pageSize,
      totalPages: Math.ceil(totalCount / pageSize),
    });
  } catch (error) {
    console.error('Fetch products error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authUser = getUserFromRequest(request);
    if (!authUser || authUser.role !== 'Admin') {
      return NextResponse.json({ message: 'Forbidden. Admin role required.' }, { status: 403 });
    }

    const body = await request.json();
    const {
      title,
      name,
      description,
      price,
      compareAtPrice,
      costPrice,
      sku,
      barcode,
      stockQuantity,
      stock,
      categoryId,
      categoryName,
      imageUrl,
      images,
      isActive,
      isFeatured,
      badge,
      tags,
      variants,
      shippingMethod,
      shippingOptions,
      shippingCost,
      isFreeShipping,
      estimatedDeliveryTime,
      handlingTime,
      returnPolicy,
      hasOffer,
      offerType,
      offerName,
      offerDiscountPercent,
      offerMinQuantity,
    } = body;

    const prodTitle = (title || name || '').trim();
    if (!prodTitle) {
      return NextResponse.json({ message: 'Product title is required' }, { status: 400 });
    }

    if (price === undefined || price === null || isNaN(price)) {
      return NextResponse.json({ message: 'A valid price is required' }, { status: 400 });
    }

    let resolvedCategoryName = categoryName || 'General';
    let resolvedCategoryId = null;
    if (categoryId) {
      const cat = await prisma.category.findFirst({
        where: {
          OR: [{ id: categoryId }, { name: categoryId }],
        },
      });
      if (cat) {
        resolvedCategoryId = cat.id;
        resolvedCategoryName = cat.name;
      }
    }

    const imageList = Array.isArray(images) && images.length > 0 ? images : imageUrl ? [imageUrl] : [];
    const mainImage = imageUrl || imageList[0] || '';

    const product = await prisma.product.create({
      data: {
        title: prodTitle,
        description: description || '',
        price: parseFloat(price),
        compareAtPrice: compareAtPrice ? parseFloat(compareAtPrice) : null,
        costPrice: costPrice ? parseFloat(costPrice) : null,
        sku: sku || '',
        barcode: barcode || '',
        stockQuantity: parseInt(stockQuantity !== undefined ? stockQuantity : stock || 0, 10),
        categoryId: resolvedCategoryId,
        categoryName: resolvedCategoryName,
        imageUrl: mainImage,
        images: imageList,
        isActive: isActive !== undefined ? isActive : true,
        isFeatured: isFeatured !== undefined ? isFeatured : false,
        badge: badge || '',
        tags: Array.isArray(tags) ? tags : [],
        variants: Array.isArray(variants) ? variants : [],
        shippingMethod: shippingMethod || '',
        shippingOptions: shippingOptions || '',
        shippingCost: shippingCost !== undefined ? parseFloat(shippingCost) || 0 : 0,
        isFreeShipping: Boolean(isFreeShipping),
        estimatedDeliveryTime: estimatedDeliveryTime || '',
        handlingTime: handlingTime || '1 Business Day',
        returnPolicy: returnPolicy || '',
        hasOffer: Boolean(hasOffer),
        offerType: offerType || null,
        offerName: offerName || null,
        offerDiscountPercent: offerDiscountPercent !== undefined ? parseFloat(offerDiscountPercent) || 0 : 0,
        offerMinQuantity: offerMinQuantity !== undefined ? parseInt(offerMinQuantity, 10) || 1 : 1,
      },
    });

    return NextResponse.json(formatProduct(product), { status: 201 });
  } catch (error) {
    console.error('Create product error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to create product' },
      { status: 500 }
    );
  }
}
