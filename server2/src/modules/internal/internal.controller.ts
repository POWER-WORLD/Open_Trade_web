import type { NextFunction, Request, Response } from 'express';
import { prisma, withPrismaRetry } from '../../config/db';
import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';

const normalizeStatus = (value: any) => String(value || '').trim().toLowerCase();

export async function getInternalOrdersController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawSellerId = typeof req.query.sellerId === 'string' ? req.query.sellerId : '';
    const rawIdentifiers = typeof req.query.sellerIdentifiers === 'string' ? req.query.sellerIdentifiers : '';

    const identifierSet = new Set<string>();
    if (rawSellerId) {
      rawSellerId.split(',').forEach((id) => {
        const trimmed = id.trim();
        if (trimmed) identifierSet.add(trimmed);
      });
    }
    if (rawIdentifiers) {
      rawIdentifiers.split(',').forEach((id) => {
        const trimmed = id.trim();
        if (trimmed) identifierSet.add(trimmed);
      });
    }

    const sellerIdentifiers = Array.from(identifierSet);
    if (sellerIdentifiers.length === 0) {
      throw new AppError(400, 'sellerId or sellerIdentifiers is required.');
    }

    const { status, search, page = 1, limit = 10 } = req.query;

    const orders = await withPrismaRetry(() =>
      prisma.order.findMany({
        where: {
          sellerId: {
            in: sellerIdentifiers,
          },
        },
        include: {
          items: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
    );

    let totalRevenue = 0;
    let pendingCount = 0;
    let processingCount = 0;
    let packedCount = 0;
    let shippedCount = 0;
    let deliveredCount = 0;
    let cancelledCount = 0;
    let returnCount = 0;
    let refundedCount = 0;
    let codPendingCount = 0;
    let delayedDeliveryCount = 0;

    for (const order of orders) {
      totalRevenue += Number(order.totalAmount || 0);
      const s = normalizeStatus(order.status);
      const paymentStatus = normalizeStatus(order.paymentStatus);
      const deliveryStatus = normalizeStatus(order.deliveryStatus);

      if (s === 'pending') pendingCount++;
      if (s === 'processing') processingCount++;
      if (s === 'packed') packedCount++;
      if (s === 'shipped' || s === 'pickup_requested' || s === 'out_for_delivery') shippedCount++;
      if (s === 'delivered') deliveredCount++;
      if (s === 'cancelled') cancelledCount++;
      if (s === 'returned') returnCount++;
      if (s === 'refunded') refundedCount++;
      if (paymentStatus === 'cod_pending' || paymentStatus === 'pending') codPendingCount++;
      if (deliveryStatus === 'delayed' || deliveryStatus === 'failed') delayedDeliveryCount++;
    }

    const stats = {
      total_orders: orders.length,
      total_revenue: totalRevenue,
      pending_count: pendingCount,
      processing_count: processingCount,
      packed_count: packedCount,
      shipped_count: shippedCount,
      delivered_count: deliveredCount,
      cancelled_count: cancelledCount,
      return_count: returnCount,
      refunded_count: refundedCount,
      cod_pending_count: codPendingCount,
      delayed_delivery_count: delayedDeliveryCount,
    };

    let filteredOrders = orders.map((o) => ({
      ...o,
      totalAmount: Number(o.totalAmount),
      items: o.items.map((i) => ({
        ...i,
        price: Number(i.price),
        totalPrice: Number(i.totalPrice),
      })),
    }));

    if (status && status !== 'all') {
      filteredOrders = filteredOrders.filter(
        (o) => normalizeStatus(o.status) === normalizeStatus(status),
      );
    }

    if (search) {
      const term = String(search).toLowerCase();
      filteredOrders = filteredOrders.filter(
        (o) =>
          (o.orderId && o.orderId.toLowerCase().includes(term)) ||
          (o.buyerId && o.buyerId.toLowerCase().includes(term)) ||
          (o.deliveryStatus && o.deliveryStatus.toLowerCase().includes(term)),
      );
    }

    // Server-side support for advanced filters to resolve client double-filtering bug
    const normalizeTextVal = (v: any) => String(v || '').trim().toLowerCase();

    const {
      paymentStatus,
      paymentType,
      deliveryStatus,
      fulfillment,
      channel,
      priority,
      returnStatus,
      deliveryPartner,
      region,
      dateRange,
      dateFrom,
      dateTo,
      minValue,
      maxValue,
    } = req.query;

    if (paymentStatus && paymentStatus !== 'all') {
      filteredOrders = filteredOrders.filter(
        (o) => normalizeTextVal(o.paymentStatus) === normalizeTextVal(paymentStatus),
      );
    }

    if (paymentType && paymentType !== 'all') {
      filteredOrders = filteredOrders.filter((o) => {
        const type = normalizeTextVal(o.paymentMethod).includes('cod') ? 'cod' : 'prepaid';
        return type === normalizeTextVal(paymentType);
      });
    }

    if (deliveryStatus && deliveryStatus !== 'all') {
      filteredOrders = filteredOrders.filter(
        (o) => normalizeTextVal(o.deliveryStatus) === normalizeTextVal(deliveryStatus),
      );
    }

    if (fulfillment && fulfillment !== 'all') {
      filteredOrders = filteredOrders.filter((o: any) => {
        const type = o.shippingProvider ? 'platform' : 'merchant';
        return type === normalizeTextVal(fulfillment);
      });
    }

    if (channel && channel !== 'all') {
      filteredOrders = filteredOrders.filter((o: any) => {
        const method = normalizeTextVal(o.paymentMethod);
        const chan = method.includes('wholesale') ? 'wholesale' : method.includes('marketplace') ? 'marketplace' : 'direct';
        return chan === normalizeTextVal(channel);
      });
    }

    if (priority && priority !== 'all') {
      filteredOrders = filteredOrders.filter((o: any) => {
        const oStatus = normalizeTextVal(o.status);
        const oDeliveryStatus = normalizeTextVal(o.deliveryStatus);
        let prio = 'standard';
        if (['delayed', 'failed'].includes(oDeliveryStatus) || ['cancelled', 'returned', 'refunded'].includes(oStatus)) {
          prio = 'critical';
        } else if (['out_for_delivery', 'shipped', 'pickup_requested'].includes(oStatus) || oDeliveryStatus === 'near_destination') {
          prio = 'express';
        }
        return prio === normalizeTextVal(priority);
      });
    }

    if (returnStatus && returnStatus !== 'all') {
      filteredOrders = filteredOrders.filter((o: any) => {
        const normalizedRet = normalizeTextVal(o.returnStatus).replace(/\s+/g, '_');
        const retStatus = (!normalizedRet || normalizedRet === 'none' || normalizedRet === 'na' || normalizedRet === 'not_applicable') ? 'none' : normalizedRet;
        return retStatus === normalizeTextVal(returnStatus);
      });
    }

    if (deliveryPartner) {
      const partner = String(deliveryPartner).toLowerCase();
      filteredOrders = filteredOrders.filter(
        (o: any) => o.shippingProvider && String(o.shippingProvider).toLowerCase().includes(partner),
      );
    }

    if (region) {
      const reg = String(region).toLowerCase();
      filteredOrders = filteredOrders.filter((o) => {
        if (!o.address || typeof o.address !== 'object') return false;
        const addr = o.address as Record<string, unknown>;
        const regionStr = String(addr.region ?? addr.state ?? addr.city ?? addr.country ?? '').toLowerCase();
        return regionStr.includes(reg);
      });
    }

    if (dateRange && dateRange !== 'all') {
      const now = new Date();
      let rangeFrom: Date | null = null;
      let rangeTo: Date | null = null;

      if (dateRange === '7d') {
        rangeTo = now;
        rangeFrom = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (dateRange === '30d') {
        rangeTo = now;
        rangeFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (dateRange === '90d') {
        rangeTo = now;
        rangeFrom = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      } else if (dateRange === 'custom') {
        rangeFrom = dateFrom ? new Date(String(dateFrom)) : null;
        rangeTo = dateTo ? new Date(String(dateTo)) : null;
      }

      if (rangeFrom || rangeTo) {
        filteredOrders = filteredOrders.filter((o) => {
          const created = new Date(o.createdAt);
          if (Number.isNaN(created.getTime())) return false;
          return (!rangeFrom || created >= rangeFrom) && (!rangeTo || created <= rangeTo);
        });
      }
    }

    if (minValue) {
      const minVal = Number(minValue);
      if (Number.isFinite(minVal)) {
        filteredOrders = filteredOrders.filter((o) => Number(o.totalAmount) >= minVal);
      }
    }

    if (maxValue) {
      const maxVal = Number(maxValue);
      if (Number.isFinite(maxVal)) {
        filteredOrders = filteredOrders.filter((o) => Number(o.totalAmount) <= maxVal);
      }
    }

    const pageNum = parseInt(String(page), 10) || 1;
    const limitNum = parseInt(String(limit), 10) || 10;
    const offset = (pageNum - 1) * limitNum;

    const paginatedOrders = filteredOrders.slice(offset, offset + limitNum);

    sendSuccess(res, 200, 'Internal orders fetched.', {
      orders: paginatedOrders,
      pagination: {
        total: filteredOrders.length,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(filteredOrders.length / limitNum) || 1,
      },
      stats,
    });
  } catch (error) {
    next(error);
  }
}

export async function getInternalOrderByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const orderId = String(req.params.orderId);

    const order = await prisma.order.findUnique({
      where: { orderId },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    const orderData = {
      ...order,
      totalAmount: Number(order.totalAmount),
      items: order.items.map((i) => ({
        ...i,
        price: Number(i.price),
        totalPrice: Number(i.totalPrice),
      })),
    };

    sendSuccess(res, 200, 'Internal order fetched.', {
      order: orderData,
    });
  } catch (error) {
    next(error);
  }
}

export async function patchInternalOrderStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const orderId = String(req.params.orderId);
    const { status } = req.body;

    const order = await prisma.order.findUnique({
      where: { orderId },
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    const updated = await prisma.order.update({
      where: { orderId },
      data: { status, updatedAt: new Date() },
    });

    sendSuccess(res, 200, 'Order status updated.', {
      order: {
        ...updated,
        totalAmount: Number(updated.totalAmount),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getInternalBookingsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawIdentifiers = typeof req.query.sellerIdentifiers === 'string' ? req.query.sellerIdentifiers : '';
    if (!rawIdentifiers) {
      throw new AppError(400, 'sellerIdentifiers is required.');
    }
    const sellerIdentifiers = rawIdentifiers.split(',').map((id) => id.trim()).filter(Boolean);

    const { status, search, page = 1, limit = 10 } = req.query;

    const bookings = await prisma.booking.findMany({
      where: {
        providerId: {
          in: sellerIdentifiers,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    let pendingCount = 0;
    let confirmedCount = 0;
    let executorAssignedCount = 0;
    let activeCount = 0;
    let pausedCount = 0;
    let completedCount = 0;
    let cancelledCount = 0;
    let failedCount = 0;

    for (const booking of bookings) {
      const s = normalizeStatus(booking.status);
      if (s === 'pending') pendingCount++;
      if (s === 'confirmed') confirmedCount++;
      if (s === 'executor_assigned') executorAssignedCount++;
      if (s === 'in_progress') activeCount++;
      if (s === 'paused') pausedCount++;
      if (s === 'completed') completedCount++;
      if (s === 'cancelled') cancelledCount++;
      if (s === 'failed') failedCount++;
    }

    const stats = {
      total_bookings: bookings.length,
      pending_count: pendingCount,
      confirmed_count: confirmedCount,
      executor_assigned_count: executorAssignedCount,
      active_count: activeCount,
      paused_count: pausedCount,
      completed_count: completedCount,
      cancelled_count: cancelledCount,
      failed_count: failedCount,
    };

    let filteredBookings = bookings.map((b) => ({
      ...b,
      price: Number(b.price),
    }));

    if (status && status !== 'all') {
      filteredBookings = filteredBookings.filter(
        (b) => normalizeStatus(b.status) === normalizeStatus(status),
      );
    }

    if (search) {
      const term = String(search).toLowerCase();
      filteredBookings = filteredBookings.filter(
        (b) =>
          (b.bookingId && b.bookingId.toLowerCase().includes(term)) ||
          (b.buyerId && b.buyerId.toLowerCase().includes(term)) ||
          (b.serviceId && b.serviceId.toLowerCase().includes(term)) ||
          (b.timeSlot && b.timeSlot.toLowerCase().includes(term)),
      );
    }

    const pageNum = parseInt(String(page), 10) || 1;
    const limitNum = parseInt(String(limit), 10) || 10;
    const offset = (pageNum - 1) * limitNum;

    const paginatedBookings = filteredBookings.slice(offset, offset + limitNum);

    sendSuccess(res, 200, 'Internal bookings fetched.', {
      bookings: paginatedBookings,
      pagination: {
        total: filteredBookings.length,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(filteredBookings.length / limitNum) || 1,
      },
      stats,
    });
  } catch (error) {
    next(error);
  }
}

export async function patchInternalBookingStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const bookingId = String(req.params.bookingId);
    const { status } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { bookingId },
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found.');
    }

    const updated = await prisma.booking.update({
      where: { bookingId },
      data: { status, updatedAt: new Date() },
    });

    sendSuccess(res, 200, 'Booking status updated.', {
      booking: {
        ...updated,
        price: Number(updated.price),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getInternalBookingByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const bookingId = String(req.params.bookingId);

    const booking = await prisma.booking.findUnique({
      where: { bookingId },
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found.');
    }

    sendSuccess(res, 200, 'Internal booking fetched.', {
      booking: {
        ...booking,
        price: Number(booking.price),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getInternalFinancialsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawIdentifiers = typeof req.query.sellerIdentifiers === 'string' ? req.query.sellerIdentifiers : '';
    if (!rawIdentifiers) {
      throw new AppError(400, 'sellerIdentifiers is required.');
    }
    const sellerIdentifiers = rawIdentifiers.split(',').map((id) => id.trim()).filter(Boolean);

    // 1. Pending Clearance calculations
    const pendingOrdersResult = await prisma.order.aggregate({
      where: {
        sellerId: { in: sellerIdentifiers },
        NOT: {
          status: { in: ['delivered', 'cancelled', 'refunded'] },
        },
      },
      _sum: {
        totalAmount: true,
      },
    });
    const pendingOrders = Number(pendingOrdersResult._sum.totalAmount || 0);

    const pendingBookingsResult = await prisma.booking.aggregate({
      where: {
        providerId: { in: sellerIdentifiers },
        NOT: {
          completionStatus: 'completed',
          status: { in: ['cancelled', 'failed'] },
        },
      },
      _sum: {
        price: true,
      },
    });
    const pendingBookings = Number(pendingBookingsResult._sum.price || 0);

    // 2. Query delivered orders for sync
    const deliveredOrders = await prisma.order.findMany({
      where: {
        sellerId: { in: sellerIdentifiers },
        status: 'delivered',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // 3. Query completed bookings for sync
    const completedBookings = await prisma.booking.findMany({
      where: {
        providerId: { in: sellerIdentifiers },
        completionStatus: 'completed',
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    sendSuccess(res, 200, 'Internal financials fetched.', {
      pendingOrders,
      pendingBookings,
      deliveredOrders: deliveredOrders.map((o) => ({
        order_id: o.orderId,
        total_amount: Number(o.totalAmount),
        created_at: o.createdAt,
        status: o.status,
      })),
      completedBookings: completedBookings.map((b) => ({
        booking_id: b.bookingId,
        price: Number(b.price),
        created_at: b.createdAt,
        status: b.status,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function getInternalBuyersController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyers = await prisma.buyerUser.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    sendSuccess(res, 200, 'Internal buyers fetched.', { buyers, count: buyers.length });
  } catch (error) {
    next(error);
  }
}

export async function getInternalStatsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const [totalBuyers, totalOrders, totalBookings, ordersRevenue] = await Promise.all([
      prisma.buyerUser.count(),
      prisma.order.count(),
      prisma.booking.count(),
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { paymentStatus: 'paid' },
      }),
    ]);
    sendSuccess(res, 200, 'Internal stats fetched.', {
      totalBuyers,
      totalOrders,
      totalBookings,
      totalRevenue: Number(ordersRevenue._sum.totalAmount || 0),
    });
  } catch (error) {
    next(error);
  }
}

export async function getInternalCmsPagesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const pages = await prisma.cmsPage.findMany({
      orderBy: { key: 'asc' },
    });
    sendSuccess(res, 200, 'Internal CMS pages fetched.', { pages, count: pages.length });
  } catch (error) {
    next(error);
  }
}

export async function getInternalCmsPageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const key = req.params.key ? String(req.params.key) : '';
    if (!key) {
      throw new AppError(400, 'CMS page key is required.');
    }
    const page = await prisma.cmsPage.findUnique({
      where: { key },
    });
    if (!page) {
      throw new AppError(404, 'CMS page not found.');
    }
    sendSuccess(res, 200, 'Internal CMS page fetched.', { page });
  } catch (error) {
    next(error);
  }
}

export async function putInternalCmsPageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const key = req.params.key ? String(req.params.key) : '';
    if (!key) {
      throw new AppError(400, 'CMS page key is required.');
    }
    const { title, content } = req.body;
    if (!title || !content) {
      throw new AppError(400, 'title and content are required.');
    }
    const page = await prisma.cmsPage.upsert({
      where: { key },
      update: { title, content, updatedAt: new Date() },
      create: { key, title, content },
    });
    sendSuccess(res, 200, 'CMS page upserted successfully.', { page });
  } catch (error) {
    next(error);
  }
}


