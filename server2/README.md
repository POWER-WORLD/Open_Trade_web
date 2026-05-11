# server2 - TypeScript Auth Backend

Production-grade buyer authentication backend built with Node.js, TypeScript, Express, Prisma, Neon PostgreSQL, Zod, bcrypt, JWT, and Pino logging.

## Stack

- Node.js + TypeScript (strict mode)
- Express.js
- Prisma ORM
- PostgreSQL (Neon)
- JWT authentication
- bcrypt password hashing
- Zod validation
- Pino request logging

## Architecture

src/
modules/auth/
  auth.controller.ts
  auth.service.ts
  auth.repository.ts
  auth.schema.ts
  auth.routes.ts

config/
  db.ts
  env.ts
  logger.ts

utils/
  idGenerator.ts
  hash.ts
  token.ts
  response.ts
  appError.ts

middlewares/
  auth.middleware.ts
  error.middleware.ts

app.ts
server.ts

## Environment

Use .env.example as a template.

Required keys:

- PORT=3001
- DATABASE_URL=your_neon_url
- JWT_SECRET=your_secret

Optional keys:

- JWT_EXPIRES_IN=1d
- JWT_REFRESH_SECRET=another_secret
- JWT_REFRESH_EXPIRES_IN=7d
- BCRYPT_SALT_ROUNDS=12
- CORS_ORIGIN=http://localhost:3000,http://127.0.0.1:3000

## Prisma Model

Model BuyerUser maps to buyer_users with:

- id (PK)
- user_id (unique)
- buyer_id (unique)
- full_name
- email (unique)
- phone (unique)
- password
- created_at
- updated_at

Indexes:

- idx_buyer_users_email
- idx_buyer_users_phone

## Setup

1. Install dependencies

```bash
npm install
```

2. Generate Prisma client

```bash
npm run prisma:generate
```

3. Push schema to Neon

```bash
npm run prisma:push
```

4. Start development server

```bash
npm run dev
```

Server runs at http://localhost:3001

## API

Base: /api/auth

### POST /signup

Body:

```json
{
  "full_name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+15551234567",
  "password": "StrongPass@123"
}
```

### POST /login

Body (email login):

```json
{
  "email": "jane@example.com",
  "password": "StrongPass@123"
}
```

Body (phone login):

```json
{
  "phone": "+15551234567",
  "password": "StrongPass@123"
}
```

### POST /refresh-token

Body:

```json
{
  "refresh_token": "<jwt_refresh_token>"
}
```

## Response Envelope

All endpoints follow:

```json
{
  "success": true,
  "message": "",
  "data": {},
  "error": null
}
```

or

```json
{
  "success": false,
  "message": "",
  "data": null,
  "error": {}
}
```

## Security

- Helmet enabled
- CORS enabled
- Login rate limiting enabled
- bcrypt salted hashing
- JWT access/refresh tokens
- No password returned in API responses

## Quality

- Strict TypeScript
- ESLint + Prettier
- Prisma typed client
- Structured Pino logs

## Docker

Build and run:

```bash
docker build -t server2-auth .
docker run --env-file .env -p 3001:3001 server2-auth
```
