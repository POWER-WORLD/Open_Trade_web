# Delivery and Service Executor Report

Date: 2026-05-12

Purpose
- This report explains how `deliver3` and `server3` work together for delivery agents and service executors, and what the admin must create in the database so both roles can sign in with an ID and password.

Executive Summary
- `deliver3` is the role-based frontend.
- `server3` is the API backend and authentication source of truth.
- Delivery agents are authenticated from the `delivery_agents` table.
- Service executors are authenticated from the `service_operators` table.
- Both roles use the same login pattern: employee ID or email plus password.
- Passwords are stored only as hashes, so the admin must create hashed passwords before inserting accounts.

How the system works

1. Frontend role selection
- In `deliver3`, the login flow maps UI roles to backend roles.
- `delivery-agent` calls `/api/delivery/login`.
- `service-executor` calls `/api/executor/login`.
- After login, the frontend stores the returned token and a role-tagged session profile.

2. Backend authentication
- `server3` receives the login request and validates it in the auth module.
- The backend accepts `employee_id` or `email` as the identifier.
- For delivery agents, the backend queries `delivery_agents` by `agent_id` or email.
- For service executors, the backend queries `service_operators` by `operator_id` or email.
- The backend checks that the account status is `active` and compares the submitted password with the stored bcrypt hash.
- On success, `server3` returns a JWT plus the employee ID, name, and email.

3. Role-based access after login
- `deliver3` uses the returned role to open the correct shell and navigation.
- Delivery users see delivery operations.
- Service executors see service execution operations.
- The UI role names are mapped to API role names as follows:
  - `delivery-agent` -> `delivery_person`
  - `service-executor` -> `service_operator`

Backend structure
- `server3/src/app.ts` mounts the two operational APIs at `/api/delivery` and `/api/executor`.
- The shared auth module issues tokens and enforces the active/inactive account check.
- Delivery endpoints use `delivery_agents` and delivery order tables.
- Executor endpoints use `service_operators` and booking/service tables.

What the admin must create

1. Delivery agent account
- Insert one row into `delivery_agents`.
- Required fields:
  - `agent_id` as the login ID
  - `name`
  - `email`
  - `phone`
  - `password_hash`
  - `status` set to `active`
- The admin should hash the password with bcrypt before saving it.

2. Service executor account
- Insert one row into `service_operators`.
- Required fields:
  - `operator_id` as the login ID
  - `name`
  - `email`
  - `phone`
  - `password_hash`
  - `status` set to `active`
- The admin should hash the password with bcrypt before saving it.

3. Login rule the admin should communicate
- Delivery staff log in with `agent_id` or email plus password.
- Service executors log in with `operator_id` or email plus password.
- If the account is not `active`, login is blocked.

Example provisioning SQL
```sql
INSERT INTO delivery_agents (agent_id, name, email, phone, password_hash, status)
VALUES ('DLV-1001', 'Aman Verma', 'aman@example.com', '9999990001', '<bcrypt-hash>', 'active');

INSERT INTO service_operators (operator_id, name, email, phone, password_hash, status)
VALUES ('SRV-2001', 'Neha Shah', 'neha@example.com', '9999990002', '<bcrypt-hash>', 'active');
```

Frontend flow in deliver3
- `deliver3/src/services/auth.ts` routes logins to the correct backend endpoint and normalizes the returned role into the app session.
- `deliver3/src/features/auth/roles.ts` converts frontend roles to API roles and back.
- `deliver3/src/app/(service-executor)/executor/layout.tsx` wraps the service executor area in the shared app shell with the correct navigation.
- The service-executor UI already expects service operations data and session state.

Service executor API surface
- `GET /api/executor/dashboard`
- `GET /api/executor/bookings`
- `GET /api/executor/bookings/:id`
- `PATCH /api/executor/bookings/:id/status`
- `POST /api/executor/bookings/:id/proof`
- `POST /api/executor/location/update`
- `GET /api/executor/notifications`
- `GET /api/executor/earnings`
- `GET /api/executor/performance`

Delivery API surface
- `GET /api/delivery/dashboard`
- `GET /api/delivery/orders`
- `GET /api/delivery/orders/:id`
- `PATCH /api/delivery/orders/:id/status`
- `POST /api/delivery/orders/:id/proof`
- `POST /api/delivery/location/update`
- `GET /api/delivery/notifications`
- `GET /api/delivery/earnings`
- `GET /api/delivery/performance`

Database notes
- `delivery_agents` is the credential store for delivery personnel.
- `service_operators` is the credential store for service executors.
- Both tables use unique employee IDs, unique emails, and hashed passwords.
- The main booking and order tables carry the operational status fields used by the two roles.

Current status
- The authentication and routing model is already aligned between frontend and backend.
- The remaining operational requirement for the admin is to provision valid account rows in the correct table for each role.
- There is no separate admin user-management screen in this repository yet, so account creation is currently a database/admin-side operation.

Local verification
1. Apply the schema in `server3/scripts/init.sql`.
2. Start `server3`.
3. Start `deliver3`.
4. Create one delivery agent and one service executor record with bcrypt-hashed passwords.
5. Sign in to confirm each role receives the correct token and role-specific UI.

Files referenced
- `server3/scripts/init.sql`
- `server3/src/app.ts`
- `server3/src/modules/auth/auth.service.ts`
- `server3/src/modules/auth/auth.controller.ts`
- `deliver3/src/services/auth.ts`
- `deliver3/src/features/auth/roles.ts`
- `deliver3/src/app/(service-executor)/executor/layout.tsx`

If you want, I can also turn this into a separate admin SOP with step-by-step SQL and sample bcrypt generation instructions.
