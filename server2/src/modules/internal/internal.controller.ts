import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { prisma, withPrismaRetry } from '../../config/db';
import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';
import {
  BuyerMessageModel,
  ConversationModel,
  CustomerInquiryModel,
  NotificationModel,
} from '../messages/messages.model';
import {
  emitBookingStatusUpdated,
  emitMessagesNew,
  emitMessagesRead,
  emitNotificationNew,
  emitOrderStatusUpdated,
} from '../messages/messages.socket';
import { createInternalNotificationBodySchema } from '../messages/messages.schema';
import {
  buildParticipantsKey,
  getSellerIdentityAliases,
  messagesService,
  toNotificationRecord,
} from '../messages/messages.service';
import { validateStatusTransition, getDefaultEventMessage, CanonicalOrderStatus } from '../orders/orderStateMachine';
import { generateEventId, getPublicOrderNumber } from '../orders/orderUtils';

const formatStatus = (value: unknown) => String(value || '').trim().toLowerCase();
const formatTextVal = (v: unknown) => String(v || '').trim().toLowerCase();

function mapOrderToDualDto(o: any) {
  const addr = (o.order_shipping_address && typeof o.order_shipping_address === 'object' ? o.order_shipping_address : {}) as Record<string, unknown>;
  const buyerName = o.buyer?.buyer_full_name || (addr.buyer_full_name as string) || (addr.full_name as string) || (addr.fullName as string) || 'Anonymous buyer';
  const buyerEmail = o.buyer?.buyer_email || (addr.buyer_email as string) || (addr.email as string) || '';
  const buyerPhone = o.buyer?.buyer_phone_number || (addr.buyer_phone_number as string) || (addr.phone as string) || '';
  const publicOrderNumber = getPublicOrderNumber(o.order_number, o.order_id, o.order_created_at);

  const mappedItems = (o.order_items || []).map((i: any) => ({
    order_item_id: i.order_item_id,
    order_id: i.order_id,
    product_id: i.product_id,
    order_item_name: i.order_item_name,
    order_item_quantity: i.order_item_quantity,
    order_item_price: Number(i.order_item_price),
    order_item_total_amount: Number(i.order_item_total_amount),
    order_item_thumbnail: i.order_item_thumbnail || '/assets/images/placeholder-product.svg',
    order_item_currency: i.order_item_currency || 'INR',
  }));

  const mappedEvents = (o.order_events || []).map((e: any) => ({
    event_id: e.event_id,
    order_id: e.order_id,
    previous_status: e.previous_status,
    status: e.new_status,
    new_status: e.new_status,
    actor_type: e.actor_type,
    changed_by: e.changed_by,
    message: e.message,
    note: e.message,
    metadata: e.metadata ?? undefined,
    timestamp: e.created_at,
    created_at: e.created_at,
  }));

  let delivery_otp: string | null = null;
  for (let idx = mappedEvents.length - 1; idx >= 0; idx -= 1) {
    const evt = mappedEvents[idx];
    if (evt?.metadata && typeof evt.metadata === 'object' && (evt.metadata as any).delivery_otp) {
      delivery_otp = String((evt.metadata as any).delivery_otp);
      break;
    }
    const match = typeof evt?.message === 'string' ? evt.message.match(/Delivery OTP:\s*(\d{4,6})/i) : null;
    if (match?.[1]) {
      delivery_otp = match[1];
      break;
    }
  }

  return {
    order_id: o.order_id,
    order_number: publicOrderNumber,
    buyer_id: o.buyer_id,
    seller_id: o.seller_id,
    shop_id: o.shop_id,
    delivery_id: o.delivery_id,
    delivery_otp,
    order_total_amount: Number(o.order_total_amount),
    order_currency: mappedItems[0]?.order_item_currency || 'INR',
    order_status: o.order_status,
    status: o.order_status,
    order_payment_method: o.order_payment_method,
    paymentMethod: o.order_payment_method,
    order_payment_status: o.order_payment_status,
    paymentStatus: o.order_payment_status,
    order_shipping_status: o.order_shipping_status,
    shippingStatus: o.order_shipping_status,
    deliveryStatus: o.order_shipping_status,
    order_shipping_address: o.order_shipping_address,
    shippingAddress: o.order_shipping_address,
    address: o.order_shipping_address,
    order_created_at: o.order_created_at,
    createdAt: o.order_created_at,
    order_updated_at: o.order_updated_at,
    updatedAt: o.order_updated_at,
    buyer_full_name: buyerName,
    buyer_name: buyerName,
    buyerName,
    buyer_email: buyerEmail,
    buyerEmail,
    buyer_phone_number: buyerPhone,
    buyer_phone: buyerPhone,
    buyerPhone,
    items: mappedItems,
    order_items: mappedItems,
    events: mappedEvents,
    order_events: mappedEvents,
  };
}

export async function getInternalOrdersController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawSellerId = typeof req.query.seller_id === 'string'
      ? req.query.seller_id
      : '';
    const rawIdentifiers = typeof req.query.seller_identifiers === 'string'
      ? req.query.seller_identifiers
      : '';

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
      throw new AppError(400, 'seller_id or seller_identifiers is required.');
    }

    const { status, search, page = 1, limit = 10 } = req.query;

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

    const baseSellerWhere = {
      OR: [
        { seller_id: { in: sellerIdentifiers } },
        { shop_id: { in: sellerIdentifiers } },
      ],
    };

    // Push stats aggregation to PostgreSQL instead of loading all orders + items + events
    const [statusCountsRows, paymentCountsRows, shippingCountsRows, revenueAgg] = await withPrismaRetry(() =>
      Promise.all([
        prisma.order.groupBy({
          by: ['order_status'],
          where: baseSellerWhere,
          _count: { order_id: true },
        }),
        prisma.order.groupBy({
          by: ['order_payment_status'],
          where: baseSellerWhere,
          _count: { order_id: true },
        }),
        prisma.order.groupBy({
          by: ['order_shipping_status'],
          where: baseSellerWhere,
          _count: { order_id: true },
        }),
        prisma.order.aggregate({
          where: baseSellerWhere,
          _sum: { order_total_amount: true },
          _count: { order_id: true },
        }),
      ]),
    );

    let pendingCount = 0;
    let confirmedCount = 0;
    let processingCount = 0;
    let packedCount = 0;
    let shippedCount = 0;
    let deliveredCount = 0;
    let cancelledCount = 0;
    let returnCount = 0;
    let refundedCount = 0;

    for (const row of statusCountsRows) {
      const s = formatStatus(row.order_status);
      const count = row._count.order_id;
      if (s === 'pending') pendingCount += count;
      if (s === 'confirmed') confirmedCount += count;
      if (s === 'processing') processingCount += count;
      if (s === 'packed') packedCount += count;
      if (s === 'shipped' || s === 'pickup_requested' || s === 'in_transit' || s === 'out_for_delivery') shippedCount += count;
      if (s === 'delivered') deliveredCount += count;
      if (s === 'cancelled') cancelledCount += count;
      if (s === 'returned') returnCount += count;
      if (s === 'refunded') refundedCount += count;
    }

    let codPendingCount = 0;
    for (const row of paymentCountsRows) {
      const ps = formatStatus(row.order_payment_status);
      if (ps === 'cod_pending' || ps === 'pending') codPendingCount += row._count.order_id;
    }

    let delayedDeliveryCount = 0;
    for (const row of shippingCountsRows) {
      const ds = formatStatus(row.order_shipping_status);
      if (ds === 'delayed' || ds === 'failed') delayedDeliveryCount += row._count.order_id;
    }

    const stats = {
      total_orders: revenueAgg._count.order_id,
      total_revenue: Number(revenueAgg._sum.order_total_amount || 0),
      pending_count: pendingCount,
      confirmed_count: confirmedCount,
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

    const sqlAnd: any[] = [baseSellerWhere];
    if (status && status !== 'all') {
      sqlAnd.push({ order_status: { equals: formatStatus(status), mode: 'insensitive' } });
    }
    if (paymentStatus && paymentStatus !== 'all') {
      sqlAnd.push({ order_payment_status: { equals: formatTextVal(paymentStatus), mode: 'insensitive' } });
    }
    if (deliveryStatus && deliveryStatus !== 'all') {
      sqlAnd.push({ order_shipping_status: { equals: formatTextVal(deliveryStatus), mode: 'insensitive' } });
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
      if (rangeFrom && !Number.isNaN(rangeFrom.getTime())) {
        sqlAnd.push({ order_created_at: { gte: rangeFrom } });
      }
      if (rangeTo && !Number.isNaN(rangeTo.getTime())) {
        sqlAnd.push({ order_created_at: { lte: rangeTo } });
      }
    }
    if (minValue) {
      const minVal = Number(minValue);
      if (Number.isFinite(minVal)) sqlAnd.push({ order_total_amount: { gte: minVal } });
    }
    if (maxValue) {
      const maxVal = Number(maxValue);
      if (Number.isFinite(maxVal)) sqlAnd.push({ order_total_amount: { lte: maxVal } });
    }

    const sqlWhere = sqlAnd.length === 1 ? sqlAnd[0] : { AND: sqlAnd };
    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 10));
    const offset = (pageNum - 1) * limitNum;

    const hasJsOnlyFilters = Boolean(
      search ||
        (paymentType && paymentType !== 'all') ||
        (fulfillment && fulfillment !== 'all') ||
        (channel && channel !== 'all') ||
        (priority && priority !== 'all') ||
        (returnStatus && returnStatus !== 'all') ||
        deliveryPartner ||
        region,
    );

    if (!hasJsOnlyFilters) {
      const [totalMatching, pageOrders] = await withPrismaRetry(() =>
        Promise.all([
          prisma.order.count({ where: sqlWhere }),
          prisma.order.findMany({
            where: sqlWhere,
            include: {
              order_items: true,
              order_events: { orderBy: { created_at: 'asc' } },
              buyer: {
                select: {
                  buyer_full_name: true,
                  buyer_email: true,
                  buyer_phone_number: true,
                },
              },
            } as any,
            orderBy: { order_created_at: 'desc' },
            skip: offset,
            take: limitNum,
          }),
        ]),
      );

      sendSuccess(res, 200, 'Internal orders fetched.', {
        orders: pageOrders.map((o) => mapOrderToDualDto(o)),
        pagination: {
          total: totalMatching,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(totalMatching / limitNum) || 1,
        },
        stats,
      });
      return;
    }

    const orders = await withPrismaRetry(() =>
      prisma.order.findMany({
        where: sqlWhere,
        include: {
          order_items: true,
          order_events: {
            orderBy: { created_at: 'asc' },
          },
          buyer: {
            select: {
              buyer_full_name: true,
              buyer_email: true,
              buyer_phone_number: true,
            },
          },
        } as any,
        orderBy: {
          order_created_at: 'desc',
        },
      }),
    );

    let filteredOrders = orders.map((o) => mapOrderToDualDto(o));

    if (search) {
      const term = String(search).toLowerCase();
      filteredOrders = filteredOrders.filter(
        (o) =>
          (o.order_id && o.order_id.toLowerCase().includes(term)) ||
          (o.order_number && o.order_number.toLowerCase().includes(term)) ||
          (o.buyer_name && o.buyer_name.toLowerCase().includes(term)) ||
          (o.buyer_id && o.buyer_id.toLowerCase().includes(term)) ||
          (o.order_shipping_status && o.order_shipping_status.toLowerCase().includes(term)),
      );
    }

    if (paymentType && paymentType !== 'all') {
      filteredOrders = filteredOrders.filter((o) => {
        const type = formatTextVal(o.order_payment_method).includes('cod') ? 'cod' : 'prepaid';
        return type === formatTextVal(paymentType);
      });
    }

    if (fulfillment && fulfillment !== 'all') {
      filteredOrders = filteredOrders.filter((o: any) => {
        const type = o.shippingProvider || o.delivery_id ? 'platform' : 'merchant';
        return type === formatTextVal(fulfillment);
      });
    }

    if (channel && channel !== 'all') {
      filteredOrders = filteredOrders.filter((o) => {
        const method = formatTextVal(o.order_payment_method);
        const chan = method.includes('wholesale') ? 'wholesale' : method.includes('marketplace') ? 'marketplace' : 'direct';
        return chan === formatTextVal(channel);
      });
    }

    if (priority && priority !== 'all') {
      filteredOrders = filteredOrders.filter((o) => {
        const oStatus = formatTextVal(o.order_status);
        const oDeliveryStatus = formatTextVal(o.order_shipping_status);
        let prio = 'standard';
        if (['delayed', 'failed'].includes(oDeliveryStatus) || ['cancelled', 'returned', 'refunded'].includes(oStatus)) {
          prio = 'critical';
        } else if (['out_for_delivery', 'shipped', 'pickup_requested', 'in_transit'].includes(oStatus) || oDeliveryStatus === 'near_destination') {
          prio = 'express';
        }
        return prio === formatTextVal(priority);
      });
    }

    if (returnStatus && returnStatus !== 'all') {
      filteredOrders = filteredOrders.filter((o: any) => {
        const formatted_return_status = formatTextVal(o.return_status || o.returnStatus).replace(/\s+/g, '_');
        const retStatus = (!formatted_return_status || formatted_return_status === 'none' || formatted_return_status === 'na' || formatted_return_status === 'not_applicable') ? 'none' : formatted_return_status;
        return retStatus === formatTextVal(returnStatus);
      });
    }

    if (deliveryPartner) {
      const partner = String(deliveryPartner).toLowerCase();
      filteredOrders = filteredOrders.filter(
        (o: any) => (o.shippingProvider && String(o.shippingProvider).toLowerCase().includes(partner)) || (o.delivery_id && String(o.delivery_id).toLowerCase().includes(partner)),
      );
    }

    if (region) {
      const reg = String(region).toLowerCase();
      filteredOrders = filteredOrders.filter((o) => {
        if (!o.order_shipping_address || typeof o.order_shipping_address !== 'object') return false;
        const addr = o.order_shipping_address as Record<string, unknown>;
        const regionStr = String(addr.region ?? addr.state ?? addr.city ?? addr.country ?? addr.shop_city ?? addr.shop_state ?? '').toLowerCase();
        return regionStr.includes(reg);
      });
    }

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
    const rawId = String(req.params.order_id || '').trim();
    if (!rawId) {
      throw new AppError(400, 'Order ID is required.');
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ order_id: rawId }, { order_number: rawId }],
      } as any,
      include: {
        order_items: true,
        order_events: {
          orderBy: { created_at: 'asc' },
        },
        buyer: {
          select: {
            buyer_full_name: true,
            buyer_email: true,
            buyer_phone_number: true,
          },
        },
      } as any,
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    sendSuccess(res, 200, 'Internal order fetched.', {
      order: mapOrderToDualDto(order),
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
    const rawId = String(req.params.order_id || '').trim();
    if (!rawId) {
      throw new AppError(400, 'Order ID is required.');
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ order_id: rawId }, { order_number: rawId }],
      } as any,
    });

    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    const rawStatus = req.body.order_status || req.body.status;
    const rawShippingStatus = req.body.order_shipping_status || req.body.shipping_status || req.body.delivery_status || req.body.deliveryStatus;
    const rawPaymentStatus = req.body.order_payment_status || req.body.payment_status || req.body.paymentStatus;
    const rawDeliveryId = req.body.delivery_id;
    const actorType = (req.body.actor_type || 'seller') as any;
    const changedBy = req.body.changed_by || req.body.seller_id || 'seller';
    const message = req.body.message || req.body.notes || req.body.note;

    let target_order_status: CanonicalOrderStatus | undefined = undefined;

    if (rawStatus) {
      const validation = validateStatusTransition(order.order_status, rawStatus, actorType);
      if (!validation.valid) {
        throw new AppError(400, validation.errorMessage || `Invalid transition from "${order.order_status}" to "${rawStatus}".`);
      }
      target_order_status = validation.normalizedTarget;
    }

    const updateData: Record<string, any> = {
      order_updated_at: new Date(),
    };

    if (rawDeliveryId !== undefined) {
      updateData.delivery_id = rawDeliveryId ? String(rawDeliveryId).trim() : null;
    }

    if (target_order_status) {
      updateData.order_status = target_order_status;

      if (target_order_status === 'shipped') {
        updateData.order_shipping_status = rawShippingStatus || (order.order_shipping_status === 'pending' ? 'in_transit' : order.order_shipping_status);
      } else if (target_order_status === 'out_for_delivery') {
        updateData.order_shipping_status = rawShippingStatus || 'near_destination';
      } else if (target_order_status === 'delivered') {
        updateData.order_shipping_status = 'delivered';
        if (order.order_payment_method === 'cod' && order.order_payment_status !== 'paid') {
          updateData.order_payment_status = 'paid';
        }
      } else if (target_order_status === 'cancelled') {
        updateData.order_shipping_status = 'failed';
        if (order.order_payment_status === 'paid') {
          updateData.order_payment_status = 'refunded';
        }
      } else if (target_order_status === 'returned' || target_order_status === 'refunded') {
        updateData.order_payment_status = 'refunded';
      }
    }

    if (rawShippingStatus && !updateData.order_shipping_status) {
      const normDelivery = String(rawShippingStatus).trim().toLowerCase();
      updateData.order_shipping_status = normDelivery;
      if (normDelivery === 'delivered' && !updateData.order_status) {
        updateData.order_status = 'delivered';
        if (order.order_payment_method === 'cod' && order.order_payment_status !== 'paid') {
          updateData.order_payment_status = 'paid';
        }
      } else if ((normDelivery === 'in_transit' || normDelivery === 'shipped') && !updateData.order_status && order.order_status === 'pending') {
        updateData.order_status = 'shipped';
      }
    }

    if (rawPaymentStatus && !updateData.order_payment_status) {
      updateData.order_payment_status = String(rawPaymentStatus).trim().toLowerCase();
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedRecord = await tx.order.update({
        where: { order_id: order.order_id },
        data: updateData,
        include: {
          order_items: true,
          order_events: { orderBy: { created_at: 'asc' } },
          buyer: {
            select: { buyer_full_name: true, buyer_email: true, buyer_phone_number: true },
          },
        } as any,
      });

      const shouldLogEvent =
        (target_order_status && target_order_status !== order.order_status) ||
        (rawDeliveryId !== undefined && rawDeliveryId !== order.delivery_id) ||
        (rawShippingStatus && rawShippingStatus !== order.order_shipping_status);

      if (shouldLogEvent) {
        const eventId = generateEventId();
        const otpMatch = typeof message === 'string' ? message.match(/Delivery OTP:\s*(\d{4,6})/i) : null;
        const deliveryOtp = req.body.delivery_otp || req.body.otp_code || otpMatch?.[1] || undefined;
        const agentName = req.body.agent_name ? String(req.body.agent_name).trim() : undefined;
        const expiresAt = req.body.expires_at ? String(req.body.expires_at).trim() : undefined;
        const eventMetadata: Record<string, unknown> = {};
        if (deliveryOtp) eventMetadata.delivery_otp = String(deliveryOtp);
        if (agentName) eventMetadata.agent_name = agentName;
        if (expiresAt) eventMetadata.expires_at = expiresAt;

        await (tx as any).orderEvent.create({
          data: {
            event_id: eventId,
            order_id: order.order_id,
            previous_status: order.order_status,
            new_status: target_order_status || order.order_status,
            actor_type: actorType,
            changed_by: String(changedBy),
            message: message || getDefaultEventMessage(target_order_status || (order.order_status as any), actorType),
            ...(Object.keys(eventMetadata).length > 0 ? { metadata: eventMetadata } : {}),
          },
        });
      }

      return updatedRecord;
    });

    const finalStatus = (target_order_status || updateData.order_status || order.order_status || '').toLowerCase();
    if (finalStatus === 'delivered' || finalStatus === 'cancelled') {
      await messagesService.markEntityOtpNotificationsCompleted({
        buyerId: order.buyer_id,
        entityId: order.order_id,
        notificationType: 'delivery_otp',
        otpUsed: finalStatus === 'delivered',
      });
    }

    // Re-fetch with all events included in transaction
    const finalOrder = await prisma.order.findUnique({
      where: { order_id: order.order_id },
      include: {
        order_items: true,
        order_events: { orderBy: { created_at: 'asc' } },
        buyer: {
          select: { buyer_full_name: true, buyer_email: true, buyer_phone_number: true },
        },
      } as any,
    });

    const mappedOrder = mapOrderToDualDto(finalOrder || updated);

    // Dispatch real-time update to buyer socket room
    try {
      emitOrderStatusUpdated({
        buyer_id: order.buyer_id,
        order_id: order.order_id,
        order_number: mappedOrder.order_number,
        status: mappedOrder.order_status,
        shipping_status: mappedOrder.order_shipping_status,
        payment_status: mappedOrder.order_payment_status,
        delivery_id: mappedOrder.delivery_id ?? null,
        agent_name: req.body.agent_name ? String(req.body.agent_name).trim() : null,
        delivery_otp: mappedOrder.delivery_otp ?? null,
        message: message ? String(message) : null,
      });
    } catch {
      // Non-blocking real-time event
    }

    sendSuccess(res, 200, 'Order status updated.', {
      order: mappedOrder,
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
    const rawIdentifiers = typeof req.query.seller_identifiers === 'string'
      ? req.query.seller_identifiers
      : (typeof req.query.seller_id === 'string' ? req.query.seller_id : '');
    if (!rawIdentifiers) {
      throw new AppError(400, 'seller_identifiers or seller_id is required.');
    }
    const sellerIdentifiers = rawIdentifiers.split(',').map((id) => id.trim()).filter(Boolean);

    const { status, search, page = 1, limit = 10 } = req.query;
    const baseWhere = { provider_id: { in: sellerIdentifiers } };

    const statusRows = await prisma.booking.groupBy({
      by: ['status'],
      where: baseWhere,
      _count: { booking_id: true },
    });

    let totalBookings = 0;
    let pendingCount = 0;
    let confirmedCount = 0;
    let executorAssignedCount = 0;
    let activeCount = 0;
    let pausedCount = 0;
    let completedCount = 0;
    let cancelledCount = 0;
    let failedCount = 0;

    for (const row of statusRows) {
      const s = formatStatus(row.status);
      const count = row._count.booking_id;
      totalBookings += count;
      if (s === 'pending') pendingCount += count;
      if (s === 'confirmed') confirmedCount += count;
      if (s === 'executor_assigned') executorAssignedCount += count;
      if (s === 'in_progress') activeCount += count;
      if (s === 'paused') pausedCount += count;
      if (s === 'completed') completedCount += count;
      if (s === 'cancelled') cancelledCount += count;
      if (s === 'failed') failedCount += count;
    }

    const stats = {
      total_bookings: totalBookings,
      pending_count: pendingCount,
      confirmed_count: confirmedCount,
      executor_assigned_count: executorAssignedCount,
      active_count: activeCount,
      paused_count: pausedCount,
      completed_count: completedCount,
      cancelled_count: cancelledCount,
      failed_count: failedCount,
    };

    const sqlAnd: any[] = [baseWhere];
    if (status && status !== 'all') {
      sqlAnd.push({ status: { equals: formatStatus(status), mode: 'insensitive' } });
    }
    if (search) {
      const term = String(search).trim();
      sqlAnd.push({
        OR: [
          { booking_id: { contains: term, mode: 'insensitive' } },
          { buyer_id: { contains: term, mode: 'insensitive' } },
          { service_id: { contains: term, mode: 'insensitive' } },
          { time_slot: { contains: term, mode: 'insensitive' } },
        ],
      });
    }

    const sqlWhere = sqlAnd.length === 1 ? sqlAnd[0] : { AND: sqlAnd };
    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 10));
    const offset = (pageNum - 1) * limitNum;

    const [totalMatching, bookings] = await Promise.all([
      prisma.booking.count({ where: sqlWhere }),
      prisma.booking.findMany({
        where: sqlWhere,
        include: {
          buyer: {
            select: {
              buyer_full_name: true,
              buyer_email: true,
              buyer_phone_number: true,
            },
          },
        } as any,
        orderBy: { booking_created_at: 'desc' },
        skip: offset,
        take: limitNum,
      }),
    ]);

    const buyerIds = Array.from(new Set(bookings.map((b: any) => b.buyer_id).filter(Boolean)));
    const buyerAddressMap = new Map<string, any>();
    if (buyerIds.length > 0) {
      const addresses = await prisma.buyerAddress.findMany({
        where: { buyer_id: { in: buyerIds } },
        orderBy: [{ address_is_default: 'desc' }, { address_updated_at: 'desc' }],
      }).catch(() => []);
      for (const addr of addresses) {
        if (!buyerAddressMap.has(addr.buyer_id)) {
          buyerAddressMap.set(addr.buyer_id, {
            address_line_1: addr.address_line_1,
            address_line_2: addr.address_line_2 || '',
            city: addr.address_city,
            state: addr.address_state,
            address_pin_code: addr.address_pin_code,
            country: addr.address_country,
            address: [addr.address_line_1, addr.address_line_2, addr.address_city, addr.address_state, addr.address_pin_code].filter(Boolean).join(', '),
          });
        }
      }
    }

    const paginatedBookings = bookings.map((b: any) => ({
      booking_id: b.booking_id,
      buyer_id: b.buyer_id,
      buyer_full_name: b.buyer?.buyer_full_name || 'Customer',
      buyer_email: b.buyer?.buyer_email || '',
      buyer_phone_number: b.buyer?.buyer_phone_number || '',
      service_address: buyerAddressMap.get(b.buyer_id) || null,
      provider_id: b.provider_id,
      service_id: b.service_id,
      service_name: b.service_name,
      booking_date: b.booking_date,
      time_slot: b.time_slot,
      price: Number(b.price),
      booking_price: Number(b.price),
      currency: 'INR',
      status: b.status,
      booking_status: b.status,
      payment_status: b.payment_status,
      completion_status: b.completion_status,
      notes: b.notes,
      booking_created_at: b.booking_created_at,
      booking_updated_at: b.booking_updated_at,
    }));

    sendSuccess(res, 200, 'Internal bookings fetched.', {
      bookings: paginatedBookings,
      pagination: {
        total: totalMatching,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalMatching / limitNum) || 1,
      },
      stats,
    });
  } catch (error) {
    next(error);
  }
}

function normalizeCanonicalBookingStatus(rawStatus: unknown): string {
  const clean = String(rawStatus || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (['assigned', 'executor_assigned', 'accepted'].includes(clean)) {
    return 'executor_assigned';
  }
  if (['on_the_way', 'en_route', 'reached_location', 'arrived', 'service_started', 'in_progress', 'ready_for_completion'].includes(clean)) {
    return 'in_progress';
  }
  if (clean === 'rejected') {
    return 'cancelled';
  }
  return clean;
}

export async function patchInternalBookingStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const booking_id = String(req.params.booking_id);
    const {
      status,
      completion_status,
      payment_status,
      executor_id,
      executor_name,
      message,
      service_otp,
    } = req.body;

    const booking = await prisma.booking.findUnique({
      where: { booking_id },
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found.');
    }

    const updateData: Record<string, any> = {
      booking_updated_at: new Date(),
    };

    const normalizedStatus = status ? normalizeCanonicalBookingStatus(status) : undefined;
    if (normalizedStatus) {
      updateData.status = normalizedStatus;
    }
    const targetCompletion = completion_status;
    if (targetCompletion) {
      updateData.completion_status = String(targetCompletion).trim().toLowerCase();
    }
    const targetPayment = payment_status;
    if (targetPayment) {
      updateData.payment_status = String(targetPayment).trim().toLowerCase();
    }

    const updated: any = await prisma.booking.update({
      where: { booking_id },
      data: updateData,
      include: {
        buyer: {
          select: {
            buyer_full_name: true,
            buyer_email: true,
            buyer_phone_number: true,
          },
        },
      } as any,
    });

    const finalBookingStatus = String(updated.status || '').toLowerCase();
    if (finalBookingStatus === 'completed' || finalBookingStatus === 'cancelled') {
      await messagesService.markEntityOtpNotificationsCompleted({
        buyerId: updated.buyer_id,
        entityId: updated.booking_id,
        notificationType: 'service_otp',
        otpUsed: finalBookingStatus === 'completed',
      });
    }

    try {
      emitBookingStatusUpdated({
        buyer_id: updated.buyer_id,
        booking_id: updated.booking_id,
        status: updated.status,
        completion_status: updated.completion_status,
        payment_status: updated.payment_status,
        executor_id: executor_id ? String(executor_id) : null,
        executor_name: executor_name ? String(executor_name) : null,
        workflow_step: status ? String(status).trim().toLowerCase() : null,
        service_otp: service_otp ? String(service_otp) : null,
        message: message ? String(message) : null,
      });
    } catch {
      // Non-blocking real-time event
    }

    sendSuccess(res, 200, 'Booking status updated.', {
      booking: {
        booking_id: updated.booking_id,
        buyer_id: updated.buyer_id,
        buyer_full_name: updated.buyer?.buyer_full_name || 'Customer',
        buyer_email: updated.buyer?.buyer_email || '',
        buyer_phone_number: updated.buyer?.buyer_phone_number || '',
        provider_id: updated.provider_id,
        service_id: updated.service_id,
        service_name: updated.service_name,
        booking_date: updated.booking_date,
        time_slot: updated.time_slot,
        price: Number(updated.price),
        booking_price: Number(updated.price),
        currency: 'INR',
        status: updated.status,
        booking_status: updated.status,
        payment_status: updated.payment_status,
        completion_status: updated.completion_status,
        notes: updated.notes,
        booking_created_at: updated.booking_created_at,
        booking_updated_at: updated.booking_updated_at,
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
    const booking_id = String(req.params.booking_id);

    const booking: any = await prisma.booking.findUnique({
      where: { booking_id },
      include: {
        buyer: {
          select: {
            buyer_full_name: true,
            buyer_email: true,
            buyer_phone_number: true,
          },
        },
      } as any,
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found.');
    }

    const addr = await prisma.buyerAddress.findFirst({
      where: { buyer_id: booking.buyer_id },
      orderBy: [{ address_is_default: 'desc' }, { address_updated_at: 'desc' }],
    }).catch(() => null);

    sendSuccess(res, 200, 'Internal booking fetched.', {
      booking: {
        booking_id: booking.booking_id,
        buyer_id: booking.buyer_id,
        buyer_full_name: booking.buyer?.buyer_full_name || 'Customer',
        buyer_email: booking.buyer?.buyer_email || '',
        buyer_phone_number: booking.buyer?.buyer_phone_number || '',
        service_address: addr
          ? {
              address_line_1: addr.address_line_1,
              address_line_2: addr.address_line_2 || '',
              city: addr.address_city,
              state: addr.address_state,
              address_pin_code: addr.address_pin_code,
              country: addr.address_country,
              address: [addr.address_line_1, addr.address_line_2, addr.address_city, addr.address_state, addr.address_pin_code].filter(Boolean).join(', '),
            }
          : null,
        provider_id: booking.provider_id,
        service_id: booking.service_id,
        service_name: booking.service_name,
        booking_date: booking.booking_date,
        time_slot: booking.time_slot,
        price: Number(booking.price),
        booking_price: Number(booking.price),
        currency: 'INR',
        status: booking.status,
        booking_status: booking.status,
        payment_status: booking.payment_status,
        completion_status: booking.completion_status,
        notes: booking.notes,
        booking_created_at: booking.booking_created_at,
        booking_updated_at: booking.booking_updated_at,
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
    const rawIdentifiers = typeof req.query.seller_identifiers === 'string' ? req.query.seller_identifiers : '';
    if (!rawIdentifiers) {
      throw new AppError(400, 'seller_identifiers is required.');
    }
    const sellerIdentifiers = rawIdentifiers.split(',').map((id) => id.trim()).filter(Boolean);

    // 1. Pending Clearance calculations
    const pendingOrdersResult = await prisma.order.aggregate({
      where: {
        seller_id: { in: sellerIdentifiers },
        NOT: {
          order_status: { in: ['delivered', 'cancelled', 'refunded'] },
        },
      },
      _sum: {
        order_total_amount: true,
      },
    });
    const pendingOrders = Number(pendingOrdersResult?._sum?.order_total_amount || 0);

    const pendingBookingsResult = await prisma.booking.aggregate({
      where: {
        provider_id: { in: sellerIdentifiers },
        NOT: {
          completion_status: 'completed',
          status: { in: ['cancelled', 'failed'] },
        },
      },
      _sum: {
        price: true,
      },
    });
    const pendingBookings = Number(pendingBookingsResult?._sum?.price || 0);

    // 2. Query delivered orders for sync
    const deliveredOrders = await prisma.order.findMany({
      where: {
        seller_id: { in: sellerIdentifiers },
        order_status: 'delivered',
      },
      orderBy: {
        order_created_at: 'desc',
      },
    });

    // 3. Query completed bookings for sync
    const completedBookings = await prisma.booking.findMany({
      where: {
        provider_id: { in: sellerIdentifiers },
        completion_status: 'completed',
      },
      orderBy: {
        booking_created_at: 'desc',
      },
    });

    sendSuccess(res, 200, 'Internal financials fetched.', {
      pendingOrders,
      pendingBookings,
      deliveredOrders: deliveredOrders.map((o) => ({
        order_id: o.order_id,
        total_amount: Number(o.order_total_amount),
        created_at: o.order_created_at,
        status: o.order_status,
      })),
      completedBookings: completedBookings.map((b) => ({
        booking_id: b.booking_id,
        price: Number(b.price),
        created_at: b.booking_created_at,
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
      orderBy: { buyer_created_at: 'desc' },
      take: 200,
    });
    sendSuccess(res, 200, 'Internal buyers fetched.', { buyers, count: buyers.length });
  } catch (error) {
    next(error);
  }
}

export async function getInternalBuyerByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = String(req.params.id || '');
    const buyer = await prisma.buyerUser.findFirst({
      where: {
        OR: [{ buyer_id: id }, { user_id: id }, { buyer_email: id }],
      },
      include: {
        addresses: true,
        orders: {
          take: 10,
          orderBy: { order_created_at: 'desc' },
        },
        bookings: {
          take: 10,
          orderBy: { booking_created_at: 'desc' },
        },
      },
    });

    if (!buyer) {
      throw new AppError(404, 'Buyer not found');
    }

    sendSuccess(res, 200, 'Internal buyer details fetched.', { buyer });
  } catch (error) {
    next(error);
  }
}

export async function patchInternalBuyerController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = String(req.params.id || '');
    const body = req.body || {};

    const existing = await prisma.buyerUser.findFirst({
      where: {
        OR: [{ buyer_id: id }, { user_id: id }],
      },
    });

    if (!existing) {
      throw new AppError(404, 'Buyer not found');
    }

    const updateData: any = {};
    if (body.buyer_full_name !== undefined) updateData.buyer_full_name = body.buyer_full_name;
    if (body.buyer_email !== undefined) updateData.buyer_email = body.buyer_email;
    if (body.buyer_phone_number !== undefined) updateData.buyer_phone_number = body.buyer_phone_number;
    if (body.buyer_email_verified !== undefined) updateData.buyer_email_verified = Boolean(body.buyer_email_verified);
    if (body.buyer_phone_verified !== undefined) updateData.buyer_phone_verified = Boolean(body.buyer_phone_verified);
    if (body.buyer_account_status !== undefined) updateData.buyer_account_status = body.buyer_account_status;

    const updated = await prisma.buyerUser.update({
      where: { buyer_id: existing.buyer_id },
      data: updateData,
      include: {
        addresses: true,
      },
    });

    sendSuccess(res, 200, 'Buyer updated successfully.', { buyer: updated });
  } catch (error) {
    next(error);
  }
}

export async function deleteInternalBuyerController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = String(req.params.id || '');
    const existing = await prisma.buyerUser.findFirst({
      where: {
        OR: [{ buyer_id: id }, { user_id: id }],
      },
    });

    if (!existing) {
      throw new AppError(404, 'Buyer not found');
    }

    await prisma.buyerUser.delete({
      where: { buyer_id: existing.buyer_id },
    });

    sendSuccess(res, 200, `Buyer ${id} deleted successfully.`, { buyer_id: existing.buyer_id });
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
        _sum: { order_total_amount: true },
        where: { order_payment_status: 'paid' },
      }),
    ]);
    sendSuccess(res, 200, 'Internal stats fetched.', {
      totalBuyers,
      totalOrders,
      totalBookings,
      totalRevenue: Number(ordersRevenue?._sum?.order_total_amount || 0),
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
      update: { title, content, updated_at: new Date() },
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
    const { event, message, message_conversation_id, reader_id } = req.body;
    if (!event) {
      throw new AppError(400, 'event is required.');
    }

    if (event === 'message:created' && message) {
      const senderId = String(message.message_sender_id || message.sender_id || message.senderId || '').trim().toUpperCase();
      const receiverId = String(message.message_receiver_id || message.receiver_id || message.receiverId || '').trim().toUpperCase();
      const participants = [senderId, receiverId].filter(Boolean).sort();
      const participantsKey = participants.join('::');

      const sellerAliases = await getSellerIdentityAliases(senderId);

      let buyerAliases = [receiverId];
      try {
        const user = await prisma.buyerUser.findFirst({
          where: {
            OR: [{ buyer_id: receiverId }, { user_id: receiverId }],
          },
          select: { buyer_id: true, user_id: true },
        });
        if (user) {
          buyerAliases = Array.from(new Set([receiverId, user.buyer_id, user.user_id].filter(Boolean).map((s) => s.toUpperCase())));
        }
      } catch {
        // ignore prisma lookup failure
      }

      let convDoc = await ConversationModel.findOne({
        $or: [
          { participants_key: participantsKey },
          {
            participants: receiverId,
            $or: [
              { participants: { $in: sellerAliases } },
              {
                participants_key: {
                  $in: sellerAliases.map((alias) => buildParticipantsKey(receiverId, alias)),
                },
              },
            ],
          },
        ],
      });

      const messageContent = message.message_content || message.content || '';
      const messageType = message.message_type || message.messageType || 'text';
      const createdAtDate = message.message_created_at ? new Date(message.message_created_at) : new Date();

      if (!convDoc) {
        convDoc = await ConversationModel.create({
          participants,
          participants_key: participantsKey,
          participant_profiles: new Map(),
          participant_settings: new Map(),
          message_content: messageContent,
          message_type: messageType,
          message_sender_id: senderId,
          message_created_at: createdAtDate,
        });
      } else {
        convDoc.message_content = messageContent || convDoc.message_content;
        convDoc.message_type = messageType || convDoc.message_type;
        convDoc.message_sender_id = senderId;
        convDoc.message_created_at = createdAtDate;
        await convDoc.save();
      }

      const clientMessageId = message.client_message_id || message.clientMessageId
        ? String(message.client_message_id || message.clientMessageId).trim()
        : null;

      let existing = null;
      if (clientMessageId && convDoc) {
        existing = await BuyerMessageModel.findOne({
          message_conversation_id: convDoc._id,
          message_sender_id: senderId,
          client_message_id: clientMessageId,
        });
      }

      let savedMsg = existing;
      if (!savedMsg && convDoc) {
        savedMsg = await BuyerMessageModel.create({
          message_conversation_id: convDoc._id,
          message_sender_id: senderId,
          message_receiver_id: receiverId,
          client_message_id: clientMessageId || null,
          message_content: messageContent,
          message_type: messageType,
          message_media: message.message_media || message.media || null,
          context: message.context || null,
          message_is_read: Boolean(message.message_is_read !== undefined ? message.message_is_read : message.isRead),
          delivery_status: message.delivery_status || message.deliveryStatus || 'delivered',
          createdAt: createdAtDate,
          updatedAt: message.message_updated_at ? new Date(message.message_updated_at) : new Date(),
        });
      }

      const resolvedMsgId = (savedMsg?._id?.toString()) || String(message.message_id || message.id || '');
      const resolvedConvId = (convDoc?._id?.toString()) || String(message_conversation_id || '');
      const isReadVal = Boolean(savedMsg?.message_is_read !== undefined ? savedMsg.message_is_read : (message.message_is_read !== undefined ? message.message_is_read : message.isRead));
      const createdIso = savedMsg?.createdAt ? savedMsg.createdAt.toISOString() : new Date().toISOString();
      const updatedIso = savedMsg?.updatedAt ? savedMsg.updatedAt.toISOString() : new Date().toISOString();

      const messageItem = {
        message_id: resolvedMsgId,
        id: resolvedMsgId,
        message_conversation_id: resolvedConvId,
        conversation_id: resolvedConvId,
        message_sender_id: senderId,
        sender_id: senderId,
        senderId: senderId,
        message_receiver_id: receiverId,
        receiver_id: receiverId,
        receiverId: receiverId,
        client_message_id: clientMessageId,
        clientMessageId: clientMessageId,
        message_content: messageContent,
        message_type: messageType,
        messageType: messageType,
        message_media: message.message_media || message.media || null,
        media: message.message_media || message.media || null,
        context: message.context || null,
        message_is_read: isReadVal,
        is_read: isReadVal,
        isRead: isReadVal,
        delivery_status: message.delivery_status || message.deliveryStatus || 'delivered',
        deliveryStatus: message.delivery_status || message.deliveryStatus || 'delivered',
        delivered_at: new Date().toISOString(),
        deliveredAt: new Date().toISOString(),
        seen_at: null,
        seenAt: null,
        message_created_at: createdIso,
        created_at: createdIso,
        createdAt: createdIso,
        message_updated_at: updatedIso,
        updated_at: updatedIso,
        updatedAt: updatedIso,
      };

      const conversationSummary = {
        message_conversation_id: convDoc._id.toString(),
        conversation_id: convDoc._id.toString(),
        id: convDoc._id.toString(),
        participants: convDoc.participants,
        participants_key: convDoc.participants_key,
        participantsKey: convDoc.participants_key,
        counterpart_id: senderId,
        counterpartId: senderId,
        counterpart_profile: {},
        counterpartProfile: {},
        preferences: { pinned: false, muted: false, archived: false, last_read_at: null },
        message_content: convDoc.message_content,
        lastMessage: convDoc.message_content,
        message_type: convDoc.message_type || 'text',
        lastMessageType: convDoc.message_type || 'text',
        message_sender_id: convDoc.message_sender_id || senderId,
        lastMessageSenderId: convDoc.message_sender_id || senderId,
        message_created_at: convDoc.message_created_at ? convDoc.message_created_at.toISOString() : new Date().toISOString(),
        lastMessageAt: convDoc.message_created_at ? convDoc.message_created_at.toISOString() : new Date().toISOString(),
        unread_count: 1,
        unreadCount: 1,
      };

      emitMessagesNew({
        participantIds: Array.from(new Set([...participants, ...convDoc.participants, ...buyerAliases])),
        conversation: conversationSummary,
        message: messageItem,
      });

      sendSuccess(res, 200, 'Message synced to buyer backend.', { ok: true });
      return;
    }

    if (event === 'message:read') {
      const convId = String(message_conversation_id || '').trim();
      const reader = String(reader_id || '').trim().toUpperCase();

      if (convId) {
        await BuyerMessageModel.updateMany(
          { message_receiver_id: reader, message_is_read: false },
          { $set: { message_is_read: true, delivery_status: 'seen', seen_at: new Date(), updatedAt: new Date() } },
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

    if (event === 'inquiry:replied' && req.body.inquiry_id && req.body.reply) {
      const inquiryId = req.body.inquiry_id;
      const { reply, status } = req.body;
      const inq = await CustomerInquiryModel.findById(inquiryId);
      if (inq) {
        const senderId = String(reply.message_sender_id || '').trim().toUpperCase();
        const role = reply.sender_role || 'seller';
        const msgText = String(reply.message_content || '');
        const replyDate = reply.message_created_at ? new Date(reply.message_created_at) : new Date();

        inq.replies.push({
          message_sender_id: senderId,
          sender_role: role as 'customer' | 'seller',
          message_content: msgText,
          message_created_at: replyDate,
        });

        if (role === 'seller') {
          inq.is_read_by_buyer = false;
        }
        if (status) {
          inq.status = status;
        }
        inq.message_created_at = new Date();
        await inq.save();

        if (role === 'seller') {
          const createdNotif = await NotificationModel.create({
            notification_recipient_id: inq.buyer_id,
            actor_id: senderId,
            notification_type: 'inquiry_reply',
            notification_title: 'New reply from seller',
            notification_content: msgText || 'Seller replied to your inquiry',
            entity_type: 'inquiry',
            entity_id: inq._id.toString(),
            notification_metadata: { inquiry_id: inq._id.toString() },
          });
          try {
            emitNotificationNew(toNotificationRecord(createdNotif));
          } catch {
            // Non-blocking
          }
        }
      }
      sendSuccess(res, 200, 'Inquiry reply synced to buyer backend.', { ok: true });
      return;
    }

    if (event === 'inquiry:status_updated' && req.body.inquiry_id && req.body.status) {
      const inquiryId = req.body.inquiry_id;
      const { status } = req.body;
      const inq = await CustomerInquiryModel.findById(inquiryId);
      if (inq) {
        inq.status = status;
        inq.is_read_by_buyer = false;
        inq.message_created_at = new Date();
        await inq.save();

        const createdNotif = await NotificationModel.create({
          notification_recipient_id: inq.buyer_id,
          actor_id: inq.seller_id,
          notification_type: 'inquiry_status',
          notification_title: 'Inquiry status updated',
          notification_content: `Your inquiry "${inq.subject}" status is now ${status.replace('_', ' ')}.`,
          entity_type: 'inquiry',
          entity_id: inq._id.toString(),
          notification_metadata: { inquiry_id: inq._id.toString(), status },
        });
        try {
          emitNotificationNew(toNotificationRecord(createdNotif));
        } catch {
          // Non-blocking
        }
      }
      sendSuccess(res, 200, 'Inquiry status synced to buyer backend.', { ok: true });
      return;
    }

    sendSuccess(res, 200, 'Ignored sync event.', { event });
  } catch (error) {
    next(error);
  }
}

export async function postInternalNotificationController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = createInternalNotificationBodySchema.parse(req.body);
    const result = await messagesService.createInternalNotification(payload);
    sendSuccess(res, 201, 'Buyer notification created successfully.', result);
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
    const {
      shop_id,
      seller_id,
      target_type,
      target_id,
      status,
      rating,
      has_response,
      search,
      page = 1,
      limit = 20,
    } = req.query;

    const db = mongoose.connection.db;
    if (!db) {
      sendSuccess(res, 200, 'Reviews fetched.', {
        items: [],
        pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
      });
      return;
    }

    const filter: any = { is_deleted: { $ne: true } };
    const resolvedShopId = String(shop_id || '').trim();
    const resolvedSellerId = String(seller_id || '').trim();
    const resolvedTargetType = String(target_type || '').trim().toLowerCase();
    const resolvedTargetId = String(target_id || '').trim();

    if (resolvedShopId) filter.shop_id = resolvedShopId;
    if (resolvedSellerId && !filter.shop_id) filter.seller_id = resolvedSellerId;
    if (resolvedTargetType) filter.review_entity_type = resolvedTargetType;
    if (resolvedTargetId) filter.review_entity_id = resolvedTargetId;

    if (status && status !== 'all') {
      filter.review_status = String(status).trim().toLowerCase();
    } else {
      filter.review_status = { $ne: 'deleted' };
    }

    if (rating && Number(rating) >= 1 && Number(rating) <= 5) {
      filter.review_rating = Number(rating);
    }

    if (String(has_response).toLowerCase() === 'true') {
      filter['response.text'] = { $exists: true, $ne: '' };
    } else if (String(has_response).toLowerCase() === 'false') {
      filter.$or = [{ 'response.text': { $exists: false } }, { 'response.text': '' }];
    }

    if (search) {
      const term = String(search).trim();
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { review_id: { $regex: escaped, $options: 'i' } },
        { review_entity_id: { $regex: escaped, $options: 'i' } },
        { review_title: { $regex: escaped, $options: 'i' } },
        { review_description: { $regex: escaped, $options: 'i' } },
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
    const { shop_id, seller_id, target_type, target_id } = req.query;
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

    const filter: any = { review_status: { $ne: 'deleted' }, is_deleted: { $ne: true } };
    const resolvedShopId = String(shop_id || '').trim();
    const resolvedSellerId = String(seller_id || '').trim();
    const resolvedTargetType = String(target_type || '').trim().toLowerCase();
    const resolvedTargetId = String(target_id || '').trim();

    if (resolvedShopId) filter.shop_id = resolvedShopId;
    if (resolvedSellerId && !filter.shop_id) filter.seller_id = resolvedSellerId;
    if (resolvedTargetType) filter.review_entity_type = resolvedTargetType;
    if (resolvedTargetId) filter.review_entity_id = resolvedTargetId;

    const reviewsCol = db.collection('reviews');
    const reviews = await reviewsCol.find(filter).toArray();

    const ratingBreakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const statusCounts: Record<string, number> = { published: 0, hidden: 0, flagged: 0 };
    let totalRatingSum = 0;
    let respondedCount = 0;

    for (const r of reviews) {
      const ratingVal = Number(r.review_rating) || 0;
      const rounded = Math.round(ratingVal);
      if (ratingBreakdown[rounded] !== undefined) ratingBreakdown[rounded]++;
      totalRatingSum += ratingVal;
      if (r.response && r.response.text && String(r.response.text).trim().length > 0) {
        respondedCount++;
      }
      const st = String(r.review_status || 'published').toLowerCase();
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
    const review_id = String(req.params.review_id);
    const db = mongoose.connection.db;
    if (!db) {
      throw new AppError(404, 'Review not found.');
    }

    const reviewsCol = db.collection('reviews');
    const review = await reviewsCol.findOne({
      $or: [
        { review_id },
        ...(mongoose.isValidObjectId(review_id) ? [{ _id: new mongoose.Types.ObjectId(review_id) }] : []),
      ],
      review_status: { $ne: 'deleted' },
      is_deleted: { $ne: true },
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
    const review_id = String(req.params.review_id);
    const { response_text, responded_by, clear_response } = req.body;

    if (!clear_response && (!response_text || !String(response_text).trim())) {
      throw new AppError(400, 'response_text is required.');
    }

    const db = mongoose.connection.db;
    if (!db) {
      throw new AppError(500, 'Database not connected.');
    }

    const reviewsCol = db.collection('reviews');
    const responseObj = clear_response
      ? {
          text: '',
          responded_by: '',
          responded_at: null,
        }
      : {
          text: String(response_text).trim(),
          responded_by: String(responded_by || 'Seller').trim(),
          responded_at: new Date(),
        };

    const updated = await reviewsCol.findOneAndUpdate(
      {
        $or: [
          { review_id },
          ...(mongoose.isValidObjectId(review_id) ? [{ _id: new mongoose.Types.ObjectId(review_id) }] : []),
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
    const review_id = String(req.params.review_id);
    const { review_status } = req.body;

    if (!review_status || !['published', 'hidden', 'flagged', 'deleted'].includes(review_status)) {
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
          { review_id },
          ...(mongoose.isValidObjectId(review_id) ? [{ _id: new mongoose.Types.ObjectId(review_id) }] : []),
        ],
      },
      {
        $set: {
          review_status: String(review_status).toLowerCase(),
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
    const review_id = String(req.params.review_id);
    const db = mongoose.connection.db;
    if (!db) {
      throw new AppError(500, 'Database not connected.');
    }

    const reviewsCol = db.collection('reviews');
    const result = await reviewsCol.findOneAndDelete({
      $or: [
        { review_id },
        ...(mongoose.isValidObjectId(review_id) ? [{ _id: new mongoose.Types.ObjectId(review_id) }] : []),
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
