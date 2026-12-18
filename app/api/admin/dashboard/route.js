import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { serializeOrder } from '@/lib/orderUtils';

export async function GET(request) {
  try {
    const authUser = getUserFromRequest(request);
    if (!authUser || authUser.role !== 'Admin') {
      return NextResponse.json({ message: 'Forbidden. Admin role required.' }, { status: 403 });
    }

    const [
      totalOrders,
      pendingOrders,
      totalProducts,
      totalUsers,
      totalCategories,
      recentOrders,
      lowStockProducts,
      salesAgg,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { orderStatus: 'Pending' } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.user.count(),
      prisma.category.count({ where: { isActive: true } }),
      prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
      prisma.product.findMany({ where: { stockQuantity: { lte: 5 }, isActive: true }, take: 5 }),
      prisma.order.aggregate({
        where: { orderStatus: { not: 'Cancelled' } },
        _sum: { totalAmount: true },
      }),
    ]);

    const totalSales = salesAgg?._sum?.totalAmount || 0;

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
        name: p.title,
        stock: p.stockQuantity,
      })),
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
