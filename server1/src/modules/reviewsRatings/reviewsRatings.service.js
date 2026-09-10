import { AppError } from '../../shared/base/AppError.js';
import { urlsConfig } from '../../config/urls.config.js';
import { authConfig } from '../../config/auth.config.js';

const getBuyerBackendUrl = () => {
  const url = (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL || 'http://localhost:5002').replace(/\/+$/, '');
  return url;
};

const getInternalKey = () => {
  const rawKey = authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || process.env.INTERNAL_SERVICE_KEY || 'openedtrade-internal-service-key-2026';
  return String(rawKey || '').replace(/^["']|["']$/g, '').trim();
};

const normalizeText = (value, fallback = '') => String(value ?? fallback).trim();

export class ReviewsRatingsService {
  /**
   * Fetches reviews for a seller's shop dynamically from the authoritative Buyer service (server2).
   */
  async listReviews({ shopId, filters = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const buyerBackendUrl = getBuyerBackendUrl();
    const queryParams = new URLSearchParams();
    queryParams.set('shopId', shopId);

    if (filters.targetType) queryParams.set('targetType', normalizeText(filters.targetType));
    if (filters.targetId) queryParams.set('targetId', normalizeText(filters.targetId));
    if (filters.status) queryParams.set('status', normalizeText(filters.status));
    if (filters.rating) queryParams.set('rating', String(filters.rating));
    if (filters.hasResponse !== undefined && filters.hasResponse !== null) {
      queryParams.set('hasResponse', String(filters.hasResponse));
    }
    if (filters.search) queryParams.set('search', normalizeText(filters.search));
    if (filters.page) queryParams.set('page', String(filters.page));
    if (filters.limit) queryParams.set('limit', String(filters.limit));

    const url = `${buyerBackendUrl}/api/internal/reviews?${queryParams.toString()}`;

    const res = await fetch(url, {
      headers: {
        'x-internal-service-key': getInternalKey()
      }
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new AppError(res.status === 401 || res.status === 403 ? 502 : res.status, `Failed to fetch reviews: ${errText}`);
    }

    const json = await res.json();
    const data = json.data || {};

    return {
      reviews: data.items || [],
      pagination: data.pagination || {
        page: 1,
        limit: 20,
        total: (data.items || []).length,
        totalPages: 1
      }
    };
  }

  /**
   * Fetches aggregated review stats dynamically from the authoritative Buyer service (server2).
   */
  async getReviewStats({ shopId, filters = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const buyerBackendUrl = getBuyerBackendUrl();
    const queryParams = new URLSearchParams();
    queryParams.set('shopId', shopId);

    if (filters.targetType) queryParams.set('targetType', normalizeText(filters.targetType));
    if (filters.targetId) queryParams.set('targetId', normalizeText(filters.targetId));

    const url = `${buyerBackendUrl}/api/internal/reviews/stats?${queryParams.toString()}`;

    const res = await fetch(url, {
      headers: {
        'x-internal-service-key': getInternalKey()
      }
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new AppError(res.status === 401 || res.status === 403 ? 502 : res.status, `Failed to fetch review stats: ${errText}`);
    }

    const json = await res.json();

    return {
      stats: json.data || {
        totalReviews: 0,
        averageRating: 0,
        respondedCount: 0,
        pendingResponses: 0,
        responseRatePercent: 0,
        ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        statusCounts: { published: 0, hidden: 0, flagged: 0 }
      }
    };
  }

  /**
   * Fetches a single review by ID from the authoritative Buyer service (server2).
   */
  async getReviewById({ shopId, reviewId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }
    const normalizedReviewId = normalizeText(reviewId);
    if (!normalizedReviewId) {
      throw new AppError(400, 'reviewId is required');
    }

    const buyerBackendUrl = getBuyerBackendUrl();
    const url = `${buyerBackendUrl}/api/internal/reviews/${encodeURIComponent(normalizedReviewId)}?shopId=${encodeURIComponent(shopId)}`;

    const res = await fetch(url, {
      headers: {
        'x-internal-service-key': getInternalKey()
      }
    });

    if (!res.ok) {
      if (res.status === 404) {
        throw new AppError(404, 'Review not found');
      }
      const errText = await res.text();
      throw new AppError(res.status, `Failed to fetch review: ${errText}`);
    }

    const json = await res.json();
    return {
      review: json.data
    };
  }

  /**
   * Updates or posts a seller's response to a buyer review via the Buyer service (server2).
   */
  async upsertReviewResponse({ shopId, sellerId, reviewId, responseText, clearResponse = false }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }
    const normalizedReviewId = normalizeText(reviewId);
    if (!normalizedReviewId) {
      throw new AppError(400, 'reviewId is required');
    }

    if (!clearResponse && !normalizeText(responseText)) {
      throw new AppError(400, 'responseText is required');
    }

    const buyerBackendUrl = getBuyerBackendUrl();
    const url = `${buyerBackendUrl}/api/internal/reviews/${encodeURIComponent(normalizedReviewId)}/response`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': getInternalKey()
      },
      body: JSON.stringify({
        shopId,
        respondedBy: sellerId || shopId,
        text: responseText,
        clearResponse: Boolean(clearResponse)
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new AppError(res.status, `Failed to update review response: ${errText}`);
    }

    const json = await res.json();
    return {
      message: 'Review response updated successfully',
      review: json.data
    };
  }

  /**
   * Updates review moderation status (published, hidden, flagged) via the Buyer service (server2).
   */
  async updateReviewStatus({ shopId, reviewId, status }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }
    const normalizedReviewId = normalizeText(reviewId);
    if (!normalizedReviewId) {
      throw new AppError(400, 'reviewId is required');
    }

    const buyerBackendUrl = getBuyerBackendUrl();
    const url = `${buyerBackendUrl}/api/internal/reviews/${encodeURIComponent(normalizedReviewId)}/status`;

    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': getInternalKey()
      },
      body: JSON.stringify({
        shopId,
        status
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new AppError(res.status, `Failed to update review status: ${errText}`);
    }

    const json = await res.json();
    return {
      message: 'Review status updated successfully',
      review: json.data
    };
  }

  /**
   * Deletes a review via the Buyer service (server2).
   */
  async deleteReview({ shopId, reviewId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }
    const normalizedReviewId = normalizeText(reviewId);
    if (!normalizedReviewId) {
      throw new AppError(400, 'reviewId is required');
    }

    const buyerBackendUrl = getBuyerBackendUrl();
    const url = `${buyerBackendUrl}/api/internal/reviews/${encodeURIComponent(normalizedReviewId)}?shopId=${encodeURIComponent(shopId)}`;

    const res = await fetch(url, {
      method: 'DELETE',
      headers: {
        'x-internal-service-key': getInternalKey()
      }
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new AppError(res.status, `Failed to delete review: ${errText}`);
    }

    return {
      message: 'Review deleted successfully'
    };
  }

  /**
   * Legacy review creation placeholder - reviews are created by buyers in the Buyer platform.
   */
  async createReview() {
    throw new AppError(403, 'Reviews can only be authored directly by buyers on the buyer platform.');
  }

  /**
   * Legacy review update placeholder - review content is owned by the buyer.
   */
  async updateReview({ shopId, sellerId, reviewId, payload = {} }) {
    if (payload.responseText !== undefined || payload.clearResponse !== undefined) {
      return this.upsertReviewResponse({
        shopId,
        sellerId,
        reviewId,
        responseText: payload.responseText,
        clearResponse: payload.clearResponse
      });
    }

    if (payload.status !== undefined) {
      return this.updateReviewStatus({
        shopId,
        reviewId,
        status: payload.status
      });
    }

    throw new AppError(400, 'Sellers can only moderate review status or post responses.');
  }
}