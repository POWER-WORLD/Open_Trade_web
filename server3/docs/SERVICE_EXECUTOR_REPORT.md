# Delivery and Service Executor Registration Report

Date: 2026-05-13

Purpose
- This report explains how delivery agent and service executor registration works across `deliver3` and `server3`, what happens in the frontend, what happens in the backend, and where the data is stored.

Executive summary
- `deliver3` is the public onboarding and employee-login frontend.
- `server3` is the API backend.
- Registration submissions currently do not create PostgreSQL rows. They are stored in memory inside `server3/src/modules/applications/application.service.ts`.
- Real operational access happens only after approval, when the admin provisions rows in `delivery_agents` or `service_operators` and hashes the password.
- Delivery agents and service executors share the same pattern: submit an application, track status, receive approval, then log in with an employee ID and password.

High-level flow
1. The user opens `deliver3` at `/` or `/login`.
2. The public entry page lets the user choose `delivery-agent` or `service-executor`.
3. The selected form collects profile data plus uploads.
4. The frontend POSTs the application to `server3`.
5. `server3` validates the payload and stores the application in memory.
6. The user can track status with the application number, phone, or email.
7. After approval, the admin creates a database account in PostgreSQL.
8. The user logs in through the employee login form and receives a JWT.
9. The frontend stores the session cookies and redirects to the delivery or executor dashboard.

Frontend registration flow
- The main page is `deliver3/src/components/application/PublicEntryPage.tsx` and is exported by both `deliver3/src/app/page.tsx` and `deliver3/src/app/(auth)/login/page.tsx`.
- The page has three modes: `login`, `register`, and `track`.
- Role selection happens through `deliver3/src/components/application/RoleSelectionCard.tsx` and the role options in `deliver3/src/features/applications/roles.ts`.
- Delivery registration uses `deliver3/src/components/application/DeliveryAgentApplicationForm.tsx`.
- Service executor registration uses `deliver3/src/components/application/ServiceExecutorApplicationForm.tsx`.
- Draft form data is saved in `localStorage` under `openatrade-application-drafts`.
- Uploaded files are converted into a manifest in `deliver3/src/services/applications.ts` before submission.

Frontend request payloads
- Delivery agent submission sends `POST /applications/delivery-agent` with base profile fields plus:
  - `previousDeliveryExperience`
  - `preferredDeliveryZones`
  - `languagePreferences`
  - `vehicleType`
  - `vehicleNumber`
  - `uploads`
- Service executor submission sends `POST /applications/service-executor` with base profile fields plus:
  - `skills`
  - `yearsOfExperience`
  - `certifications`
  - `serviceCategories`
  - `preferredWorkingZones`
  - `previousCompanyDetails`
  - `portfolioNote`
  - `uploads`
- Status tracking sends `GET /applications/status?applicationNumber=...` or `GET /applications/status?identifier=...`.

Backend application routes
- `server3/src/app.ts` mounts the application router at `/api/applications`.
- `server3/src/modules/applications/application.routes.ts` exposes:
  - `POST /api/applications/delivery-agent`
  - `POST /api/applications/service-executor`
  - `GET /api/applications/status`
- `server3/src/modules/applications/application.controller.ts` parses the body/query with Zod and calls the service layer.
- `server3/src/modules/applications/application.service.ts` creates the application record, builds a status log, and returns the response.

Backend registration behavior
- The application service keeps separate in-memory maps for delivery and service executor applications.
- Application numbers are generated as:
  - `DLV-YYYYMMDD-0001` for delivery agents
  - `EXE-YYYYMMDD-0001` for service executors
- Duplicate checks are done across both in-memory collections using email and phone.
- Required upload types are validated by role:
  - Delivery: `profile_photo`, `government_id`, `driving_license`
  - Service executor: `profile_photo`, `government_id`, `certification`, `portfolio`
- Only `image/*` and `application/pdf` uploads are accepted.
- The service returns a status timeline with `pending` and the current application state.

Important limitation
- There are no application tables in `server3/scripts/init.sql`.
- That means the application records are not persisted in PostgreSQL yet.
- If the backend restarts, the pending application data in memory is lost.

Database-backed access after approval
- Real login uses PostgreSQL tables, not the application maps.
- Delivery agent accounts live in `delivery_agents`.
- Service executor accounts live in `service_operators`.
- Both tables require:
  - a unique employee identifier (`agent_id` or `operator_id`)
  - a unique email
  - a phone number
  - a bcrypt `password_hash`
  - a `status` value, usually `active`
- Seed data is created in `server3/scripts/seed-demo.js`.

Login routes and behavior
- Public employee login on the frontend goes through `deliver3/src/components/application/LoginCard.tsx` and `deliver3/src/services/applications.ts`.
- That frontend currently calls `POST /auth/login` through its API base URL.
- The backend login controller in `server3/src/modules/auth/auth.controller.ts` is role-aware and issues a JWT.
- `server3/src/modules/auth/auth.service.ts` looks up delivery agents in `delivery_agents` and service executors in `service_operators`.
- The backend enforces `active` status before allowing login.
- The JWT payload includes the normalized role and the database employee identifier.

Backend auth routes
- `server3/src/app.ts` mounts:
  - `POST /api/auth/login`
  - `GET /api/auth/me`
  - `POST /api/delivery/login`
  - `POST /api/executor/login`
- The delivery login route is implemented in `server3/src/modules/delivery/delivery.controller.ts`.
- The executor login route is implemented in `server3/src/modules/serviceExecutor/serviceExecutor.controller.ts`.
- All three login entry points ultimately use the same authentication service and the same PostgreSQL credential tables.

Role mapping
- Frontend role `delivery-agent` maps to backend role `delivery_person`.
- Frontend role `service-executor` maps to backend role `service_operator`.
- After login, `deliver3/src/lib/session.ts` stores the session token and role in cookies.
- `deliver3/middleware.ts` redirects authenticated users to `/delivery/dashboard` or `/executor/dashboard`.

Post-approval operational routes
Delivery API surface in `server3/src/modules/delivery/delivery.routes.ts`
- `GET /api/delivery/dashboard`
- `GET /api/delivery/orders`
- `GET /api/delivery/orders/:id`
- `PATCH /api/delivery/orders/:id/status`
- `POST /api/delivery/orders/:id/proof`
- `POST /api/delivery/location/update`
- `GET /api/delivery/notifications`
- `GET /api/delivery/earnings`
- `GET /api/delivery/performance`

Service executor API surface in `server3/src/modules/serviceExecutor/serviceExecutor.routes.ts`
- `GET /api/executor/dashboard`
- `GET /api/executor/bookings`
- `GET /api/executor/bookings/:id`
- `PATCH /api/executor/bookings/:id/status`
- `POST /api/executor/bookings/:id/proof`
- `POST /api/executor/location/update`
- `GET /api/executor/notifications`
- `GET /api/executor/earnings`
- `GET /api/executor/performance`

Database tables used by the operational routes
- `orders` stores delivery work items.
- `bookings` stores service work items.
- `delivery_status_logs`, `delivery_locations`, `delivery_notifications`, `delivery_cod_records`, `delivery_earnings`, and `delivery_proofs` support delivery operations.
- `service_status_logs`, `service_locations`, `service_notifications`, `service_proofs`, `service_work_sessions`, and `service_executor_earnings` support service execution.
- `assigned_delivery_agent_id` and `assigned_executor_id` are the foreign keys that bind work to a specific logged-in employee.

Current status assessment
- The frontend registration journey is complete enough for public onboarding and draft persistence.
- The backend registration journey is only partially complete because application submissions are in memory rather than in PostgreSQL.
- The approval-to-login journey is implemented through the credential tables and JWT auth.
- The biggest gap is persistence for applications and an admin review screen that would move an applicant from `pending` or `approved` into a real database-backed employee account.

Suggested verification steps
1. Open `deliver3` and submit one delivery-agent and one service-executor application.
2. Confirm `server3` returns application numbers and status logs.
3. Restart `server3` and verify the submitted applications disappear, proving the current in-memory behavior.
4. Seed PostgreSQL with one row in `delivery_agents` and one row in `service_operators`.
5. Log in as each role and confirm the dashboard redirect works.

Referenced files
- [server3/src/app.ts](server3/src/app.ts)
- [server3/src/modules/applications/application.routes.ts](server3/src/modules/applications/application.routes.ts)
- [server3/src/modules/applications/application.service.ts](server3/src/modules/applications/application.service.ts)
- [server3/src/modules/auth/auth.service.ts](server3/src/modules/auth/auth.service.ts)
- [server3/scripts/init.sql](server3/scripts/init.sql)
- [server3/scripts/seed-demo.js](server3/scripts/seed-demo.js)
- [deliver3/src/components/application/PublicEntryPage.tsx](deliver3/src/components/application/PublicEntryPage.tsx)
- [deliver3/src/components/application/DeliveryAgentApplicationForm.tsx](deliver3/src/components/application/DeliveryAgentApplicationForm.tsx)
- [deliver3/src/components/application/ServiceExecutorApplicationForm.tsx](deliver3/src/components/application/ServiceExecutorApplicationForm.tsx)
- [deliver3/src/services/applications.ts](deliver3/src/services/applications.ts)
- [deliver3/middleware.ts](deliver3/middleware.ts)

If you want, I can also turn this into a shorter admin handoff note or a diagrammed flow for the registration and approval path.
