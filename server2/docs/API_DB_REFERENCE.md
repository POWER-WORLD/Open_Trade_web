# server2 API and Database Reference

## Service Overview

- Service name: server2
- Purpose: Buyer authentication backend (signup and login)
- Base API path: /api
- Health endpoint: GET /health

## Database Information

- Database engine: PostgreSQL (Neon)
- Database name: neondb
- Source: parsed from current DATABASE_URL in .env
- Table used for auth: buyer_users
- Default schema: public

## Table: buyer_users

### Columns

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| id | BIGSERIAL | No | auto | Primary key |
| user_id | VARCHAR(16) | No | - | Unique, format: UR-XXXXXX-XXXXXX |
| buyer_id | VARCHAR(17) | No | - | Unique, format: UBR-XXXXXX-XXXXXX |
| full_name | VARCHAR(120) | No | - | Buyer full name |
| email | VARCHAR(255) | No | - | Stored lowercased |
| phone | VARCHAR(20) | No | - | International format |
| password | VARCHAR(255) | No | - | Hashed password only |
| email_verified | BOOLEAN | No | FALSE | Optional enhancement flag |
| phone_verified | BOOLEAN | No | FALSE | Optional enhancement flag |
| created_at | TIMESTAMPTZ | No | NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | No | NOW() | Auto-updated via trigger |

### Constraints

- Primary key: id
- Check constraint on user_id:
  - ^UR-[0-9]{6}-[A-Z0-9]{6}$
- Check constraint on buyer_id:
  - ^UBR-[0-9]{6}-[A-Z0-9]{6}$

### Indexes

- uq_buyer_users_user_id on user_id (UNIQUE)
- uq_buyer_users_buyer_id on buyer_id (UNIQUE)
- uq_buyer_users_email_lower on LOWER(email) (UNIQUE)
- uq_buyer_users_phone on phone (UNIQUE)

### Trigger

- Trigger name: trg_buyer_users_updated_at
- Function: set_timestamp_updated_at
- Behavior: sets updated_at = NOW() on every update

## ID Generation Rules

- user_id pattern: UR-<6 digits>-<6 uppercase alphanumeric>
- buyer_id pattern: UBR-<6 digits>-<6 uppercase alphanumeric>
- Collision handling:
  - App checks existing IDs before insert
  - Retries ID generation on unique conflict

## API Endpoints

## 1) Health Check

- Method: GET
- URL: /health
- Success response:

```json
{
  "success": true,
  "message": "server2 is running."
}
```

## 2) Signup

- Method: POST
- URL: /api/auth/signup
- Request body:

```json
{
  "full_name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+15551234567",
  "password": "StrongPass@123"
}
```

- Validation rules:
  - full_name: 2 to 120 chars
  - email: valid email (lowercased)
  - phone: E.164-like regex: ^\+?[1-9]\d{9,14}$
  - password: 8 to 128 chars, must contain upper, lower, number, special

- Success response (201):

```json
{
  "success": true,
  "message": "Signup successful.",
  "data": {
    "user": {
      "user_id": "UR-123456-ABC123",
      "buyer_id": "UBR-654321-ZX91LM",
      "full_name": "Jane Doe",
      "email": "jane@example.com",
      "phone": "+15551234567",
      "email_verified": false,
      "phone_verified": false,
      "created_at": "2026-04-09T10:00:00.000Z",
      "updated_at": "2026-04-09T10:00:00.000Z"
    }
  }
}
```

## 3) Login

- Method: POST
- URL: /api/auth/login
- Rate limit: 5 attempts per 15 minutes

- Request body (any one of identifier, email, phone is accepted):

```json
{
  "identifier": "jane@example.com",
  "password": "StrongPass@123"
}
```

or

```json
{
  "email": "jane@example.com",
  "password": "StrongPass@123"
}
```

or

```json
{
  "phone": "+15551234567",
  "password": "StrongPass@123"
}
```

- Success response (200):

```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "token": "<JWT>",
    "token_type": "Bearer",
    "expires_in": "1d",
    "user": {
      "user_id": "UR-123456-ABC123",
      "buyer_id": "UBR-654321-ZX91LM",
      "full_name": "Jane Doe",
      "email": "jane@example.com",
      "phone": "+15551234567",
      "email_verified": false,
      "phone_verified": false,
      "created_at": "2026-04-09T10:00:00.000Z",
      "updated_at": "2026-04-09T10:00:00.000Z"
    }
  }
}
```

## JWT Claims

Issued token includes:

- sub: custom user_id (UR format)
- user_id: custom UR id
- buyer_id: custom UBR id
- role: buyer
- issuer: server2-auth
- audience: buyer-app
- expiration: from JWT_EXPIRES_IN

## Security and Validation Notes

- Passwords are hashed (bcrypt) before storing
- SQL is parameterized (no string concatenated SQL inputs)
- Password is never returned in API responses
- Validation middleware returns 400 with detailed field-level messages
- Login endpoint includes brute-force rate limiting

## Error Response Shape

Standard error shape:

```json
{
  "success": false,
  "message": "Error message",
  "details": []
}
```

In development mode, stack may be included in error responses.
