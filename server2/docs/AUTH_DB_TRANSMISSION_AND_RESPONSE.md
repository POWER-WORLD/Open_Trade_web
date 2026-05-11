# Auth Database Transmission and Response Reference

This document covers request payloads, database transmission, and all response types for:
- Registration: `POST /api/auth/signup`
- Login: `POST /api/auth/login`

## Base API Format

Base route: `/api/auth`

Default success envelope:

```json
{
  "success": true,
  "message": "...",
  "data": {},
  "error": null
}
```

Default error envelope:

```json
{
  "success": false,
  "message": "...",
  "data": null,
  "error": {}
}
```

## 1) Registration (Signup)

Endpoint: `POST /api/auth/signup`

### Request Payload

```json
{
  "full_name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+15551234567",
  "password": "StrongPass@123"
}
```

### Validation Rules

- `full_name`: string, trimmed, min 2, max 120
- `email`: valid email, lowercased during parsing
- `phone`: international format regex `^\+?[1-9]\d{9,14}$`
- `password`: 8-128 chars, at least one uppercase, one lowercase, one number, one special char

---

### Database Transmission (Signup)

1. Read check for existing user:
- Query by email (case-insensitive) OR phone in `buyer_users`

2. If duplicate exists:
- Stop flow and return `409` (no insert)

3. If unique:
- Hash password using bcrypt
- Generate unique `user_id` and `buyer_id`
- Insert new row in `buyer_users`

Inserted DB fields:
- `user_id`
- `buyer_id`
- `full_name`
- `email` (lowercased)
- `phone`
- `password` (hashed)
- `email_verified=false`
- `phone_verified=false`
- `created_at` (DB default)
- `updated_at` (DB managed)

No token is issued by signup endpoint.

---

### Signup Responses (All)

#### Success - 201

```json
{
  "success": true,
  "message": "Signup successful.",
  "data": {
    "user": {
      "user_id": "URXXXXXXXXXXXXXX",
      "buyer_id": "UBRXXXXXXXXXXXXXX",
      "full_name": "Jane Doe",
      "email": "jane@example.com",
      "phone": "+15551234567",
      "email_verified": false,
      "phone_verified": false,
      "created_at": "2026-04-10T10:00:00.000Z",
      "updated_at": "2026-04-10T10:00:00.000Z"
    }
  },
  "error": null
}
```

#### Validation Error - 400

```json
{
  "success": false,
  "message": "Validation failed.",
  "data": null,
  "error": [
    {
      "path": "phone",
      "message": "Phone must be in a valid international format."
    }
  ]
}
```

#### Duplicate (Service Check) - 409

```json
{
  "success": false,
  "message": "A user with this email already exists.",
  "data": null,
  "error": null
}
```

Possible variant:
- `A user with this phone already exists.`

#### Duplicate (DB Constraint) - 409

```json
{
  "success": false,
  "message": "Conflict: duplicate resource.",
  "data": null,
  "error": {
    "code": "P2002",
    "target": ["email"]
  }
}
```

#### Database/Server Error - 500

```json
{
  "success": false,
  "message": "Database operation failed.",
  "data": null,
  "error": {
    "code": "...",
    "meta": {}
  }
}
```

or

```json
{
  "success": false,
  "message": "Internal server error.",
  "data": null,
  "error": null
}
```

## 2) Login

Endpoint: `POST /api/auth/login`

### Request Payload Options

Use exactly one identifier method + password.

#### Option A: Email Login

```json
{
  "email": "jane@example.com",
  "password": "StrongPass@123"
}
```

#### Option B: Phone Login

```json
{
  "phone": "+15551234567",
  "password": "StrongPass@123"
}
```

#### Option C: Identifier Login

```json
{
  "identifier": "jane@example.com",
  "password": "StrongPass@123"
}
```

### Validation Rules

- `password`: string, min 8, max 128
- At least one of `email`, `phone`, or `identifier` must be provided
- `email` is lowercased during parsing
- `phone` format regex `^\+?[1-9]\d{9,14}$`

---

### Database Transmission (Login)

1. User lookup:
- If `email` present: find by email (case-insensitive)
- Else if `phone` present: find by phone
- Else if `identifier` present: if contains `@`, lookup as email; otherwise as phone

2. If user missing:
- Return `401 Invalid credentials.`

3. If user found:
- Compare input password with stored hashed password (bcrypt)

4. If password mismatch:
- Return `401 Invalid credentials.`

5. If match:
- Generate access token and refresh token
- Return user profile + tokens

Login does not write user profile data into DB.

---

### Login Responses (All)

#### Success - 200

```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "token": "<access_token>",
    "refresh_token": "<refresh_token>",
    "token_type": "Bearer",
    "expires_in": "1d",
    "user": {
      "user_id": "URXXXXXXXXXXXXXX",
      "buyer_id": "UBRXXXXXXXXXXXXXX",
      "full_name": "Jane Doe",
      "email": "jane@example.com",
      "phone": "+15551234567",
      "email_verified": false,
      "phone_verified": false,
      "created_at": "2026-04-10T10:00:00.000Z",
      "updated_at": "2026-04-10T10:00:00.000Z"
    }
  },
  "error": null
}
```

#### Validation Error - 400

```json
{
  "success": false,
  "message": "Validation failed.",
  "data": null,
  "error": [
    {
      "path": "identifier",
      "message": "Provide email or phone for login."
    }
  ]
}
```

#### Invalid Credentials - 401

```json
{
  "success": false,
  "message": "Invalid credentials.",
  "data": null,
  "error": null
}
```

#### Rate Limit - 429

Applied on `/login` route when attempts exceed threshold.

```json
{
  "success": false,
  "message": "Too many login attempts. Please try again in 15 minutes.",
  "data": null,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED"
  }
}
```

#### Server Error - 500

```json
{
  "success": false,
  "message": "Internal server error.",
  "data": null,
  "error": null
}
```

## Quick Status Matrix

### Signup
- `201` success
- `400` validation failed
- `409` duplicate email/phone (service or DB constraint)
- `500` database/internal error

### Login
- `200` success
- `400` validation failed
- `401` invalid credentials
- `429` rate limit exceeded
- `500` internal error
