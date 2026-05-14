# server3 - Delivery and Service Completion API

This service powers delivery agents and service executors for order delivery and booking completion.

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

## Delivery Auth

- POST /api/delivery/login

## Service Executor Auth

- POST /api/executor/login

## Delivery

- GET /api/delivery/dashboard
- GET /api/delivery/orders
- GET /api/delivery/orders/:id
- PATCH /api/delivery/orders/:id/status
- POST /api/delivery/orders/:id/proof
- POST /api/delivery/location/update
- GET /api/delivery/notifications
- GET /api/delivery/earnings
- GET /api/delivery/performance
- GET /api/delivery/orders/:agent_id (legacy)

## Service Executor

- GET /api/executor/dashboard
- GET /api/executor/bookings
- GET /api/executor/bookings/:id
- PATCH /api/executor/bookings/:id/status
- POST /api/executor/bookings/:id/proof
- POST /api/executor/location/update
- GET /api/executor/notifications
- GET /api/executor/earnings
- GET /api/executor/performance
- GET /api/executor/bookings/:executor_id (legacy)

## Admin Workforce Relay

- POST /api/applications/delivery-agent
- POST /api/applications/service-executor
- GET /api/applications/status
