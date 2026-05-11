# Seller Registration and Login API Contract (Frontend + Backend)

This file documents the current, code-accurate payloads and responses for:
- Registration
- Registration OTP verification
- Login

Paths verified from current codebase:
- Frontend: `seller1/src/contexts/AuthContext.jsx`, `seller1/src/pages/sellerloginragistration/SellerRegistrationForm.jsx`, `seller1/src/pages/sellerloginragistration/SellerLoginForm.jsx`
- Backend routes: `server1/src/routes/authRoutes.js`
- Backend services: `server1/src/modules/identity/services/authService.js`
- Backend validation: `server1/src/modules/identity/dtos/authSchemas.js`
- Backend error format: `server1/src/shared/middleware/validate.js`, `server1/src/shared/middleware/errorHandler.js`

Base URL examples assume backend running at `http://localhost:5001`.

## 1) Registration Flow (Frontend)

Source: `seller1/src/pages/sellerloginragistration/SellerRegistrationForm.jsx`

Step 1: Basic information
- fullName
- email
- phone (optional)
- password
- confirmPassword

Step 2: Shop details
- spaceName

Step 3: Space type
- goods
- services
- hybrid_seller

Step 4: Categories (multi-select)

Step 5: Subcategories (multi-select)

The submit action calls `registerSeller(...)`, which maps to `POST /api/auth/register`.

## 2) Registration Request Payload

Endpoint:
- `POST /api/auth/register`

Frontend request is created in `seller1/src/contexts/AuthContext.jsx` with these fields:
- `fullName` (required)
- `email` (required)
- `phone` (optional; omitted if empty)
- `password` (required)
- `spaceName` (required)
- `spaceType` (required: `goods` | `services` | `hybrid_seller`)
- `categories` (required array; at least 1)
- `subcategories` (optional array)

Example payload (with phone):

```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "password": "StrongPass@123",
  "spaceName": "My Awesome Store",
  "spaceType": "goods",
  "categories": ["individual_retail", "business_seller"],
  "subcategories": ["fashion", "electronics"]
}
```

Example payload (without phone):

```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "password": "StrongPass@123",
  "spaceName": "My Awesome Store",
  "spaceType": "services",
  "categories": ["local_service"],
  "subcategories": ["coaching"]
}
```

## 3) Registration Responses

### 3.1 Success (201)

Returned by `authService.registerSeller`.

Example (phone provided):

```json
{
  "message": "Registration successful. Verify email/phone with OTP.",
  "ids": {
    "user_id": "UR-...",
    "shop_id": "SHP_..."
  },
  "otp": {
    "email": {
      "expiresInMinutes": 10,
      "otpPreview": "123456"
    },
    "phone": {
      "expiresInMinutes": 10,
      "otpPreview": "654321"
    }
  }
}
```

Example (phone omitted):

```json
{
  "message": "Registration successful. Verify email with OTP.",
  "ids": {
    "user_id": "UR-...",
    "shop_id": "SHP_..."
  },
  "otp": {
    "email": {
      "expiresInMinutes": 10,
      "otpPreview": "123456"
    }
  }
}
```

Notes:
- `otpPreview` is included only when `NODE_ENV !== 'production'`.
- In production, OTP object still includes `expiresInMinutes`, but not `otpPreview`.

### 3.2 Validation Error (400)

Returned by `validateBody(registerSchema)`.

```json
{
  "message": "Validation failed",
  "errors": [
    {
      "path": "email",
      "message": "Invalid email"
    },
    {
      "path": "categories",
      "message": "At least one category is required"
    }
  ]
}
```

### 3.3 Business Rule Errors

Possible responses from service layer:

`409 Conflict`

```json
{
  "message": "Email already registered"
}
```

or

```json
{
  "message": "Phone already registered"
}
```

`400 Bad Request`

```json
{
  "message": "Invalid category values"
}
```

or

```json
{
  "message": "Invalid subcategory values"
}
```

`500 Internal Server Error`

```json
{
  "message": "Internal server error"
}
```

## 4) Registration OTP Verification Response

Endpoint:
- `POST /api/auth/verify-otp`

This is the final registration completion step and returns auth token + seller profile.

Single-OTP payload (email or phone):

```json
{
  "email": "john@example.com",
  "otp": "123456"
}
```

Dual-OTP payload (email + phone):

```json
{
  "email": "john@example.com",
  "phone": "+1234567890",
  "emailOtp": "123456",
  "phoneOtp": "654321"
}
```

Success response:

```json
{
  "message": "OTP verified successfully",
  "token": "<jwt>",
  "seller": {
    "user_id": "UR-...",
    "shop_id": "SHP_...",
    "seller_id": "USR-...",
    "fullName": "John Doe",
    "dateOfBirth": null,
    "email": "john@example.com",
    "phone": "+1234567890",
    "email_verified": true,
    "phone_verified": true,
    "shop_status": "active",
    "spaceName": "My Awesome Store",
    "space_type": "goods",
    "categories": ["individual_retail"],
    "subcategories": ["fashion"],
    "business_info": {
      "business_name": "My Awesome Store",
      "description": null,
      "business_email": "john@example.com",
      "business_phone": "+1234567890"
    }
  }
}
```

Also possible message when both OTPs are verified together:

```json
{
  "message": "Email and phone OTP verified successfully",
  "token": "<jwt>",
  "seller": { "...": "same shape as above" }
}
```

## 5) Login Request Payload

Endpoint:
- `POST /api/auth/login`

Frontend sends exactly:

```json
{
  "emailOrPhone": "john@example.com",
  "password": "StrongPass@123"
}
```

`emailOrPhone` can be either email or phone number.

## 6) Login Responses

### 6.1 Success (200)

Returned by `authService.loginSeller`.

```json
{
  "token": "<jwt>",
  "seller": {
    "user_id": "UR-...",
    "shop_id": "SHP_...",
    "seller_id": "USR-...",
    "fullName": "John Doe",
    "dateOfBirth": null,
    "email": "john@example.com",
    "phone": "+1234567890",
    "email_verified": true,
    "phone_verified": true,
    "shop_status": "active",
    "spaceName": "My Awesome Store",
    "space_type": "goods",
    "categories": ["individual_retail"],
    "subcategories": ["fashion"],
    "business_info": {
      "business_name": "My Awesome Store",
      "description": null,
      "business_email": "john@example.com",
      "business_phone": "+1234567890"
    }
  }
}
```

### 6.2 Validation Error (400)

```json
{
  "message": "Validation failed",
  "errors": [
    {
      "path": "emailOrPhone",
      "message": "String must contain at least 1 character(s)"
    }
  ]
}
```

### 6.3 Authentication / Data Errors

`401 Unauthorized`

```json
{
  "message": "Invalid credentials"
}
```

`404 Not Found`

```json
{
  "message": "Shop not found for this account"
}
```

`500 Internal Server Error`

```json
{
  "message": "Internal server error"
}
```

## 7) Data Saved to DB at Registration Time

When `POST /api/auth/register` succeeds, writes happen in:
- PostgreSQL `seller_users`
- PostgreSQL `seller_shops`
- MongoDB `OtpCode`

### PostgreSQL: seller_users inserted columns
- user_id
- seller_id
- full_name
- email
- phone
- password_hash (bcrypt hash, not plain password)
- email_verified (false)
- phone_verified (false if phone provided, true if phone omitted)

### PostgreSQL: seller_shops inserted columns
- shop_id
- user_id
- seller_id
- space_name
- space_type
- categories (JSONB array)
- subcategories (JSONB array)
- business_email
- business_phone

### MongoDB: OtpCode documents
- Always 1 document for email OTP (`purpose: registration_email`)
- Plus 1 document for phone OTP if phone exists (`purpose: registration_phone`)

Each OTP document stores:
- identifier
- purpose
- otp
- metadata (includes userId)
- expiresAt
- consumed
- createdAt / updatedAt

## 8) Quick Summary

- Registration payload uses `categories` and `subcategories` arrays (not `category`/`subcategory`).
- Login payload uses only `emailOrPhone` and `password`.
- Success login and success OTP verification both return `token` + `seller`.
- Registration success returns `ids` + `otp` metadata.
- Validation errors use `{ message, errors: [{ path, message }] }` format.
