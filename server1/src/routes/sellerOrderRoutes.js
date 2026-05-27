import express from 'express';
import { buyerPgPool } from '../config/postgres.js';
import { requireAuth } from '../modules/identity/index.js';

const router = express.Router();
const ORDER_STATUS_VALUES = ['pending', 'confirmed', 'processing', 'packed', 'pickup_requested', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded'];

const normalizeStatus = (value) => String(value || '').trim().toLowerCase();

// GET /api/seller/orders
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();
    const { status, search, page = 1, limit = 10 } = req.query;

    // 1. Fetch exactly as before to prevent any SQL errors
    const result = await buyerPgPool.query(
      `SELECT * FROM public.orders 
       WHERE seller_id = $1 
       ORDER BY created_at DESC`,
      [sellerId]
    );

    let allOrders = result.rows;

    // Fetch items for each order (as in original code)
    for (let order of allOrders) {
      const itemsResult = await buyerPgPool.query(
        `SELECT * FROM public.order_items WHERE order_id = $1`,
        [order.order_id]
      );
      order.items = itemsResult.rows;
    }

    // 2. Perform stats calculation in JS (bulletproof)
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

    for (let order of allOrders) {
      totalRevenue += parseFloat(order.total_amount || 0);
      const status = normalizeStatus(order.status);
      const paymentStatus = normalizeStatus(order.payment_status || order.paymentStatus);
      const deliveryStatus = normalizeStatus(order.delivery_status || order.deliveryStatus);

      if (status === 'pending') pendingCount++;
      if (status === 'processing') processingCount++;
      if (status === 'packed') packedCount++;
      if (status === 'shipped' || status === 'pickup_requested' || status === 'out_for_delivery') shippedCount++;
      if (status === 'delivered') deliveredCount++;
      if (status === 'cancelled') cancelledCount++;
      if (status === 'returned') returnCount++;
      if (status === 'refunded') refundedCount++;
      if (paymentStatus === 'cod_pending' || paymentStatus === 'pending') codPendingCount++;
      if (deliveryStatus === 'delayed' || deliveryStatus === 'failed') delayedDeliveryCount++;
    }

    const stats = {
      total_orders: allOrders.length,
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
      delayed_delivery_count: delayedDeliveryCount
    };

    // 3. Apply Filters in JS
    let filteredOrders = allOrders;

    if (status && status !== 'all') {
      filteredOrders = filteredOrders.filter(o => normalizeStatus(o.status) === normalizeStatus(status));
    }

    if (search) {
      const term = search.toLowerCase();
      filteredOrders = filteredOrders.filter(o => 
        (o.order_id && o.order_id.toString().toLowerCase().includes(term)) ||
        (o.buyer_id && o.buyer_id.toString().toLowerCase().includes(term)) ||
        (o.buyer_name && o.buyer_name.toString().toLowerCase().includes(term)) ||
        (o.tracking_number && o.tracking_number.toString().toLowerCase().includes(term)) ||
        (o.invoice_id && o.invoice_id.toString().toLowerCase().includes(term))
      );
    }

    // 4. Pagination in JS
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const offset = (pageNum - 1) * limitNum;
    
    const paginatedOrders = filteredOrders.slice(offset, offset + limitNum);

    res.json({
      status: 'success',
      data: { 
        orders: paginatedOrders,
        pagination: {
          total: filteredOrders.length,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(filteredOrders.length / limitNum) || 1
        },
        stats
      }
    });

  } catch (error) {
    next(error);
  }
});

// PATCH /api/seller/orders/:id/status
router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();
    const { id } = req.params;
    const { status } = req.body;

    if (!ORDER_STATUS_VALUES.includes(normalizeStatus(status))) {
      return res.status(400).json({ status: 'error', message: 'Invalid status' });
    }

    // Verify order belongs to this seller
    const checkResult = await buyerPgPool.query(
      `SELECT order_id FROM public.orders WHERE order_id = $1 AND seller_id = $2`,
      [id, sellerId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    const updateResult = await buyerPgPool.query(
      `UPDATE public.orders SET status = $1, updated_at = NOW() WHERE order_id = $2 RETURNING *`,
      [status, id]
    );

    res.json({
      status: 'success',
      message: 'Order status updated',
      data: { order: updateResult.rows[0] }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
