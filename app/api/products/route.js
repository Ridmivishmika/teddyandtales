import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Product from '@/models/Product';
import Category from '@/models/Category';
import { getUserFromRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);

    const search = searchParams.get('search') || '';
    const categoryId = searchParams.get('categoryId') || '';
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const sortBy = searchParams.get('sortBy') || 'createdAt_desc';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const pageSize = Math.max(1, parseInt(searchParams.get('pageSize') || '50', 10));

    const filter = { isActive: true };

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    if (categoryId && categoryId !== 'all') {
      filter.$or = filter.$or || [];
      // match either category ObjectId or categoryName
      if (categoryId.match(/^[0-9a-fA-F]{24}$/)) {
        filter.$or.push({ category: categoryId });
      }
      filter.$or.push({ categoryName: { $regex: new RegExp(`^${categoryId}$`, 'i') } });
    }

    if (minPrice !== null && minPrice !== undefined && minPrice !== '') {
      filter.price = filter.price || {};
      filter.price.$gte = parseFloat(minPrice);
    }

    if (maxPrice !== null && maxPrice !== undefined && maxPrice !== '') {
      filter.price = filter.price || {};
      filter.price.$lte = parseFloat(maxPrice);
    }

    // Sorting
    let sortObj = { createdAt: -1 };
    switch (sortBy) {
      case 'price_asc':
        sortObj = { price: 1 };
        break;
      case 'price_desc':
        sortObj = { price: -1 };
        break;
      case 'name_asc':
        sortObj = { title: 1 };
        break;
      case 'name_desc':
        sortObj = { title: -1 };
        break;
      case 'rating':
        sortObj = { 'ratings.average': -1 };
        break;
      case 'featured':
        sortObj = { isFeatured: -1, createdAt: -1 };
        break;
      default:
        sortObj = { createdAt: -1 };
    }

    const skip = (page - 1) * pageSize;
    const [items, totalCount] = await Promise.all([
      Product.find(filter).sort(sortObj).skip(skip).limit(pageSize).lean(),
      Product.countDocuments(filter),
    ]);

    // Ensure id alias exists on all returned items
    const formattedItems = items.map((prod) => ({
      ...prod,
      id: prod._id.toString(),
      name: prod.title,
      stock: prod.stockQuantity,
      image: prod.imageUrl || (prod.images && prod.images[0]) || '',
    }));

    return NextResponse.json({
      items: formattedItems,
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

    await connectDB();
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

    // Resolve category name if categoryId was provided
    let resolvedCategoryName = categoryName || 'General';
    let resolvedCategoryId = null;
    if (categoryId) {
      if (categoryId.match(/^[0-9a-fA-F]{24}$/)) {
        resolvedCategoryId = categoryId;
        const cat = await Category.findById(categoryId);
        if (cat) resolvedCategoryName = cat.name;
      } else {
        const cat = await Category.findOne({ name: categoryId });
        if (cat) {
          resolvedCategoryId = cat._id;
          resolvedCategoryName = cat.name;
        }
      }
    }

    const imageList = Array.isArray(images) && images.length > 0 ? images : imageUrl ? [imageUrl] : [];
    const mainImage = imageUrl || (imageList.length > 0 ? imageList[0] : '');

    const product = await Product.create({
      title: prodTitle,
      description: description || '',
      price: parseFloat(price),
      compareAtPrice: compareAtPrice ? parseFloat(compareAtPrice) : null,
      costPrice: costPrice ? parseFloat(costPrice) : null,
      sku: sku || '',
      barcode: barcode || '',
      stockQuantity: parseInt(stockQuantity !== undefined ? stockQuantity : stock || 0, 10),
      category: resolvedCategoryId,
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
    });

    const doc = product.toJSON();
    return NextResponse.json(
      {
        ...doc,
        id: product._id.toString(),
        name: product.title,
        stock: product.stockQuantity,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create product error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to create product' },
      { status: 500 }
    );
  }
}
