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
  async listReviews({ shop_id, filters = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const buyerBackendUrl = getBuyerBackendUrl();
    const queryParams = new URLSearchParams();
    queryParams.set('shop_id', shop_id);

    if (filters.target_type) queryParams.set('target_type', normalizeText(filters.target_type));
    if (filters.target_id) queryParams.set('target_id', normalizeText(filters.target_id));
    if (filters.status) queryParams.set('status', normalizeText(filters.status));
    if (filters.rating) queryParams.set('rating', String(filters.rating));
    if (filters.has_response !== undefined && filters.has_response !== null) {
      queryParams.set('has_response', String(filters.has_response));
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

    const formatReview = (item) => ({
      review_id: item.review_id || String(item._id || ''),
      shop_id: item.shop_id || '',
      seller_id: item.seller_id || '',
      target_type: item.target_type || item.review_entity_type || '',
      target_id: item.target_id || item.review_entity_id || '',
      target_name: item.target_name || item.review_entity_name || '',
      buyer_id: item.buyer_id || item.reviewer_id || '',
      buyer_name: item.buyer_name || item.reviewer_name || 'Anonymous',
      rating: Number(item.rating ?? item.review_rating ?? 5),
      title: item.title || item.review_title || '',
      comment: item.comment || item.review_description || '',
      status: item.status || item.review_status || 'published',
      verified_purchase: Boolean(item.verified_purchase ?? item.is_verified_purchase),
      helpful_count: Number(item.helpful_count ?? 0),
      response: {
        text: item.response?.text || '',
        responded_by: item.response?.responded_by || '',
        responded_at: item.response?.responded_at || null
      },
      created_at: item.created_at || item.createdAt || '',
      updated_at: item.updated_at || item.updatedAt || ''
    });

    return {
      reviews: (data.items || []).map(formatReview),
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
  async getReviewStats({ shop_id, filters = {} }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }

    const buyerBackendUrl = getBuyerBackendUrl();
    const queryParams = new URLSearchParams();
    queryParams.set('shop_id', shop_id);

    if (filters.target_type) queryParams.set('target_type', normalizeText(filters.target_type));
    if (filters.target_id) queryParams.set('target_id', normalizeText(filters.target_id));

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
  async getReviewById({ shop_id, review_id }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }
    const normalizedReviewId = normalizeText(review_id);
    if (!normalizedReviewId) {
      throw new AppError(400, 'review_id is required');
    }

    const buyerBackendUrl = getBuyerBackendUrl();
    const url = `${buyerBackendUrl}/api/internal/reviews/${encodeURIComponent(normalizedReviewId)}?shop_id=${encodeURIComponent(shop_id)}`;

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
        ? {
            review_id: json.data.review_id || String(json.data._id || ''),
            shop_id: json.data.shop_id || '',
            seller_id: json.data.seller_id || '',
            target_type: json.data.target_type || json.data.review_entity_type || '',
            target_id: json.data.target_id || json.data.review_entity_id || '',
            target_name: json.data.target_name || json.data.review_entity_name || '',
            buyer_id: json.data.buyer_id || json.data.reviewer_id || '',
            buyer_name: json.data.buyer_name || json.data.reviewer_name || 'Anonymous',
            rating: Number(json.data.rating ?? json.data.review_rating ?? 5),
            title: json.data.title || json.data.review_title || '',
            comment: json.data.comment || json.data.review_description || '',
            status: json.data.status || json.data.review_status || 'published',
            verified_purchase: Boolean(json.data.verified_purchase ?? json.data.is_verified_purchase),
            helpful_count: Number(json.data.helpful_count ?? 0),
            response: {
              text: json.data.response?.text || '',
              responded_by: json.data.response?.responded_by || '',
              responded_at: json.data.response?.responded_at || null
            },
            created_at: json.data.created_at || json.data.createdAt || '',
            updated_at: json.data.updated_at || json.data.updatedAt || ''
          }
        : null
    };
  }

  /**
   * Updates or posts a seller's response to a buyer review via the Buyer service (server2).
   */
  async upsertReviewResponse({ shop_id, seller_id, review_id, response_text, clear_response = false }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }
    const normalizedReviewId = normalizeText(review_id);
    if (!normalizedReviewId) {
      throw new AppError(400, 'review_id is required');
    }

    if (!clear_response && !normalizeText(response_text)) {
      throw new AppError(400, 'response_text is required');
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
        shop_id,
        responded_by: seller_id || shop_id,
        response_text,
        clear_response: Boolean(clear_response)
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
  async updateReviewStatus({ shop_id, review_id, status }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }
    const normalizedReviewId = normalizeText(review_id);
    if (!normalizedReviewId) {
      throw new AppError(400, 'review_id is required');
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
        shop_id,
        review_status: status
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
  async deleteReview({ shop_id, review_id }) {
    if (!shop_id) {
      throw new AppError(400, 'shop_id is required');
    }
    const normalizedReviewId = normalizeText(review_id);
    if (!normalizedReviewId) {
      throw new AppError(400, 'review_id is required');
    }

    const buyerBackendUrl = getBuyerBackendUrl();
    const url = `${buyerBackendUrl}/api/internal/reviews/${encodeURIComponent(normalizedReviewId)}?shop_id=${encodeURIComponent(shop_id)}`;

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
   * Moderates review status or posts responses.
   */
  async updateReview({ shop_id, seller_id, review_id, payload = {} }) {
    const response_text = payload.response_text;
    const clear_response = payload.clear_response;

    if (response_text !== undefined || clear_response !== undefined) {
      return this.upsertReviewResponse({
        shop_id,
        seller_id,
        review_id,
        response_text,
        clear_response
      });
    }

    if (payload.status !== undefined) {
      return this.updateReviewStatus({
        shop_id,
        review_id,
        status: payload.status
      });
    }

    throw new AppError(400, 'Sellers can only moderate review status or post responses.');
  }
}