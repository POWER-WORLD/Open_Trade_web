# Review and Rating Flow

## Overview
This document describes the buyer review and rating flow across product, service, shop, and provider entities. It covers:
- Frontend UI entry points and behavior
- Backend API endpoints and eligibility rules
- Data model expectations
- Edge cases and testing checklist

## Entities and Targets
- Product: individual item purchased in an order
- Shop: seller storefront for purchased products
- Service: booked service item
- Provider: service provider for a booking

## Eligibility Rules (Backend)
Eligibility is validated by the review service on server2 before allowing review submission.

### Product
A buyer can review a product if there is a delivered order that contains the product ID.

### Shop
A buyer can review a shop if there is a delivered order that matches:
- `orders.shopId` equals the shop ID, OR
- `orders.sellerId` equals the shop `sellerId` or `sellerUserId` from marketplace data.

This is necessary because orders are created with `sellerId` and `shopId` may be empty.

### Service
A buyer can review a service if a booking exists with `status` or `completionStatus` = `completed`.

### Provider
A buyer can review a provider if a booking exists with `status` or `completionStatus` = `completed`.

## Frontend Entry Points

### Orders Page (Shop + Product)
- Location: `buyer2/src/app/(main)/(shop)/orders/page.tsx`
- When an order is delivered, the UI exposes:
  - Rate shop
  - Rate product (for each item)
- This opens a review modal that checks eligibility and then renders the review form.

### Product Detail Page
- Location: `buyer2/src/components/layout/product/IndividualProductShell.tsx`
- Uses `EntityReviewsSection` to show reviews and allow eligible buyers to create a review.

### Service Detail Page
- Location: `buyer2/src/components/layout/service/IndividualServiceShell.tsx`
- Uses `EntityReviewsSection` to show reviews and allow eligible buyers to create a review.

### Review History
- Location: `buyer2/src/app/(main)/(shop)/reviews/page.tsx`
- Lists reviews created by the buyer (with edit and delete actions).

### Provider Detail Page
- Location: `buyer2/src/components/layout/provider/IndividualProviderShell.tsx`
- Uses `EntityReviewsSection` to show provider ratings and allow eligible buyers to write a provider review.

## Review Flow Diagram

```mermaid
flowchart TD
  A[Buyer views Orders] --> B{Order delivered?}
  B -- No --> C[Review locked]
  B -- Yes --> D[Click Rate Shop/Product]
  D --> E[Check eligibility API]
  E --> F{Eligible?}
  F -- No --> G[Show lock or already reviewed]
  F -- Yes --> H[Open Review Form]
  H --> I[Submit review API]
  I --> J[Show success + mark reviewed]
```

## API Endpoints (Server2)

Base router: `/api`

### Buyer Authenticated
- `POST /buyer/reviews`
  - Create review (requires eligibility)
- `GET /buyer/reviews`
  - Buyer review history
- `GET /buyer/reviews/eligibility?entityType=...&entityId=...`
  - Eligibility check
- `PUT /buyer/reviews/:reviewId`
  - Update review
- `DELETE /buyer/reviews/:reviewId`
  - Soft delete review
- `POST /buyer/reviews/:reviewId/vote`
  - Helpful/unhelpful vote
- `POST /buyer/reviews/:reviewId/report`
  - Report review

### Public
- `GET /reviews/entity/:entityType/:entityId`
  - Paginated reviews for entity
- `GET /reviews/entity/:entityType/:entityId/stats`
  - Average rating + breakdown

## Data Model Notes

### Reviews (Mongo, collection `reviews_&_ratings`)
Key fields:
- `review_id`, `buyerId`, `targetType`, `targetId`, `shopId`
- `orderId` or `bookingId`
- `rating`, `title`, `comment`, `mediaUrls`
- `status` (published, hidden, flagged, deleted)
- `verifiedPurchase` (true for valid buyers)

### Orders / Bookings (Postgres)
- Orders: `orderId`, `buyerId`, `sellerId`, `shopId?`, `status`, `deliveryStatus`, `items[]`
- OrderItem: `productId`, `title`, `thumbnail`, `itemType`
- Booking: `bookingId`, `buyerId`, `providerId`, `serviceId`, `status`, `completionStatus`

## UI Components
- `EntityReviewsSection` (reviews list, stats, eligibility, create flow)
- `ReviewForm` (rating input, title, comment)
- `ReviewCard`, `ReviewsList`, `RatingBreakdown`
- `StarRatingInput` and `StarRatingDisplay`

## Edge Cases
- Shop review should still be allowed if `orders.shopId` is empty but `orders.sellerId` matches shop seller identity.
- Review already exists: block and show "already reviewed" message.
- Review locked: show reason (not completed).
- Multiple items in order: each product is reviewed independently.
- Order items missing product data: show error and skip open review.

## Testing Checklist
- Delivered product order allows shop and product review from Orders page.
- Non-delivered order shows locked state.
- Review history shows new review after submission.
- Product and service detail pages show reviews and allow review when eligible.
- Provider detail page shows reviews and allows review when eligible.
- Review update and delete work from My Reviews page.
- Eligibility API returns correct result for product, shop, service, provider.
