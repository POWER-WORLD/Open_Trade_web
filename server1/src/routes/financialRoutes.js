import express from 'express';
import { pgPool } from '../config/postgres.js';
import { urlsConfig } from '../config/urls.config.js';
import { authConfig } from '../config/auth.config.js';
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

// Sync completed orders & bookings into transaction ledger
async function syncTransactions(sellerId, sellerIdentifiers) {
  if (!sellerIdentifiers || sellerIdentifiers.length === 0) return;

  try {
    const buyerBackendUrl = (urlsConfig.backend?.buyer || '').replace(/\/+$/, '');
    if (!buyerBackendUrl) {
      console.warn('[Sync Transactions] Buyer backend service URL is not configured. Skipping transaction sync.');
      return;
    }

    const queryParams = new URLSearchParams({
      sellerIdentifiers: sellerIdentifiers.join(',')
    });
    const url = `${buyerBackendUrl}/api/internal/financials?${queryParams.toString()}`;

    const response = await fetch(url, {
      headers: {
        'x-internal-service-key': authConfig.internalServiceKeys.seller
      }
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[Sync Transactions] Failed to fetch financials from buyer backend: ${response.status} - ${errText}`);
      return;
    }

    const resData = await response.json();
    const { deliveredOrders, completedBookings } = resData.data;

    // 1. Sync orders (status = 'delivered')
    for (const order of deliveredOrders) {
      const txnCheck = await pgPool.query(
        `SELECT transaction_id FROM seller_transactions 
         WHERE type = 'order_earnings' AND reference_id = $1 LIMIT 1`,
        [order.order_id]
      );

      if (txnCheck.rows.length === 0) {
        const txnId = `TXN-ORD-${order.order_id.toString().slice(0, 8)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        await pgPool.query(
          `INSERT INTO seller_transactions (transaction_id, seller_id, amount, type, reference_id, status, description, created_at)
           VALUES ($1, $2, $3, 'order_earnings', $4, 'completed', $5, $6)`,
          [txnId, sellerId, parseFloat(order.total_amount), order.order_id, `Earnings from Order #${order.order_id}`, order.created_at]
        );
      }
    }

    // 2. Sync bookings (status = 'completed')
    for (const booking of completedBookings) {
      const txnCheck = await pgPool.query(
        `SELECT transaction_id FROM seller_transactions 
         WHERE type = 'booking_earnings' AND reference_id = $1 LIMIT 1`,
        [booking.booking_id]
      );

      if (txnCheck.rows.length === 0) {
        const txnId = `TXN-BKG-${booking.booking_id.toString().slice(0, 8)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        await pgPool.query(
          `INSERT INTO seller_transactions (transaction_id, seller_id, amount, type, reference_id, status, description, created_at)
           VALUES ($1, $2, $3, 'booking_earnings', $4, 'completed', $5, $6)`,
          [txnId, sellerId, parseFloat(booking.price), booking.booking_id, `Earnings from Booking #${booking.booking_id}`, booking.created_at]
        );
      }
    }
  } catch (error) {
    console.error('[Sync Transactions] Error running sync pipeline:', error.message);
  }
}

// GET /api/financial/earnings
router.get('/earnings', requireAuth, async (req, res, next) => {
  try {
    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();
    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);

    // Sync transactions in background
    await syncTransactions(sellerId, sellerIdentifiers);

    // Calculate metrics
    const creditsResult = await pgPool.query(
      `SELECT SUM(amount) as total_earnings FROM seller_transactions
       WHERE seller_id = $1 AND amount > 0 AND status = 'completed'`,
      [sellerId]
    );
    const totalEarnings = parseFloat(creditsResult.rows[0]?.total_earnings || 0);

    const debitsResult = await pgPool.query(
      `SELECT SUM(ABS(amount)) as total_debits FROM seller_transactions
       WHERE seller_id = $1 AND amount < 0 AND status != 'failed'`,
      [sellerId]
    );
    const totalDebits = parseFloat(debitsResult.rows[0]?.total_debits || 0);

    const withdrawnResult = await pgPool.query(
      `SELECT SUM(ABS(amount)) as total_withdrawn FROM seller_transactions
       WHERE seller_id = $1 AND amount < 0 AND type = 'payout' AND status = 'completed'`,
      [sellerId]
    );
    const withdrawnAmount = parseFloat(withdrawnResult.rows[0]?.total_withdrawn || 0);

    const availableBalance = Math.max(0, totalEarnings - totalDebits);

    // Query pending clearance from internal API
    let pendingClearance = 0;
    const buyerBackendUrl = (urlsConfig.backend?.buyer || '').replace(/\/+$/, '');
    if (buyerBackendUrl) {
      try {
        const queryParams = new URLSearchParams({
          sellerIdentifiers: sellerIdentifiers.join(',')
        });
        const url = `${buyerBackendUrl}/api/internal/financials?${queryParams.toString()}`;

        const response = await fetch(url, {
          headers: {
            'x-internal-service-key': authConfig.internalServiceKeys.seller
          }
        });

        if (response.ok) {
          const resData = await response.json();
          pendingClearance = parseFloat(resData.data.pendingOrders || 0) + parseFloat(resData.data.pendingBookings || 0);
        } else {
          console.warn(`[Financial API] Non-2xx response fetching pending clearance: ${response.status}`);
        }
      } catch (err) {
        console.error('[Financial API] Network error fetching pending clearance:', err.message);
      }
    } else {
      console.warn('[Financial API] Buyer backend service URL is not configured. Muting pending clearance query.');
    }

    // Get time-series earnings for chart (grouped by day for the last 30 days)
    const chartResult = await pgPool.query(
      `SELECT DATE_TRUNC('day', created_at) as date, SUM(amount) as amount
       FROM seller_transactions
       WHERE seller_id = $1 AND amount > 0 AND status = 'completed'
         AND created_at >= NOW() - INTERVAL '30 days'
       GROUP BY DATE_TRUNC('day', created_at)
       ORDER BY date ASC`,
      [sellerId]
    );

    const chartData = chartResult.rows.map(row => ({
      date: new Date(row.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      earnings: parseFloat(row.amount || 0)
    }));

    // Recent Transactions
    const recentTxnsResult = await pgPool.query(
      `SELECT * FROM seller_transactions
       WHERE seller_id = $1
       ORDER BY created_at DESC LIMIT 5`,
      [sellerId]
    );

    // Payout method config check
    const paymentMethodsResult = await pgPool.query(
      `SELECT * FROM seller_payment_methods WHERE seller_id = $1 LIMIT 1`,
      [sellerId]
    );
    const hasPayoutMethod = paymentMethodsResult.rows.length > 0 && (
      paymentMethodsResult.rows[0].bank1_account_number ||
      paymentMethodsResult.rows[0].upi_id ||
      paymentMethodsResult.rows[0].paypal_id
    ) ? true : false;

    res.json({
      status: 'success',
      data: {
        totalEarnings,
        availableBalance,
        pendingClearance,
        withdrawnAmount,
        chartData,
        recentTransactions: recentTxnsResult.rows,
        hasPayoutMethod
      }
    });

  } catch (error) {
    next(error);
  }
});

// GET /api/financial/transactions
router.get('/transactions', requireAuth, async (req, res, next) => {
  try {
    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();
    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);

    await syncTransactions(sellerId, sellerIdentifiers);

    const { type = 'all', status = 'all', search, page = 1, limit = 10 } = req.query;

    let query = `SELECT * FROM seller_transactions WHERE seller_id = $1`;
    const params = [sellerId];
    let paramIndex = 2;

    if (type !== 'all') {
      if (type === 'earning') {
        query += ` AND amount > 0`;
      } else if (type === 'payout') {
        query += ` AND amount < 0`;
      } else {
        query += ` AND type = $${paramIndex}`;
        params.push(type);
        paramIndex++;
      }
    }

    if (status !== 'all') {
      query += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (search) {
      query += ` AND (transaction_id ILIKE $${paramIndex} OR description ILIKE $${paramIndex} OR reference_id ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    // Get count for pagination
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as count');
    const countResult = await pgPool.query(countQuery, params);
    const total = parseInt(countResult.rows[0]?.count || 0);

    query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const offset = (pageNum - 1) * limitNum;
    params.push(limitNum, offset);

    const txnsResult = await pgPool.query(query, params);

    res.json({
      status: 'success',
      data: {
        transactions: txnsResult.rows,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// GET /api/financial/payouts
router.get('/payouts', requireAuth, async (req, res, next) => {
  try {
    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();

    // Get available balance
    const creditsResult = await pgPool.query(
      `SELECT SUM(amount) as total_earnings FROM seller_transactions
       WHERE seller_id = $1 AND amount > 0 AND status = 'completed'`,
      [sellerId]
    );
    const totalEarnings = parseFloat(creditsResult.rows[0]?.total_earnings || 0);

    const debitsResult = await pgPool.query(
      `SELECT SUM(ABS(amount)) as total_debits FROM seller_transactions
       WHERE seller_id = $1 AND amount < 0 AND status != 'failed'`,
      [sellerId]
    );
    const totalDebits = parseFloat(debitsResult.rows[0]?.total_debits || 0);
    const availableBalance = Math.max(0, totalEarnings - totalDebits);

    // Payout requests list
    const payoutsResult = await pgPool.query(
      `SELECT * FROM seller_payout_requests
       WHERE seller_id = $1
       ORDER BY created_at DESC`,
      [sellerId]
    );

    // Payment details settings check
    const paymentMethodsResult = await pgPool.query(
      `SELECT * FROM seller_payment_methods WHERE seller_id = $1 LIMIT 1`,
      [sellerId]
    );

    res.json({
      status: 'success',
      data: {
        availableBalance,
        payoutRequests: payoutsResult.rows,
        paymentDetails: paymentMethodsResult.rows[0] || {}
      }
    });

  } catch (error) {
    next(error);
  }
});

// POST /api/financial/payouts
router.post('/payouts', requireAuth, async (req, res, next) => {
  try {
    const sellerId = (req.auth.seller_id || req.auth.user_id).toString();
    const { amount, payoutMethod } = req.body;

    const withdrawAmount = parseFloat(amount);
    if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
      return res.status(400).json({ status: 'error', message: 'Invalid payout amount' });
    }

    if (withdrawAmount < 50) {
      return res.status(400).json({ status: 'error', message: 'Minimum payout amount is $50' });
    }

    if (!['bank_transfer', 'upi', 'paypal'].includes(payoutMethod)) {
      return res.status(400).json({ status: 'error', message: 'Invalid payout method' });
    }

    // Get available balance
    const creditsResult = await pgPool.query(
      `SELECT SUM(amount) as total_earnings FROM seller_transactions
       WHERE seller_id = $1 AND amount > 0 AND status = 'completed'`,
      [sellerId]
    );
    const totalEarnings = parseFloat(creditsResult.rows[0]?.total_earnings || 0);

    const debitsResult = await pgPool.query(
      `SELECT SUM(ABS(amount)) as total_debits FROM seller_transactions
       WHERE seller_id = $1 AND amount < 0 AND status != 'failed'`,
      [sellerId]
    );
    const totalDebits = parseFloat(debitsResult.rows[0]?.total_debits || 0);
    const availableBalance = Math.max(0, totalEarnings - totalDebits);

    if (withdrawAmount > availableBalance) {
      return res.status(400).json({ status: 'error', message: 'Insufficient balance' });
    }

    // Verify selected method is configured
    const paymentMethodsResult = await pgPool.query(
      `SELECT * FROM seller_payment_methods WHERE seller_id = $1 LIMIT 1`,
      [sellerId]
    );

    if (paymentMethodsResult.rows.length === 0) {
      return res.status(400).json({ status: 'error', message: 'Please set up payment details in settings first' });
    }

    const details = paymentMethodsResult.rows[0];
    let methodConfigured = false;
    let snapshot = {};

    if (payoutMethod === 'bank_transfer') {
      if (details.bank1_account_number && details.bank1_bank_name) {
        methodConfigured = true;
        snapshot = {
          bankName: details.bank1_bank_name,
          accountNumber: details.bank1_account_number,
          accountHolderName: details.bank1_account_holder_name
        };
      }
    } else if (payoutMethod === 'upi') {
      if (details.upi_id) {
        methodConfigured = true;
        snapshot = {
          upiId: details.upi_id,
          upiHolderName: details.upi_id_holder_name
        };
      }
    } else if (payoutMethod === 'paypal') {
      if (details.paypal_id) {
        methodConfigured = true;
        snapshot = {
          paypalId: details.paypal_id,
          paypalHolderName: details.paypal_account_holder_name
        };
      }
    }

    if (!methodConfigured) {
      return res.status(400).json({ status: 'error', message: `Details for selected method (${payoutMethod}) are not configured in settings.` });
    }

    const payoutId = `PAY-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
    const txnId = `TXN-PAY-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;

    // Insert payout request
    await pgPool.query(
      `INSERT INTO seller_payout_requests (payout_id, seller_id, amount, status, payout_method, payout_details)
       VALUES ($1, $2, $3, 'pending', $4, $5)`,
      [payoutId, sellerId, withdrawAmount, payoutMethod, JSON.stringify(snapshot)]
    );

    // Insert transaction (negative value since it's a debit from balance)
    await pgPool.query(
      `INSERT INTO seller_transactions (transaction_id, seller_id, amount, type, reference_id, status, description)
       VALUES ($1, $2, $3, 'payout', $4, 'pending', $5)`,
      [txnId, sellerId, -withdrawAmount, payoutId, `Payout request via ${payoutMethod === 'bank_transfer' ? 'Bank Transfer' : payoutMethod.toUpperCase()}`]
    );

    res.status(201).json({
      status: 'success',
      message: 'Payout request submitted successfully',
      data: {
        payout: {
          payout_id: payoutId,
          amount: withdrawAmount,
          status: 'pending',
          payout_method: payoutMethod,
          created_at: new Date()
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

export default router;
