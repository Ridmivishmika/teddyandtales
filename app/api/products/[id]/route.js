import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Product from '@/models/Product';
import Category from '@/models/Category';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    await connectDB();
    const product = await Product.findById(id).lean();
    if (!product) {
      return NextResponse.json({ message: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({
      ...product,
      id: product._id.toString(),
      name: product.title,
      stock: product.stockQuantity,
      image: product.imageUrl || (product.images && product.images[0]) || '',
    });
  } catch (error) {
    return NextResponse.json({ message: error.message || 'Product not found' }, { status: 404 });
  }
}

export async function PUT(request, { params }) {
  try {
    const { id } = await params;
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

    const updateData = {};
    if (title || name) updateData.title = (title || name).trim();
    if (description !== undefined) updateData.description = description || '';
    if (price !== undefined) updateData.price = parseFloat(price);
    if (compareAtPrice !== undefined) updateData.compareAtPrice = compareAtPrice ? parseFloat(compareAtPrice) : null;
    if (costPrice !== undefined) updateData.costPrice = costPrice ? parseFloat(costPrice) : null;
    if (sku !== undefined) updateData.sku = sku;
    if (barcode !== undefined) updateData.barcode = barcode;
    if (stockQuantity !== undefined || stock !== undefined) {
      updateData.stockQuantity = parseInt(stockQuantity !== undefined ? stockQuantity : stock, 10);
    }
    if (imageUrl !== undefined) {
      updateData.imageUrl = imageUrl || '';
      if (images === undefined) {
        updateData.images = imageUrl ? [imageUrl] : [];
      }
    }
    if (images !== undefined) updateData.images = Array.isArray(images) ? images : [];
    if (isActive !== undefined) updateData.isActive = isActive;
    if (isFeatured !== undefined) updateData.isFeatured = isFeatured;
    if (badge !== undefined) updateData.badge = badge;
    if (tags !== undefined) updateData.tags = Array.isArray(tags) ? tags : [];
    if (variants !== undefined) updateData.variants = Array.isArray(variants) ? variants : [];
    if (shippingMethod !== undefined) updateData.shippingMethod = shippingMethod || '';
    if (shippingOptions !== undefined) updateData.shippingOptions = shippingOptions || '';
    if (shippingCost !== undefined) updateData.shippingCost = parseFloat(shippingCost) || 0;
    if (isFreeShipping !== undefined) updateData.isFreeShipping = Boolean(isFreeShipping);
    if (estimatedDeliveryTime !== undefined) updateData.estimatedDeliveryTime = estimatedDeliveryTime || '';
    if (handlingTime !== undefined) updateData.handlingTime = handlingTime || '1 Business Day';
    if (returnPolicy !== undefined) updateData.returnPolicy = returnPolicy || '';
    if (hasOffer !== undefined) updateData.hasOffer = Boolean(hasOffer);
    if (offerType !== undefined) updateData.offerType = offerType || null;
    if (offerName !== undefined) updateData.offerName = offerName || null;
    if (offerDiscountPercent !== undefined) updateData.offerDiscountPercent = parseFloat(offerDiscountPercent) || 0;
    if (offerMinQuantity !== undefined) updateData.offerMinQuantity = parseInt(offerMinQuantity, 10) || 1;

    if (categoryId) {
      if (categoryId.match(/^[0-9a-fA-F]{24}$/)) {
        updateData.category = categoryId;
        const cat = await Category.findById(categoryId);
        if (cat) updateData.categoryName = cat.name;
      } else {
        const cat = await Category.findOne({ name: categoryId });
        if (cat) {
          updateData.category = cat._id;
          updateData.categoryName = cat.name;
        } else {
          updateData.categoryName = categoryId;
        }
      }
    } else if (categoryName) {
      updateData.categoryName = categoryName;
    }

    const updated = await Product.findByIdAndUpdate(id, updateData, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ message: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({
      ...updated,
      id: updated._id.toString(),
      name: updated.title,
      stock: updated.stockQuantity,
      image: updated.imageUrl || (updated.images && updated.images[0]) || '',
    });
  } catch (error) {
    console.error('Update product error:', error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const authUser = getUserFromRequest(request);
    if (!authUser || authUser.role !== 'Admin') {
      return NextResponse.json({ message: 'Forbidden. Admin role required.' }, { status: 403 });
    }

    await connectDB();
    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Product deleted successfully' });
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
