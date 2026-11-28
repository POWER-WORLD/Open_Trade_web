import express from 'express';
import { pgPool } from '../config/postgres.js';
import { urlsConfig } from '../config/urls.config.js';
import { authConfig } from '../config/auth.config.js';
import { requireAuth } from '../modules/identity/index.js';
import { SellerShop } from '../modules/account/entities/SellerShopEntity.js';

const router = express.Router();

const TRANSACTION_COLUMNS =
  'transaction_id, seller_id, amount, type, reference_id, status, description, created_at';
const PAYOUT_REQUEST_COLUMNS =
  'payout_id, seller_id, amount, status, payout_method, payout_details, admin_notes, reference_number, created_at, updated_at';
const PAYMENT_METHOD_COLUMNS =
  'seller_id, bank1_account_holder_name, bank1_bank_name, bank1_account_number, bank1_ifsc_code, bank1_branch_name, bank1_account_type, bank2_account_holder_name, bank2_bank_name, bank2_account_number, bank2_ifsc_code, bank2_branch_name, bank2_account_type, upi_id_holder_name, upi_id, upi_qr_code_image, paypal_account_holder_name, paypal_id, created_at, updated_at';

const getInternalKey = () => {
  const rawKey =
    authConfig.internalServiceKeys?.seller ||
    process.env.SELLER_INTERNAL_API_KEY ||
    process.env.INTERNAL_SERVICE_KEY ||
    'openedtrade-internal-service-key-2026';
  return String(rawKey || '').replace(/^["']|["']$/g, '').trim();
};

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
        { seller_id: { $in: baseIdentifiers } },
        { shop_id: { $in: baseIdentifiers } },
      ],
    },
    { seller_id: 1, shop_id: 1 }
  )
    .lean()
    .exec();

  const expandedIdentifiers = [
    ...baseIdentifiers,
    ...shops.flatMap((shop) => [shop?.seller_id, shop?.shop_id]),
  ];

  return normalizeIdentifiers(expandedIdentifiers);
};

/**
 * Builds deterministic, deduplicated transaction candidate rows from Buyer financial sync payloads.
 */
export function buildBatchTransactionCandidates(sellerId, deliveredOrders = [], completedBookings = []) {
  const candidates = [];
  const seenKeys = new Set();

  for (const order of Array.isArray(deliveredOrders) ? deliveredOrders : []) {
    const referenceId = order?.order_id != null ? String(order.order_id).trim() : '';
    const amount = Number.parseFloat(order?.total_amount);
    if (!referenceId || !Number.isFinite(amount)) continue;

    const dedupeKey = `order_earnings::${referenceId}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    candidates.push({
      transaction_id: `TXN-ORD-${referenceId.slice(0, 8)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      seller_id: sellerId,
      amount,
      type: 'order_earnings',
      reference_id: referenceId,
      status: 'completed',
      description: `Earnings from Order #${referenceId}`,
      created_at: order.created_at ? new Date(order.created_at).toISOString() : new Date().toISOString(),
    });
  }

  for (const booking of Array.isArray(completedBookings) ? completedBookings : []) {
    const referenceId = booking?.booking_id != null ? String(booking.booking_id).trim() : '';
    const amount = Number.parseFloat(booking?.price);
    if (!referenceId || !Number.isFinite(amount)) continue;

    const dedupeKey = `booking_earnings::${referenceId}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    candidates.push({
      transaction_id: `TXN-BKG-${referenceId.slice(0, 8)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      seller_id: sellerId,
      amount,
      type: 'booking_earnings',
      reference_id: referenceId,
      status: 'completed',
      description: `Earnings from Booking #${referenceId}`,
      created_at: booking.created_at ? new Date(booking.created_at).toISOString() : new Date().toISOString(),
    });
  }

  return candidates;
}

/**
 * Fetches balance metrics for a seller in a single aggregated query.
 */
export async function getSellerBalanceMetrics(queryRunner, sellerId) {
  const { rows } = await queryRunner.query(
    `SELECT
       COALESCE(SUM(amount) FILTER (WHERE amount > 0 AND status = 'completed'), 0) AS total_earnings,
       COALESCE(SUM(ABS(amount)) FILTER (WHERE amount < 0 AND status != 'failed'), 0) AS total_debits,
       COALESCE(SUM(ABS(amount)) FILTER (WHERE amount < 0 AND type = 'payout' AND status = 'completed'), 0) AS withdrawn_amount
     FROM seller_transactions
     WHERE seller_id = $1`,
    [sellerId]
  );

  const row = rows[0] || {};
  const totalEarnings = Number.parseFloat(row.total_earnings || 0);
  const totalDebits = Number.parseFloat(row.total_debits || 0);
  const withdrawnAmount = Number.parseFloat(row.withdrawn_amount || 0);
  const availableBalance = Math.max(0, totalEarnings - totalDebits);

  return {
    totalEarnings,
    totalDebits,
    withdrawnAmount,
    availableBalance,
  };
}

// Sync completed orders & bookings into transaction ledger in a single batch and return pending clearance
async function syncTransactions(seller_id, sellerIdentifiers) {
  if (!sellerIdentifiers || sellerIdentifiers.length === 0) {
    return { pendingClearance: 0 };
  }

  try {
    const buyerBackendUrl = (urlsConfig.backend?.buyer || '').replace(/\/+$/, '');
    if (!buyerBackendUrl) {
      console.warn('[Sync Transactions] Buyer backend service URL is not configured. Skipping transaction sync.');
      return { pendingClearance: 0 };
    }

    const queryParams = new URLSearchParams({
      seller_identifiers: sellerIdentifiers.join(','),
    });
    const url = `${buyerBackendUrl}/api/internal/financials?${queryParams.toString()}`;

    const response = await fetch(url, {
      headers: {
        'x-internal-service-key': getInternalKey(),
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      console.warn(`[Financial API] Non-2xx response fetching financials: ${response.status}`);
      return { pendingClearance: 0 };
    }

    const resData = await response.json();
    const payload = resData?.data || {};
    const deliveredOrders = Array.isArray(payload.deliveredOrders) ? payload.deliveredOrders : [];
    const completedBookings = Array.isArray(payload.completedBookings) ? payload.completedBookings : [];
    const pendingClearance =
      Number.parseFloat(payload.pendingOrders || 0) + Number.parseFloat(payload.pendingBookings || 0);

    const candidates = buildBatchTransactionCandidates(seller_id, deliveredOrders, completedBookings);
    if (candidates.length > 0) {
      const orderRefIds = candidates
        .filter((c) => c.type === 'order_earnings')
        .map((c) => c.reference_id);
      const bookingRefIds = candidates
        .filter((c) => c.type === 'booking_earnings')
        .map((c) => c.reference_id);

      const existingRes = await pgPool.query(
        `SELECT type, reference_id
         FROM seller_transactions
         WHERE (type = 'order_earnings' AND reference_id = ANY($1::text[]))
            OR (type = 'booking_earnings' AND reference_id = ANY($2::text[]))`,
        [orderRefIds, bookingRefIds]
      );

      const existingKeys = new Set(
        existingRes.rows.map((row) => `${row.type}::${String(row.reference_id)}`)
      );

      const toInsert = candidates.filter(
        (candidate) => !existingKeys.has(`${candidate.type}::${candidate.reference_id}`)
      );

      if (toInsert.length > 0) {
        await pgPool.query(
          `INSERT INTO seller_transactions (
             transaction_id, seller_id, amount, type, reference_id, status, description, created_at
           )
           SELECT
             v.transaction_id,
             v.seller_id,
             v.amount,
             v.type,
             v.reference_id,
             v.status,
             v.description,
             v.created_at
           FROM UNNEST(
             $1::text[],
             $2::text[],
             $3::numeric[],
             $4::text[],
             $5::text[],
             $6::text[],
             $7::text[],
             $8::timestamptz[]
           ) AS v(transaction_id, seller_id, amount, type, reference_id, status, description, created_at)
           WHERE NOT EXISTS (
             SELECT 1
             FROM seller_transactions existing
             WHERE existing.type = v.type
               AND existing.reference_id = v.reference_id
           )`,
          [
            toInsert.map((c) => c.transaction_id),
            toInsert.map((c) => c.seller_id),
            toInsert.map((c) => c.amount),
            toInsert.map((c) => c.type),
            toInsert.map((c) => c.reference_id),
            toInsert.map((c) => c.status),
            toInsert.map((c) => c.description),
            toInsert.map((c) => c.created_at),
          ]
        );
      }
    }

    return { pendingClearance };
  } catch (error) {
    console.warn('[Financial API] Transaction sync warning:', error?.message || error);
    return { pendingClearance: 0 };
  }
}

// GET /api/financial/earnings
router.get('/earnings', requireAuth, async (req, res, next) => {
  try {
    const seller_id = String(req.auth.seller_id ?? req.auth.user_id);
    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);

    // Sync transactions and reuse pendingClearance from the single Buyer API call
    const { pendingClearance } = await syncTransactions(seller_id, sellerIdentifiers);

    const [balanceMetrics, chartResult, recentTxnsResult, paymentMethodsResult] = await Promise.all([
      getSellerBalanceMetrics(pgPool, seller_id),
      pgPool.query(
        `SELECT DATE_TRUNC('day', created_at) AS date, SUM(amount) AS amount
         FROM seller_transactions
         WHERE seller_id = $1 AND amount > 0 AND status = 'completed'
           AND created_at >= NOW() - INTERVAL '30 days'
         GROUP BY DATE_TRUNC('day', created_at)
         ORDER BY date ASC`,
        [seller_id]
      ),
      pgPool.query(
        `SELECT ${TRANSACTION_COLUMNS}
         FROM seller_transactions
         WHERE seller_id = $1
         ORDER BY created_at DESC
         LIMIT 5`,
        [seller_id]
      ),
      pgPool.query(
        `SELECT bank1_account_number, upi_id, paypal_id
         FROM seller_payment_methods
         WHERE seller_id = $1
         LIMIT 1`,
        [seller_id]
      ),
    ]);

    const chartData = chartResult.rows.map((row) => ({
      date: new Date(row.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      earnings: Number.parseFloat(row.amount || 0),
    }));

    const pmRow = paymentMethodsResult.rows[0];
    const hasPayoutMethod = Boolean(
      pmRow && (pmRow.bank1_account_number || pmRow.upi_id || pmRow.paypal_id)
    );

    res.json({
      status: 'success',
      data: {
        totalEarnings: balanceMetrics.totalEarnings,
        availableBalance: balanceMetrics.availableBalance,
        pendingClearance,
        withdrawnAmount: balanceMetrics.withdrawnAmount,
        chartData,
        recentTransactions: recentTxnsResult.rows,
        hasPayoutMethod,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/financial/transactions
router.get('/transactions', requireAuth, async (req, res, next) => {
  try {
    const seller_id = String(req.auth.seller_id ?? req.auth.user_id);
    const sellerIdentifiers = await resolveSellerIdentifiers(req.auth);

    await syncTransactions(seller_id, sellerIdentifiers);

    const { type = 'all', status = 'all', search, page = 1, limit = 10 } = req.query;

    const whereClauses = ['seller_id = $1'];
    const params = [seller_id];
    let paramIndex = 2;

    if (type !== 'all') {
      if (type === 'earning') {
        whereClauses.push('amount > 0');
      } else if (type === 'payout') {
        whereClauses.push('amount < 0');
      } else {
        whereClauses.push(`type = $${paramIndex}`);
        params.push(type);
        paramIndex++;
      }
    }

    if (status !== 'all') {
      whereClauses.push(`status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    if (search) {
      whereClauses.push(
        `(transaction_id ILIKE $${paramIndex} OR description ILIKE $${paramIndex} OR reference_id ILIKE $${paramIndex})`
      );
      params.push(`%${search}%`);
      paramIndex++;
    }

    const whereSql = whereClauses.join(' AND ');
    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10));
    const offset = (pageNum - 1) * limitNum;

    const countQuery = `SELECT COUNT(*) AS count FROM seller_transactions WHERE ${whereSql}`;
    const dataQuery = `SELECT ${TRANSACTION_COLUMNS} FROM seller_transactions WHERE ${whereSql} ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;

    const [countResult, txnsResult] = await Promise.all([
      pgPool.query(countQuery, params),
      pgPool.query(dataQuery, [...params, limitNum, offset]),
    ]);

    const total = Number.parseInt(countResult.rows[0]?.count || 0, 10);

    res.json({
      status: 'success',
      data: {
        transactions: txnsResult.rows,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/financial/payouts
router.get('/payouts', requireAuth, async (req, res, next) => {
  try {
    const seller_id = String(req.auth.seller_id ?? req.auth.user_id);
    const pageNum = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
    const offset = (pageNum - 1) * limitNum;

    const [balanceMetrics, payoutsResult, paymentMethodsResult] = await Promise.all([
      getSellerBalanceMetrics(pgPool, seller_id),
      pgPool.query(
        `SELECT ${PAYOUT_REQUEST_COLUMNS}
         FROM seller_payout_requests
         WHERE seller_id = $1
         ORDER BY created_at DESC
         LIMIT $2 OFFSET $3`,
        [seller_id, limitNum, offset]
      ),
      pgPool.query(
        `SELECT ${PAYMENT_METHOD_COLUMNS}
         FROM seller_payment_methods
         WHERE seller_id = $1
         LIMIT 1`,
        [seller_id]
      ),
    ]);

    res.json({
      status: 'success',
      data: {
        availableBalance: balanceMetrics.availableBalance,
        payoutRequests: payoutsResult.rows,
        paymentDetails: paymentMethodsResult.rows[0] || {},
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/financial/payouts
router.post('/payouts', requireAuth, async (req, res, next) => {
  const seller_id = String(req.auth.seller_id ?? req.auth.user_id);
  const { amount, payoutMethod } = req.body;

  const withdrawAmount = Number.parseFloat(amount);
  if (Number.isNaN(withdrawAmount) || withdrawAmount <= 0) {
    return res.status(400).json({ status: 'error', message: 'Invalid payout amount' });
  }

  if (withdrawAmount < 50) {
    return res.status(400).json({ status: 'error', message: 'Minimum payout amount is $50' });
  }

  if (!['bank_transfer', 'upi', 'paypal'].includes(payoutMethod)) {
    return res.status(400).json({ status: 'error', message: 'Invalid payout method' });
  }

  const client = await pgPool.connect();
  let inTransaction = false;

  try {
    await client.query('BEGIN');
    inTransaction = true;

    // Serialize concurrent payout submissions for the same seller to prevent double-withdrawal races
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`payout:${seller_id}`]);

    const [balanceMetrics, paymentMethodsResult] = await Promise.all([
      getSellerBalanceMetrics(client, seller_id),
      client.query(
        `SELECT bank1_account_number, bank1_bank_name, bank1_account_holder_name,
                upi_id, upi_id_holder_name, paypal_id, paypal_account_holder_name
         FROM seller_payment_methods
         WHERE seller_id = $1
         LIMIT 1`,
        [seller_id]
      ),
    ]);

    if (withdrawAmount > balanceMetrics.availableBalance) {
      await client.query('ROLLBACK');
      inTransaction = false;
      return res.status(400).json({ status: 'error', message: 'Insufficient balance' });
    }

    if (paymentMethodsResult.rows.length === 0) {
      await client.query('ROLLBACK');
      inTransaction = false;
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
          accountHolderName: details.bank1_account_holder_name,
        };
      }
    } else if (payoutMethod === 'upi') {
      if (details.upi_id) {
        methodConfigured = true;
        snapshot = {
          upiId: details.upi_id,
          upiHolderName: details.upi_id_holder_name,
        };
      }
    } else if (payoutMethod === 'paypal') {
      if (details.paypal_id) {
        methodConfigured = true;
        snapshot = {
          paypalId: details.paypal_id,
          paypalHolderName: details.paypal_account_holder_name,
        };
      }
    }

    if (!methodConfigured) {
      await client.query('ROLLBACK');
      inTransaction = false;
      return res.status(400).json({
        status: 'error',
        message: `Details for selected method (${payoutMethod}) are not configured in settings.`,
      });
    }

    const payoutId = `PAY-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
    const txnId = `TXN-PAY-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;

    await client.query(
      `INSERT INTO seller_payout_requests (payout_id, seller_id, amount, status, payout_method, payout_details)
       VALUES ($1, $2, $3, 'pending', $4, $5)`,
      [payoutId, seller_id, withdrawAmount, payoutMethod, JSON.stringify(snapshot)]
    );

    await client.query(
      `INSERT INTO seller_transactions (transaction_id, seller_id, amount, type, reference_id, status, description)
       VALUES ($1, $2, $3, 'payout', $4, 'pending', $5)`,
      [
        txnId,
        seller_id,
        -withdrawAmount,
        payoutId,
        `Payout request via ${payoutMethod === 'bank_transfer' ? 'Bank Transfer' : payoutMethod.toUpperCase()}`,
      ]
    );

    await client.query('COMMIT');
    inTransaction = false;

    res.status(201).json({
      status: 'success',
      message: 'Payout request submitted successfully',
      data: {
        payout: {
          payout_id: payoutId,
          amount: withdrawAmount,
          status: 'pending',
          payout_method: payoutMethod,
          created_at: new Date(),
        },
      },
    });
  } catch (error) {
    if (inTransaction) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // ignore rollback error
      }
    }
    next(error);
  } finally {
    client.release();
  }
});

export default router;
