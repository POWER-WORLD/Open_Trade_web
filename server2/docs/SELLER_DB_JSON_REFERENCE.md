# Seller Database Data and JSON Reference

This file lists all seller-database data used by `server2` and the JSON payloads produced from it.

## Scope

Seller data is fetched only in marketplace service flow:
- `GET /api/shops`
- `GET /api/products`
- `GET /api/products/:id`
- `GET /api/services`
- `GET /api/providers`

## Seller Database Sources

### 1) PostgreSQL (seller users)

Connection env:
- `POSTGRE_SELLER_DATABASE_URL`

Query:
- `SELECT user_id, seller_id, full_name, profile_photo_url, email_verified, phone_verified, created_at, updated_at FROM public.seller_users`

Row shape read from seller DB:

```json
{
  "user_id": "USR_...",
  "seller_id": "SEL_...",
  "full_name": "Seller Name",
  "profile_photo_url": "https://...",
  "email_verified": true,
  "phone_verified": true,
  "created_at": "2026-01-20T10:00:00.000Z",
  "updated_at": "2026-04-11T09:30:00.000Z"
}
```

### 2) MongoDB (seller marketplace)

Connection env:
- `MONGO_SELLER_DATABASE_URL`
- `MONGO_SELLER_DATABASE_NAME` (default: `my_market`)

Collections read:
- `sellershops`
- `products`
- `services`

#### `sellershops` document fields used

```json
{
  "sellerId": "SEL_...",
  "shopId": "SHP_...",
  "spaceName": "Acme Store",
  "spaceType": "goods",
  "shopLogoUrl": "https://...",
  "coverBannerImageUrl": "https://...",
  "shopDescription": "...",
  "establishedYear": 2020,
  "businessEmail": "support@example.com",
  "businessPhone": "+15551234567",
  "customerSupportNumber": "+15559876543",
  "locationType": "onsite",
  "status": "active",
  "categories": ["electronics", "home_appliances"],
  "subcategories": ["mobile_accessories"],
  "shopImages": ["https://..."],
  "storeAddress": {
    "addressLine1": "Road 1",
    "city": "Dhaka",
    "country": "BD"
  },
  "operatingHours": {
    "summary": "Mon-Sat 09:00-18:00"
  },
  "createdAt": "2026-02-01T00:00:00.000Z",
  "updatedAt": "2026-04-10T00:00:00.000Z"
}
```

#### `products` document fields used

```json
{
  "product_id": "PRD_...",
  "shopId": "SHP_...",
  "productName": "Wireless Mouse",
  "description": "...",
  "price": 25.5,
  "images": ["https://..."],
  "status": "active",
  "attributes": {
    "category": "electronics",
    "subcategory": "computer_accessories",
    "sellerType": "general",
    "sellerSubType": "general",
    "price": 25.5,
    "exFactoryPrice": 23.0,
    "discountPercent": 10,
    "stock": 120,
    "availableStock": 120,
    "currency": "USD",
    "variants": [
      {
        "name": "Color",
        "options": ["Black", "White"]
      }
    ],
    "manufacturerBrand": "Acme",
    "modelOrVariant": "M-2",
    "packagingType": "Box",
    "complianceType": "CE",
    "qcStandard": "ISO 9001",
    "barcodeGtin": "1234567890123",
    "sku": "SKU-123",
    "productCategory": "electronics"
  },
  "createdAt": "2026-02-01T00:00:00.000Z",
  "updatedAt": "2026-04-10T00:00:00.000Z"
}
```

#### `services` document fields used

```json
{
  "service_id": "SRV_...",
  "shopId": "SHP_...",
  "serviceName": "AC Repair",
  "description": "...",
  "category": "home_service",
  "subcategory": "ac_repair",
  "price": 50,
  "location": ["Dhaka"],
  "images": ["https://..."],
  "status": "active",
  "attributes": {
    "basePrice": 50,
    "pricingType": "hourly",
    "priceType": "hourly",
    "hourlyRate": 20,
    "inspectionFee": 5,
    "discountPercent": 10,
    "currency": "USD",
    "durationMinutes": 60,
    "estimatedMinutes": 60,
    "maxDurationMinutes": 120,
    "availability": {
      "days": ["Mon", "Tue"],
      "timeSlots": ["09:00", "12:00"],
      "emergencyAvailable": false
    },
    "serviceAreas": ["Dhaka", "Remote"],
    "features": ["Fast service"],
    "requirements": ["Power connection"],
    "process": ["Inspection", "Repair"],
    "tags": ["ac", "repair"]
  },
  "createdAt": "2026-02-01T00:00:00.000Z",
  "updatedAt": "2026-04-10T00:00:00.000Z"
}
```

## Filtering and Mapping Rules

- Only `status = "active"` docs are used for shops, products, and services.
- `spaceType` mapping:
  - `goods` => shop profile
  - `services` or `service` => provider profile
  - `hybrid` or `hybrid_seller` => both shop and provider profiles
- Some output fields are generated/derived (slug, ratings, counts, badges, stats, fallback images).

## API JSON Produced From Seller DB Data

All success responses use this envelope:

```json
{
  "success": true,
  "message": "...",
  "data": {},
  "error": null
}
```

### 1) `GET /api/shops`

```json
{
  "success": true,
  "message": "Shops fetched successfully.",
  "data": {
    "items": [
      {
        "id": "SHP_...",
        "slug": "acme-store-123456",
        "name": "Acme Store",
        "status": "active",
        "description": "...",
        "tagline": "Electronics specialist",
        "isVerified": true,
        "verificationLevel": "Verified",
        "viewMode": "shop",
        "media": {
          "bannerImage": "https://...",
          "logoImage": "https://...",
          "gallery": ["https://..."]
        },
        "rating": 4.7,
        "reviewsCount": 231,
        "followersCount": 4500,
        "wishlistCount": 640,
        "categories": ["electronics"],
        "tags": [
          {
            "name": "Electronics",
            "color": "green"
          }
        ],
        "seller": {
          "avatar": "https://...",
          "name": "Seller Name",
          "role": "goods_seller",
          "experienceYears": 5
        },
        "stats": {
          "productsCount": 120,
          "yearsInBusiness": 5,
          "totalSales": "15,200+",
          "ordersCompleted": 1400,
          "responseRate": 97,
          "avgResponseTimeHours": 2,
          "repeatCustomerRate": 45
        },
        "business": {
          "registration": "SEL_...",
          "taxId": "TAX-123456",
          "type": "goods",
          "established": 2021,
          "certifications": ["Verified Seller"]
        },
        "contact": {
          "address": "Road 1",
          "city": "Dhaka",
          "country": "BD",
          "email": "support@example.com",
          "phone": "+15551234567",
          "hours": "Mon-Sat 09:00-18:00",
          "supportChannels": ["chat", "phone", "email"]
        },
        "delivery": {
          "deliveryType": ["standard", "express"],
          "estimatedDeliveryDays": "2-6 business days",
          "internationalShipping": true,
          "cashOnDelivery": false
        },
        "policies": {
          "returnPolicy": "Returns accepted within 30 days for eligible items.",
          "shippingPolicy": "Shipping timelines depend on destination and product type.",
          "cancellationPolicy": "Orders can be canceled before dispatch.",
          "warrantyPolicy": "Warranty terms vary by product listing."
        },
        "badges": ["verified"],
        "createdAt": "2026-02-01T00:00:00.000Z",
        "updatedAt": "2026-04-10T00:00:00.000Z",
        "sellerId": "SEL_..."
      }
    ],
    "total_items": 1
  },
  "error": null
}
```

### 2) `GET /api/providers`

```json
{
  "success": true,
  "message": "Providers fetched successfully.",
  "data": {
    "items": [
      {
        "id": "SHP_...",
        "name": "Acme Services",
        "slug": "acme-services-123456",
        "status": "active",
        "tagline": "Professional Service specialist",
        "description": "...",
        "isVerified": true,
        "verificationLevel": "Verified",
        "media": {
          "bannerImage": "https://...",
          "logoImage": "https://...",
          "gallery": ["https://..."]
        },
        "rating": 4.6,
        "reviewsCount": 180,
        "followersCount": 3200,
        "bookingCount": 950,
        "categories": ["professional_service"],
        "tags": [
          {
            "name": "Professional Service",
            "color": "green"
          }
        ],
        "provider": {
          "avatar": "https://...",
          "name": "Seller Name",
          "role": "service_provider",
          "experienceYears": 4
        },
        "stats": {
          "servicesCount": 35,
          "yearsOfExperience": 4,
          "jobsCompleted": 770,
          "responseRate": 96,
          "avgResponseTimeHours": 2
        },
        "pricing": {
          "pricingType": "hourly",
          "currency": "USD"
        },
        "serviceAreas": ["Dhaka", "BD", "remote"],
        "business": {
          "registration": "SEL_...",
          "taxId": "TAX-123456",
          "type": "services",
          "established": 2022,
          "certifications": ["Verified Provider"]
        },
        "contact": {
          "address": "Road 1",
          "city": "Dhaka",
          "country": "BD",
          "email": "support@example.com",
          "phone": "+15551234567",
          "supportChannels": ["chat", "phone", "email"]
        },
        "availability": {
          "workingDays": ["Mon", "Tue", "Wed"],
          "workingHours": "Mon-Sat 09:00-18:00",
          "emergencyAvailable": false
        },
        "policies": {
          "cancellationPolicy": "Free cancellation up to 24h before service window.",
          "reschedulePolicy": "One free reschedule request per booking.",
          "serviceGuarantee": "Quality assurance with service revisit if needed."
        },
        "social": {
          "website": "https://openatrade.com/provider/shp_..."
        },
        "badges": ["verified"],
        "sellerId": "SEL_..."
      }
    ],
    "total_items": 1
  },
  "error": null
}
```

### 3) `GET /api/products`

```json
{
  "success": true,
  "message": "Products fetched successfully.",
  "data": {
    "items": [
      {
        "id": "PRD_...",
        "shopId": "SHP_...",
        "sellerId": "SEL_...",
        "name": "Wireless Mouse",
        "slug": "wireless-mouse-123456",
        "brand": "Acme",
        "category": "electronics",
        "subCategory": "computer_accessories",
        "description": "...",
        "media": {
          "thumbnail": "https://...",
          "images": ["https://..."]
        },
        "pricing": {
          "currency": "USD",
          "price": 25.5,
          "discountPrice": 22.95,
          "discountPercent": 10
        },
        "stock": {
          "inStock": true,
          "quantity": 120,
          "sku": "SKU-123"
        },
        "variants": [
          {
            "name": "Color",
            "options": ["Black", "White"]
          }
        ],
        "specifications": {
          "Manufacturer": "Acme",
          "Model": "M-2",
          "Packaging": "Box",
          "Compliance": "CE",
          "QC Standard": "ISO 9001",
          "Barcode": "1234567890123"
        },
        "rating": 4.4,
        "reviewsCount": 180,
        "soldCount": 900,
        "shipping": {
          "freeShipping": true,
          "estimatedDays": "2-6"
        },
        "warranty": "Standard seller warranty",
        "tags": ["electronics", "computer_accessories"],
        "status": "active",
        "createdAt": "2026-02-01T00:00:00.000Z",
        "updatedAt": "2026-04-10T00:00:00.000Z"
      }
    ],
    "total_items": 1
  },
  "error": null
}
```

### 4) `GET /api/products/:id`

```json
{
  "success": true,
  "message": "Product fetched successfully.",
  "data": {
    "product": {
      "id": "PRD_...",
      "shopId": "SHP_...",
      "sellerId": "SEL_...",
      "name": "Wireless Mouse",
      "slug": "wireless-mouse-123456",
      "brand": "Acme",
      "category": "electronics",
      "subCategory": "computer_accessories",
      "description": "...",
      "media": {
        "thumbnail": "https://...",
        "images": ["https://..."]
      },
      "pricing": {
        "currency": "USD",
        "price": 25.5,
        "discountPrice": 22.95,
        "discountPercent": 10
      },
      "stock": {
        "inStock": true,
        "quantity": 120,
        "sku": "SKU-123"
      },
      "rating": 4.4,
      "reviewsCount": 180,
      "soldCount": 900,
      "shipping": {
        "freeShipping": true,
        "estimatedDays": "2-6"
      },
      "warranty": "Standard seller warranty",
      "tags": ["electronics", "computer_accessories"],
      "status": "active",
      "createdAt": "2026-02-01T00:00:00.000Z",
      "updatedAt": "2026-04-10T00:00:00.000Z"
    }
  },
  "error": null
}
```

### 5) `GET /api/services`

```json
{
  "success": true,
  "message": "Services fetched successfully.",
  "data": {
    "items": [
      {
        "id": "SRV_...",
        "providerId": "SHP_...",
        "sellerId": "SEL_...",
        "name": "AC Repair",
        "slug": "ac-repair-123456",
        "category": "home_service",
        "subCategory": "ac_repair",
        "description": "...",
        "media": {
          "thumbnail": "https://...",
          "images": ["https://..."]
        },
        "pricing": {
          "type": "hourly",
          "currency": "USD",
          "basePrice": 50,
          "hourlyRate": 20,
          "inspectionFee": 5,
          "discountPercent": 10
        },
        "duration": {
          "estimatedMinutes": 60,
          "maxMinutes": 120
        },
        "availability": {
          "days": ["Mon", "Tue"],
          "timeSlots": ["09:00", "12:00"],
          "emergencyAvailable": false
        },
        "serviceAreas": ["Dhaka", "Remote"],
        "features": ["Fast service"],
        "requirements": ["Power connection"],
        "process": ["Inspection", "Repair"],
        "rating": 4.5,
        "reviewsCount": 120,
        "bookingCount": 740,
        "tags": ["home_service", "ac_repair", "ac"],
        "status": "active",
        "createdAt": "2026-02-01T00:00:00.000Z",
        "updatedAt": "2026-04-10T00:00:00.000Z"
      }
    ],
    "total_items": 1
  },
  "error": null
}
```

## Notes

- This is a code-level reference of all seller DB fields currently read and returned.
- Live DB may contain extra fields not used by current API mapping.