import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';
import Product from '@/models/Product';
import User from '@/models/User';
import Category from '@/models/Category';
import { getUserFromRequest } from '@/lib/auth';
import { serializeOrder } from '@/lib/orderUtils';

export async function GET(request) {
  try {
    const authUser = getUserFromRequest(request);
    if (!authUser || authUser.role !== 'Admin') {
      return NextResponse.json({ message: 'Forbidden. Admin role required.' }, { status: 403 });
    }

    await connectDB();

    const [
      totalOrders,
      pendingOrders,
      totalProducts,
      totalUsers,
      totalCategories,
      recentOrders,
      lowStockProducts,
      ordersAgg,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ orderStatus: 'Pending' }),
      Product.countDocuments({ isActive: true }),
      User.countDocuments(),
      Category.countDocuments({ isActive: true }),
      Order.find().sort({ createdAt: -1 }).limit(8).lean(),
      Product.find({ stockQuantity: { $lte: 5 }, isActive: true }).limit(5).lean(),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
      ]),
    ]);

    const totalSales = ordersAgg.length > 0 ? ordersAgg[0].totalRevenue : 0;

    return NextResponse.json({
      totalSales: parseFloat(totalSales.toFixed(2)),
      totalOrders,
      pendingOrders,
      totalProducts,
      totalUsers,
      totalCategories,
      recentOrders: recentOrders.map(serializeOrder),
      lowStockProducts: lowStockProducts.map((p) => ({
        ...p,
        id: p._id.toString(),
      })),
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
