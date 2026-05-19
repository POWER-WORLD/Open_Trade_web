# Card Information Audit

This document summarizes which information is actually shown in the UI for these four card components:

- src/features/shop/components/ShopCard.tsx
- src/features/services/components/ServicesCard.tsx
- src/features/providers/components/ServiceProvidersCard.tsx
- src/features/products/components/ProductCard.tsx

## 1) ShopCard

### Information shown in the card UI
- Banner image
- Status badge (when status exists)
- Verification badge (when isVerified is true), with verificationLevel or "Verified"
- Shop logo image (or text avatar with logoText and logoBg)
- Shop name
- Tagline or description (tagline is preferred, description is fallback)
- Star rating visualization
- Rating value text
- Reviews count as "(X ratings)"
- Products count
- Followers count
- Up to 3 tags (tag names)
- Primary action button label (actionLabel or "Visit Shop")
- Watchlist heart button
- Response alert message after watchlist action

### Used for behavior but not directly shown as text
- shopId, slug (watchlist item id and routing)
- href (navigation target)
- onVisitShop (callback)
- pathname/auth redirect state

### Props currently not used in rendering/behavior
- fluidLayout

## 2) ServicesCard

### Information shown in the card UI
- Service image
- Discount badge (when discountBadge exists)
- Popular badge (when isPopular is true)
- Availability badge (availableNow -> "Available Now" or "Unavailable")
- Service category badge (formatted label)
- Provider avatar image (providerAvatarImage or fallback to image)
- Service title (link when href exists)
- Description
- Formatted price (currency-aware)
- Price unit
- Up to 3 tags (tag names)
- Star rating visualization
- Rating value text
- Reviews count as "(X reviews)"
- Duration
- Primary action button label (actionLabel or "View Service")
- Watchlist heart button
- Response alert message after watchlist action

### Used for behavior but not directly shown as text
- itemId/href-derived id (watchlist item id)
- href (navigation target)
- onBook and preventActionNavigation (action behavior)
- onAddToWishlist callback (if provided)
- pathname/auth redirect state

### Not visibly shown as text in UI (but used elsewhere)
- providerName (currently used in image alt text only)

### Props currently not used in rendering/behavior
- onAddToCart
- fluidLayout

## 3) ServiceProvidersCard

### Information shown in the card UI
- Banner image
- Provider type badge (label + icon derived from providerType)
- Rate badge (rateLabel, rate, and suffix logic)
- Service category badge text (when serviceCategory exists)
- Provider avatar image or text avatar (avatarText/name initials with avatarBg)
- Provider name
- Specialty
- Star rating visualization
- Rating value text
- Reviews count as "(X reviews)"
- Experience
- Jobs completed
- Response time
- Up to 3 tags (tag names)
- Primary action button label (actionLabel or "View Provider")
- Watchlist heart button
- Response alert message after watchlist action

### Used for behavior but not directly shown as text
- providerId, slug (watchlist item id and routing)
- href/providerHref (navigation target)
- onViewProvider, onBook (callbacks)
- pathname/auth redirect state

### Props currently not used in rendering/behavior
- fluidLayout

## 4) ProductCard

### Information shown in the card UI
- Product image
- Discount badge (when discountBadge exists)
- Watchlist heart button (hover-visible)
- Store logo image (logoImage fallback to product image)
- Store name
- Product title (link when href exists)
- Star rating visualization
- Static review count text "(1,823)"
- Price
- Old price (when oldPrice exists)
- Stock text
- Shipping text
- Primary action button label (actionLabel or "View Product")
- Response alert message after watchlist action

### Important display note
- rating is used for stars, but numeric rating value is not printed as text in this card.

### Used for behavior but not directly shown as text
- itemId/href-derived id (watchlist item id)
- href (navigation target)
- onActionClick and preventActionNavigation (action behavior)
- onAddToWishlist callback (if provided)
- pathname/auth redirect state

### Props currently not used in rendering/behavior
- onAddToCart
- currency
- unitPrice
- fluidLayout

## Cross-card quick summary

### Commonly shown
- Main visual image
- Name/title
- Rating stars
- Primary action button
- Watchlist/favorite action

### Common behavior pattern
- Watchlist action requires authentication
- If unauthenticated, redirect to login and preserve redirect path
- Success/error feedback shown through ResponseAlert
