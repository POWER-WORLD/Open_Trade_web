# Seller Backend API (Frontend-Verified)

Base URL: `http://localhost:5001`
Last verified: 2026-02-21
Verification type: live API run against current backend code

## Frontend Compatibility Status

- ✅ Frontend auth flow is compatible:
  - `POST /api/auth/register`
  - `POST /api/auth/verify-otp`
  - `POST /api/auth/login`
  - `POST /api/seller/resend-otp`
- ✅ Protected account flow is compatible:
  - `GET/PUT /api/profile/me`
  - `GET/PUT/DELETE /api/profile/payment-details`
  - `GET/PUT /api/shop/me`
  - `GET/PUT/DELETE /api/business-details/me`
  - `POST /api/auth/request-contact-change-otp`
  - `POST /api/auth/verify-contact-change-otp`
- ℹ️ Registration accepts legacy `spaceType: "services"` and normalizes it to `"individual"`.

---

## Common Rules

- Content-Type: `application/json` for request bodies
- Protected routes require:
  - `Authorization: Bearer <token>`

### Common Validation Error (400)
```json
{
  "message": "Validation failed",
  "errors": [
    { "path": "fieldName", "message": "Reason" }
  ]
}
```

### Common Auth Errors (401)
```json
{ "message": "Unauthorized: missing token" }
```
```json
{ "message": "Unauthorized: invalid token" }
```

---

## Health

### `GET /api/health`
Response `200`:
```json
{ "status": "ok", "service": "seller-backend" }
```

---

## Auth

### `POST /api/auth/register`
Request body:
```json
{
  "fullName": "Flow User",
  "email": "user@example.com",
  "phone": "9688555072",
  "password": "Aa1!aaaa",
  "spaceName": "Flow Space",
  "spaceType": "individual | company | agency | hybrid_seller | services",
  "category": "beauty",
  "subcategory": "salon",
  "subcategories": ["salon"]
}
```

Response `201`:
```json
{
  "message": "Registration successful. Verify email/phone with OTP.",
  "ids": {
    "user_id": "UR-...",
    "shop_id": "SHP-..."
  },
  "otp": {
    "email": { "expiresInMinutes": 10, "otpPreview": "647241" },
    "phone": { "expiresInMinutes": 10, "otpPreview": "581552" }
  }
}
```

### `POST /api/auth/verify-otp`
Request body:
```json
{
  "email": "user@example.com",
  "otp": "647241"
}
```
Response `200`: returns `token` and `seller`.

### `POST /api/auth/login`
Request body:
```json
{
  "emailOrPhone": "user@example.com",
  "password": "Aa1!aaaa"
}
```
Response `200`:
```json
{
  "token": "jwt-token",
  "seller": {
    "user_id": "UR-...",
    "shop_id": "SHP-...",
    "seller_id": "USR-...",
    "fullName": "Flow User",
    "email": "user@example.com",
    "phone": "9688555072",
    "space_type": "individual",
    "category": ["beauty"],
    "subcategory": ["salon"],
    "business_info": {
      "business_name": "Flow Space",
      "description": null,
      "business_email": "user@example.com",
      "business_phone": "9688555072"
    }
  }
}
```

### `POST /api/seller/resend-otp`
Request body:
```json
{
  "email": "user@example.com",
  "purpose": "registration"
}
```
Response `200`:
```json
{
  "message": "OTP resent to email",
  "otp": {
    "expiresInMinutes": 10,
    "otpPreview": "952041"
  }
}
```

### `POST /api/auth/request-contact-change-otp` (auth)
Request body:
```json
{
  "type": "email",
  "newValue": "new@example.com"
}
```
Response `200`: `message` + `otp.otpPreview`.

### `POST /api/auth/verify-contact-change-otp` (auth)
Request body:
```json
{
  "type": "email",
  "newValue": "new@example.com",
  "otp": "369994"
}
```
Response `200`: success message + updated `seller` object.

---

## Profile

### `GET /api/profile/me` (auth)
Response `200`:
```json
{
  "profile": {
    "userId": "UR-...",
    "sellerId": "USR-...",
    "fullName": "Flow User",
    "emailAddress": "user@example.com",
    "phoneNumber": "9688555072",
    "emailVerified": true,
    "phoneVerified": false,
    "address": {},
    "socialMediaLinks": [],
    "paymentDetails": {}
  }
}
```

### `PUT /api/profile/me` (auth)
Request body example:
```json
{
  "fullName": "Flow User Updated",
  "gender": "male",
  "shortBio": "frontend compat check",
  "address": {
    "country": "IN",
    "state": "MH",
    "city": "Pune",
    "postalCode": "411001",
    "fullAddressLine": "A-101 Test Lane"
  }
}
```
Response `200`: `message` + updated `profile`.

---

## Payment Details

### `GET /api/profile/payment-details` (auth)
Response `200`:
```json
{ "paymentDetails": {} }
```

### `PUT /api/profile/payment-details` (auth)
Request body example:
```json
{
  "bankAccounts": [
    {
      "accountHolderName": "Flow User Updated",
      "bankName": "State Bank",
      "accountNumber": "123456789012",
      "ifscCode": "SBIN0001234",
      "branchName": "Pune Main",
      "accountType": "savings"
    }
  ],
  "upi": {
    "idHolderName": "Flow User Updated",
    "upiId": "flowuser@upi"
  },
  "paypal": {
    "accountHolderName": "Flow User Updated",
    "paypalId": "flow@paypalmail.com"
  }
}
```
Response `200`: `message` + saved `paymentDetails`.

### `DELETE /api/profile/payment-details` (auth)
Response `200`:
```json
{
  "message": "Payment details cleared successfully",
  "paymentDetails": {}
}
```

---

## Shop

### `GET /api/shop/me` (auth)
Response `200` includes:
- `shopId`, `sellerId`, `spaceName`, `spaceType`
- `category[]`, `subcategory[]`
- `storeAddress`, `operatingHours`, `holidayMode`

### `PUT /api/shop/me` (auth)
Request body example:
```json
{
  "spaceName": "Flow Space Updated",
  "shopDescription": "Updated from test flow",
  "locationType": "both",
  "subcategory": ["salon"],
  "storeAddress": {
    "country": "IN",
    "state": "MH",
    "city": "Pune",
    "pincode": "411001",
    "fullAddress": "A-101 Test Lane"
  },
  "operatingHours": {
    "openingTime": "09:00",
    "closingTime": "18:00",
    "workingDays": ["monday", "tuesday"],
    "holidayMode": false
  }
}
```
Response `200`: `message` + updated `shop`.

---

## Business Details

### `GET /api/business-details/me` (auth)
Response `200`:
```json
{
  "sharedData": {
    "country": "IN",
    "sellerCategory": ["beauty"],
    "fullName": "Flow User",
    "businessLegalName": "Flow Space"
  },
  "details": {}
}
```

### `PUT /api/business-details/me` (auth)
Request body example:
```json
{
  "ownerName": "Flow User Updated",
  "nationalId": "ABCDE1234F",
  "taxClassification": "individual",
  "certificates": []
}
```
Response `200`: `message` + `sharedData` + saved `details`.

### `DELETE /api/business-details/me` (auth)
Response `200`:
```json
{
  "message": "Business details cleared successfully",
  "sharedData": { "country": "IN" },
  "details": {}
}
```

---

## Frontend Used Endpoints (Current)

From seller frontend API calls:
- `/api/auth/register`
- `/api/auth/verify-otp`
- `/api/auth/login`
- `/api/seller/resend-otp`
- `/api/profile/me`
- `/api/profile/payment-details`
- `/api/shop/me`
- `/api/business-details/me`
- `/api/auth/request-contact-change-otp`
- `/api/auth/verify-contact-change-otp`

All above endpoints were tested and passed in live flow.
