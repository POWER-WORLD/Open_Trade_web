# server3 - Delivery and Service Completion API

This service powers delivery agents and service operators for order delivery and booking completion.

## Setup

1. Copy .env.example to .env and update values.
2. Apply database migrations in scripts/init.sql to your PostgreSQL database.
3. Install dependencies:
   - npm install
4. Start dev server:
   - npm run dev
5. Start without watch:
   - npm run start

## Health Check

- GET /health

## Auth

- POST /api/operator/login

## Delivery

- GET /api/delivery/orders/:agent_id
- PATCH /api/delivery/order/:id/status

## Service Operators

- GET /api/operator/bookings/:operator_id
- PATCH /api/operator/booking/:id/status
