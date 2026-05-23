import express from 'express';
import { buyerPgPool } from '../config/postgres.js';
import { requireAuth } from '../modules/identity/index.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';

const router = express.Router();

const normalizeIdentifiers = (values = []) => {
  const identifiers = values
    .map((value) => (value == null ? '' : String(value).trim()))
    .filter(Boolean);

  return Array.from(new Set(identifiers));
};

const resolveSellerIdentifiers = async (auth = {}) => {
  const baseIdentifiers = normalizeIdentifiers([auth.seller_id, auth.user_id, auth.shop_id]);

  if (baseIdentifiers.length === 0) {
    return [];
  }

  // Some booking flows persist provider_id as shop_id while auth may only carry seller/user IDs.
  const shops = await SellerShop.find(
    {
      $or: [
        { sellerId: { $in: baseIdentifiers } },
        { shopId: { $in: baseIdentifiers } }
      ]
    },
    { sellerId: 1, shopId: 1 }
  )
    .lean()
    .exec();

  const expandedIdentifiers = [
    ...baseIdentifiers,
    ...shops.flatMap((shop) => [shop?.sellerId, shop?.shopId])
  ];

  return normalizeIdentifiers(expandedIdentifiers);
};

// GET /api/seller/bookings
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);

    if (sellerIdentifiers.length === 0) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized: seller identity missing' });
    }

    const { status, search, page = 1, limit = 10 } = req.query;

    // 1. Fetch exactly as before to prevent any SQL schema errors
    const result = await buyerPgPool.query(
      `SELECT * FROM public.bookings 
       WHERE provider_id::text = ANY($1::text[])
       ORDER BY created_at DESC`,
      [sellerIdentifiers]
    );

    let allBookings = result.rows;

    // 2. Perform stats calculation in JS (bulletproof)
    let pendingCount = 0;
    let completedCount = 0;
    let cancelledCount = 0;

    for (let booking of allBookings) {
      if (booking.status === 'pending') pendingCount++;
      if (booking.status === 'completed') completedCount++;
      if (booking.status === 'cancelled') cancelledCount++;
    }

    const stats = {
      total_bookings: allBookings.length,
      pending_count: pendingCount,
      completed_count: completedCount,
      cancelled_count: cancelledCount
    };

    // 3. Apply Filters in JS
    let filteredBookings = allBookings;

    if (status && status !== 'all') {
      filteredBookings = filteredBookings.filter(b => b.status === status);
    }

    if (search) {
      const term = search.toLowerCase();
      filteredBookings = filteredBookings.filter(b => 
        (b.booking_id && b.booking_id.toString().toLowerCase().includes(term)) ||
        (b.buyer_id && b.buyer_id.toString().toLowerCase().includes(term)) ||
        (b.service_id && b.service_id.toString().toLowerCase().includes(term))
      );
    }

    // 4. Pagination in JS
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const offset = (pageNum - 1) * limitNum;
    
    const paginatedBookings = filteredBookings.slice(offset, offset + limitNum);

    res.json({
      status: 'success',
      data: { 
        bookings: paginatedBookings,
        pagination: {
          total: filteredBookings.length,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(filteredBookings.length / limitNum) || 1
        },
        stats
      }
    });

  } catch (error) {
    next(error);
  }
});

// PATCH /api/seller/bookings/:id/status
router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);

    if (sellerIdentifiers.length === 0) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized: seller identity missing' });
    }

    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ status: 'error', message: 'Invalid status' });
    }

    // Verify booking belongs to this seller
    const checkResult = await buyerPgPool.query(
      `SELECT booking_id FROM public.bookings WHERE booking_id = $1 AND provider_id::text = ANY($2::text[])`,
      [id, sellerIdentifiers]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }

    const updateResult = await buyerPgPool.query(
      `UPDATE public.bookings SET status = $1, updated_at = NOW() WHERE booking_id = $2 RETURNING *`,
      [status, id]
    );

    res.json({
      status: 'success',
      message: 'Booking status updated',
      data: { booking: updateResult.rows[0] }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
