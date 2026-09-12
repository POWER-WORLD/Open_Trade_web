import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { prisma, withPrismaRetry } from '../../config/db';
import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';
import { BuyerMessageModel, ConversationModel, CustomerInquiryModel, NotificationModel } from '../messages/messages.model';
import { emitMessagesNew, emitMessagesRead } from '../messages/messages.socket';
import { buildParticipantsKey, getSellerIdentityAliases } from '../messages/messages.service';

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
          OR: [
            { sellerId: { in: sellerIdentifiers } },
            { shopId: { in: sellerIdentifiers } },
          ],
        },
        include: {
          items: true,
          buyer: {
            select: {
              fullName: true,
              email: true,
              phone: true,
            },
          },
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

    let filteredOrders = orders.map((o: any) => {
      const addr = (o.address && typeof o.address === 'object' ? o.address : {}) as Record<string, unknown>;
      const buyerName = o.buyer?.fullName || addr.full_name || addr.fullName || 'Anonymous buyer';
      const buyerEmail = o.buyer?.email || '';
      const buyerPhone = o.buyer?.phone || addr.phone || '';

      return {
        ...o,
        buyerName,
        buyerEmail,
        buyerPhone,
        totalAmount: Number(o.totalAmount),
        items: o.items.map((i: any) => ({
          ...i,
          price: Number(i.price),
          totalPrice: Number(i.totalPrice),
        })),
      };
    });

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
        buyer: {
          select: {
            fullName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    const addr = (order.address && typeof order.address === 'object' ? order.address : {}) as Record<string, unknown>;
    const buyerName = order.buyer?.fullName || addr.full_name || addr.fullName || 'Anonymous buyer';
    const buyerEmail = order.buyer?.email || '';
    const buyerPhone = order.buyer?.phone || addr.phone || '';

    const orderData = {
      ...order,
      buyerName,
      buyerEmail,
      buyerPhone,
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
    const { status, deliveryStatus, paymentStatus, assignedDeliveryAgentId } = req.body;

    const order = await prisma.order.findUnique({
      where: { orderId },
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    const normalizedStatus = String(status || '').trim().toLowerCase();
    const updateData: Record<string, any> = {
      updatedAt: new Date(),
    };

    if (assignedDeliveryAgentId !== undefined) {
      updateData.assignedDeliveryAgentId = assignedDeliveryAgentId ? String(assignedDeliveryAgentId).trim() : null;
    }

    if (normalizedStatus) {
      updateData.status = normalizedStatus;

      // Smart synchronization of delivery status based on order status progression:
      if (normalizedStatus === 'shipped') {
        updateData.deliveryStatus = deliveryStatus || (order.deliveryStatus === 'pending' ? 'in_transit' : order.deliveryStatus);
      } else if (normalizedStatus === 'out_for_delivery') {
        updateData.deliveryStatus = deliveryStatus || 'near_destination';
      } else if (normalizedStatus === 'delivered') {
        updateData.deliveryStatus = 'delivered';
        // When delivered, if payment is COD and still pending, mark as paid!
        if (order.paymentMethod === 'cod' && order.paymentStatus !== 'paid') {
          updateData.paymentStatus = 'paid';
        }
      } else if (normalizedStatus === 'cancelled') {
        updateData.deliveryStatus = 'failed';
        if (order.paymentStatus === 'paid') {
          updateData.paymentStatus = 'refunded';
        }
      } else if (normalizedStatus === 'returned' || normalizedStatus === 'refunded') {
        updateData.paymentStatus = 'refunded';
      }
    }

    if (deliveryStatus && !updateData.deliveryStatus) {
      const normDelivery = String(deliveryStatus).trim().toLowerCase();
      updateData.deliveryStatus = normDelivery;
      if (normDelivery === 'delivered' && !updateData.status) {
        updateData.status = 'delivered';
        if (order.paymentMethod === 'cod' && order.paymentStatus !== 'paid') {
          updateData.paymentStatus = 'paid';
        }
      } else if ((normDelivery === 'in_transit' || normDelivery === 'shipped') && !updateData.status && order.status === 'pending') {
        updateData.status = 'shipped';
      }
    }
    if (paymentStatus && !updateData.paymentStatus) {
      updateData.paymentStatus = String(paymentStatus).trim().toLowerCase();
    }

    const updated = await prisma.order.update({
      where: { orderId },
      data: updateData,
      include: {
        items: true,
        buyer: {
          select: { fullName: true, email: true, phone: true },
        },
      },
    });

    const addr = (updated.address && typeof updated.address === 'object' ? updated.address : {}) as Record<string, unknown>;

    sendSuccess(res, 200, 'Order status updated.', {
      order: {
        ...updated,
        buyerName: updated.buyer?.fullName || addr.full_name || addr.fullName || 'Anonymous buyer',
        buyerEmail: updated.buyer?.email || '',
        buyerPhone: updated.buyer?.phone || addr.phone || '',
        totalAmount: Number(updated.totalAmount),
        items: updated.items.map((i) => ({
          ...i,
          price: Number(i.price),
          totalPrice: Number(i.totalPrice),
        })),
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
    const { status, completionStatus, paymentStatus, assignedOperatorId } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { bookingId },
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found.');
    }

    const updateData: Record<string, any> = {
      updatedAt: new Date(),
    };

    if (status) {
      updateData.status = String(status).trim().toLowerCase();
    }
    if (completionStatus) {
      updateData.completionStatus = String(completionStatus).trim().toLowerCase();
    }
    if (paymentStatus) {
      updateData.paymentStatus = String(paymentStatus).trim().toLowerCase();
    }
    if (assignedOperatorId !== undefined) {
      updateData.assignedOperatorId = assignedOperatorId ? String(assignedOperatorId).trim() : null;
      if (!updateData.status && booking.status === 'pending') {
        updateData.status = 'executor_assigned';
      }
    }

    const updated = await prisma.booking.update({
      where: { bookingId },
      data: updateData,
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

export async function postInternalMessageSyncController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { event, message, conversation, conversationId, readerId } = req.body;
    if (!event) {
      throw new AppError(400, 'event is required.');
    }

    if (event === 'message:created' && message) {
      const senderId = String(message.senderId || '').trim().toUpperCase();
      const receiverId = String(message.receiverId || '').trim().toUpperCase();
      const participants = [senderId, receiverId].filter(Boolean).sort();
      const participantsKey = participants.join('::');

      // The sender is the seller replying to buyer (or vice versa)
      const sellerAliases = await getSellerIdentityAliases(senderId);

      let convDoc = await ConversationModel.findOne({
        $or: [
          { participantsKey },
          {
            participants: receiverId,
            $or: [
              { participants: { $in: sellerAliases } },
              {
                participantsKey: {
                  $in: sellerAliases.map((alias) => buildParticipantsKey(receiverId, alias)),
                },
              },
            ],
          },
        ],
      });

      if (!convDoc) {
        convDoc = await ConversationModel.create({
          participants,
          participantsKey,
          participantProfiles: new Map(),
          participantSettings: new Map(),
          lastMessage: message.messageText || (message.context?.title ? `[Inquiry: ${message.context.title}]` : ''),
          lastMessageType: message.messageType || 'text',
          lastMessageSenderId: senderId,
          lastMessageAt: message.createdAt ? new Date(message.createdAt) : new Date(),
        });
      } else {
        convDoc.lastMessage = message.messageText || convDoc.lastMessage;
        convDoc.lastMessageType = message.messageType || convDoc.lastMessageType;
        convDoc.lastMessageSenderId = senderId;
        convDoc.lastMessageAt = message.createdAt ? new Date(message.createdAt) : new Date();
        await convDoc.save();
      }

      const clientMessageId = message.clientMessageId
        ? String(message.clientMessageId).trim()
        : (message.id ? `sync_${message.id}` : null);
      let existing = null;
      if (message.id) {
        existing = await BuyerMessageModel.findById(message.id);
      }
      if (!existing && clientMessageId && convDoc) {
        existing = await BuyerMessageModel.findOne({
          conversationId: convDoc._id,
          senderId,
          clientMessageId,
        });
      }

      let savedMsg = existing;
      if (!savedMsg && convDoc) {
        savedMsg = await BuyerMessageModel.create({
          conversationId: convDoc._id,
          senderId,
          receiverId,
          clientMessageId: clientMessageId || null,
          messageText: message.messageText || '',
          messageType: message.messageType || 'text',
          media: message.media || null,
          context: message.context || null,
          isRead: Boolean(message.isRead),
          deliveryStatus: message.deliveryStatus || 'delivered',
          createdAt: message.createdAt ? new Date(message.createdAt) : new Date(),
          updatedAt: message.updatedAt ? new Date(message.updatedAt) : new Date(),
        });
      }

      const messageItem = {
        id: (savedMsg?._id?.toString()) || String(message.id),
        conversationId: (convDoc?._id?.toString()) || String(message.conversationId),
        senderId,
        receiverId,
        clientMessageId,
        messageText: message.messageText || '',
        messageType: message.messageType || 'text',
        media: message.media || null,
        context: message.context || null,
        isRead: Boolean(message.isRead),
        deliveryStatus: message.deliveryStatus || 'delivered',
        deliveredAt: new Date().toISOString(),
        seenAt: null,
        createdAt: savedMsg?.createdAt ? savedMsg.createdAt.toISOString() : (message.createdAt || new Date().toISOString()),
        updatedAt: savedMsg?.updatedAt ? savedMsg.updatedAt.toISOString() : (message.updatedAt || new Date().toISOString()),
      };

      const conversationSummary = {
        id: convDoc._id.toString(),
        participants: convDoc.participants,
        participantsKey: convDoc.participantsKey,
        counterpartId: senderId,
        counterpartProfile: {},
        preferences: { pinned: false, muted: false, archived: false, lastReadAt: null },
        lastMessage: convDoc.lastMessage,
        lastMessageType: convDoc.lastMessageType || 'text',
        lastMessageSenderId: convDoc.lastMessageSenderId || senderId,
        lastMessageAt: convDoc.lastMessageAt ? convDoc.lastMessageAt.toISOString() : new Date().toISOString(),
        unreadCount: 1,
      };

      emitMessagesNew({
        participantIds: Array.from(new Set([...participants, ...convDoc.participants])),
        conversation: conversationSummary,
        message: messageItem,
      });

      sendSuccess(res, 200, 'Message synced to buyer backend.', { ok: true });
      return;
    }

    if (event === 'message:read') {
      const convId = String(conversationId || '').trim();
      const reader = String(readerId || '').trim().toUpperCase();

      if (convId) {
        await BuyerMessageModel.updateMany(
          { receiverId: reader, isRead: false },
          { $set: { isRead: true, deliveryStatus: 'seen', seenAt: new Date(), updatedAt: new Date() } }
        );
      }

      emitMessagesRead({
        conversationId: convId,
        participantIds: [reader],
        readerId: reader,
        updatedCount: 1,
        updatedAt: new Date().toISOString(),
      });

      sendSuccess(res, 200, 'Read receipt synced to buyer backend.', { ok: true });
      return;
    }

    if (event === 'inquiry:replied' && req.body.inquiryId && req.body.reply) {
      const { inquiryId, reply, status } = req.body;
      const inq = await CustomerInquiryModel.findById(inquiryId);
      if (inq) {
        inq.replies.push({
          senderId: String(reply.senderId || '').trim().toUpperCase(),
          senderRole: reply.senderRole || 'seller',
          message: String(reply.message || ''),
          createdAt: reply.createdAt ? new Date(reply.createdAt) : new Date(),
        });
        if (reply.senderRole === 'seller') {
          inq.isReadByCustomer = false;
        }
        if (status) {
          inq.status = status;
        }
        inq.lastMessageAt = new Date();
        await inq.save();

        if (reply.senderRole === 'seller') {
          await NotificationModel.create({
            recipientId: inq.customerId,
            actorId: reply.senderId,
            type: 'inquiry_reply',
            title: 'New reply from seller',
            body: reply.message || 'Seller replied to your inquiry',
            entityType: 'inquiry',
            entityId: inq._id.toString(),
            metadata: { inquiryId: inq._id.toString() },
          });
        }
      }
      sendSuccess(res, 200, 'Inquiry reply synced to buyer backend.', { ok: true });
      return;
    }

    if (event === 'inquiry:status_updated' && req.body.inquiryId && req.body.status) {
      const { inquiryId, status } = req.body;
      const inq = await CustomerInquiryModel.findById(inquiryId);
      if (inq) {
        inq.status = status;
        inq.isReadByCustomer = false;
        inq.lastMessageAt = new Date();
        await inq.save();

        await NotificationModel.create({
          recipientId: inq.customerId,
          actorId: inq.sellerId,
          type: 'inquiry_status',
          title: 'Inquiry status updated',
          body: `Your inquiry "${inq.subject}" status is now ${status.replace('_', ' ')}.`,
          entityType: 'inquiry',
          entityId: inq._id.toString(),
          metadata: { inquiryId: inq._id.toString(), status },
        });
      }
      sendSuccess(res, 200, 'Inquiry status synced to buyer backend.', { ok: true });
      return;
    }

    sendSuccess(res, 200, 'Ignored sync event.', { event });
  } catch (error) {
    next(error);
  }
}

export async function getInternalReviewsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { shopId, sellerId, targetType, targetId, status, rating, hasResponse, search, page = 1, limit = 20 } = req.query;

    const db = mongoose.connection.db;
    if (!db) {
      sendSuccess(res, 200, 'Reviews fetched.', {
        items: [],
        pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
      });
      return;
    }

    const filter: any = {};
    if (shopId) filter.shopId = String(shopId).trim();
    if (sellerId && !filter.shopId) filter.sellerId = String(sellerId).trim();
    if (targetType) filter.targetType = String(targetType).trim().toLowerCase();
    if (targetId) filter.targetId = String(targetId).trim();
    if (status && status !== 'all') {
      filter.status = String(status).trim().toLowerCase();
    } else {
      filter.status = { $ne: 'deleted' };
    }
    if (rating && Number(rating) >= 1 && Number(rating) <= 5) {
      filter.rating = Number(rating);
    }
    if (String(hasResponse).toLowerCase() === 'true') {
      filter['response.text'] = { $exists: true, $ne: '' };
    } else if (String(hasResponse).toLowerCase() === 'false') {
      filter.$or = [{ 'response.text': { $exists: false } }, { 'response.text': '' }];
    }
    if (search) {
      const term = String(search).trim();
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { review_id: { $regex: escaped, $options: 'i' } },
        { targetId: { $regex: escaped, $options: 'i' } },
        { targetName: { $regex: escaped, $options: 'i' } },
        { reviewerName: { $regex: escaped, $options: 'i' } },
        { title: { $regex: escaped, $options: 'i' } },
        { comment: { $regex: escaped, $options: 'i' } },
        { 'response.text': { $regex: escaped, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(String(page), 10) || 1;
    const limitNum = Math.min(100, parseInt(String(limit), 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const reviewsCol = db.collection('reviews');
    const [total, reviews] = await Promise.all([
      reviewsCol.countDocuments(filter),
      reviewsCol.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).toArray(),
    ]);

    sendSuccess(res, 200, 'Reviews fetched.', {
      items: reviews,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getInternalReviewStatsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { shopId, sellerId, targetType, targetId } = req.query;
    const db = mongoose.connection.db;
    if (!db) {
      sendSuccess(res, 200, 'Review stats fetched.', {
        totalReviews: 0,
        averageRating: 0,
        respondedCount: 0,
        pendingResponses: 0,
        responseRatePercent: 0,
        ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        statusCounts: { published: 0, hidden: 0, flagged: 0 },
      });
      return;
    }

    const filter: any = { status: { $ne: 'deleted' } };
    if (shopId) filter.shopId = String(shopId).trim();
    if (sellerId && !filter.shopId) filter.sellerId = String(sellerId).trim();
    if (targetType) filter.targetType = String(targetType).trim().toLowerCase();
    if (targetId) filter.targetId = String(targetId).trim();

    const reviewsCol = db.collection('reviews');
    const reviews = await reviewsCol.find(filter).toArray();

    const ratingBreakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const statusCounts: Record<string, number> = { published: 0, hidden: 0, flagged: 0 };
    let totalRatingSum = 0;
    let respondedCount = 0;

    for (const r of reviews) {
      const rounded = Math.round(Number(r.rating) || 0);
      if (ratingBreakdown[rounded] !== undefined) ratingBreakdown[rounded]++;
      totalRatingSum += Number(r.rating) || 0;
      if (r.response && r.response.text && String(r.response.text).trim().length > 0) {
        respondedCount++;
      }
      const st = String(r.status || 'published').toLowerCase();
      if (statusCounts[st] !== undefined) statusCounts[st]++;
    }

    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0 ? Number((totalRatingSum / totalReviews).toFixed(2)) : 0;
    const pendingResponses = totalReviews - respondedCount;
    const responseRatePercent = totalReviews > 0 ? Number(((respondedCount / totalReviews) * 100).toFixed(2)) : 0;

    sendSuccess(res, 200, 'Review stats fetched.', {
      totalReviews,
      averageRating,
      respondedCount,
      pendingResponses,
      responseRatePercent,
      ratingBreakdown,
      statusCounts,
    });
  } catch (error) {
    next(error);
  }
}

export async function getInternalReviewByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const reviewId = String(req.params.reviewId);
    const db = mongoose.connection.db;
    if (!db) {
      throw new AppError(404, 'Review not found.');
    }

    const reviewsCol = db.collection('reviews');
    const review = await reviewsCol.findOne({
      $or: [
        { review_id: reviewId },
        ...(mongoose.isValidObjectId(reviewId) ? [{ _id: new mongoose.Types.ObjectId(reviewId) }] : []),
      ],
      status: { $ne: 'deleted' },
    });

    if (!review) {
      throw new AppError(404, 'Review not found.');
    }

    sendSuccess(res, 200, 'Review fetched.', review);
  } catch (error) {
    next(error);
  }
}

export async function postInternalReviewResponseController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const reviewId = String(req.params.reviewId);
    const { text, respondedBy, clearResponse } = req.body;

    if (!clearResponse && (!text || !String(text).trim())) {
      throw new AppError(400, 'Response text is required.');
    }

    const db = mongoose.connection.db;
    if (!db) {
      throw new AppError(500, 'Database not connected.');
    }

    const reviewsCol = db.collection('reviews');
    const responseObj = clearResponse
      ? {
          text: '',
          respondedBy: '',
          respondedAt: null,
        }
      : {
          text: String(text).trim(),
          respondedBy: String(respondedBy || 'Seller').trim(),
          respondedAt: new Date(),
        };

    const updated = await reviewsCol.findOneAndUpdate(
      {
        $or: [
          { review_id: reviewId },
          ...(mongoose.isValidObjectId(reviewId) ? [{ _id: new mongoose.Types.ObjectId(reviewId) }] : []),
        ],
      },
      {
        $set: {
          response: responseObj,
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' },
    );

    if (!updated) {
      throw new AppError(404, 'Review not found.');
    }

    sendSuccess(res, 200, 'Review response posted successfully.', updated);
  } catch (error) {
    next(error);
  }
}

export async function patchInternalReviewStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const reviewId = String(req.params.reviewId);
    const { status } = req.body;

    if (!status || !['published', 'hidden', 'flagged', 'deleted'].includes(status)) {
      throw new AppError(400, 'Invalid status value.');
    }

    const db = mongoose.connection.db;
    if (!db) {
      throw new AppError(500, 'Database not connected.');
    }

    const reviewsCol = db.collection('reviews');
    const updated = await reviewsCol.findOneAndUpdate(
      {
        $or: [
          { review_id: reviewId },
          ...(mongoose.isValidObjectId(reviewId) ? [{ _id: new mongoose.Types.ObjectId(reviewId) }] : []),
        ],
      },
      {
        $set: {
          status: String(status).toLowerCase(),
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' },
    );

    if (!updated) {
      throw new AppError(404, 'Review not found.');
    }

    sendSuccess(res, 200, 'Review status updated successfully.', updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteInternalReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const reviewId = String(req.params.reviewId);
    const db = mongoose.connection.db;
    if (!db) {
      throw new AppError(500, 'Database not connected.');
    }

    const reviewsCol = db.collection('reviews');
    const result = await reviewsCol.findOneAndDelete({
      $or: [
        { review_id: reviewId },
        ...(mongoose.isValidObjectId(reviewId) ? [{ _id: new mongoose.Types.ObjectId(reviewId) }] : []),
      ],
    });

    if (!result) {
      throw new AppError(404, 'Review not found.');
    }

    sendSuccess(res, 200, 'Review deleted successfully.', null);
  } catch (error) {
    next(error);
  }
}



