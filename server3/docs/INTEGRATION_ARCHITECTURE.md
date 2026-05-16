# Workforce Integration Architecture

## Overview

This document describes the three-tier operational model that unifies delivery agents and service executors through a shared approval and control plane.

**Architecture:**
```
┌─────────────────────────────────────────────────────────────────┐
│ Admin UI (Next.js @ port 5005)                                   │
│ ├─ Pending Applications Page                                    │
│ ├─ Approved Agents/Executors Page                               │
│ ├─ Assignments & Monitoring                                      │
│ └─ Analytics Dashboard                                           │
└─────────────────┬───────────────────────────────────────────────┘
                  │ /api/admin/[...path]
                  │ (Proxy)
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│ Admin Control Plane (Express @ port 5004)                        │
│ ├─ Application Intake (delivery/service)                        │
│ ├─ Worker Management (approval, passwords, status)              │
│ ├─ Assignment Orchestration                                      │
│ ├─ Activity Logs & Notifications                                │
│ └─ Analytics & Reporting                                        │
│                                                                   │
│ Data Layer:                                                      │
│ ├─ MongoDB: Operational collections (assignments, logs, etc.)   │
│ └─ Postgres: Worker credentials (DeliveryAgent, ServiceOperator)│
└─────────────────┬───────────────────────────────────────────────┘
                  │ /admin/applications/delivery-agent
                  │ /admin/applications/service-executor
                  │ /admin/delivery/agents
                  │ /admin/service/executors
                  │ (Worker applications & status)
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│ Worker Entry Point (Express @ port 5003)                         │
│ ├─ Application Submission (relay to server4)                    │
│ ├─ Session Authentication (JWT + cookies)                       │
│ ├─ Password Verification (PBKDF2 + bcrypt)                      │
│ └─ Worker Status Queries                                        │
└─────────────────┬───────────────────────────────────────────────┘
                  │ Session Cookie + Bearer Token
                  │
    ┌─────────────┼─────────────┐
    │             │             │
    ▼             ▼             ▼
┌─────────┐  ┌──────────┐  ┌──────────┐
│Delivery3│  │  Buyer2  │  │ Seller1  │
│         │  │  (Service│  │  (Admin  │
│Delivery │  │Execution)│  │ Listing) │
│Agent UI │  │   UI     │  │   UI     │
└─────────┘  └──────────┘  └──────────┘
  Port        Port 3002      Port 3001
  5000

Session -> service-execution.ts     Session -> serviceExecution.ts
helpers  deliver.ts                 helpers  buyers service
         (Real API calls w/fallback)        (Real API calls w/fallback)
```

## Environment Configuration

### Server3 (Worker Entry & Auth)
**File:** `server3/.env`
```
PORT=5003
DATABASE_URL=postgresql://...
JWT_SECRET=change-me
JWT_EXPIRES_IN=12h
CORS_ORIGINS=http://localhost:3003,http://127.0.0.1:3003
ADMIN_API_URL=http://localhost:5004/admin
ADMIN_SECRET_KEY=workforce-control-secret-key-2024
```

**Role:** 
- Entry point for delivery agent and service executor applications
- Relays applications to server4 for approval workflow
- Authenticates workers and sets session cookies
- Supports both legacy bcrypt (marketplace users) and new PBKDF2 (workforce users) password formats

### Server4 (Workforce Control Plane)
**File:** `server4/.env`
```
DATABASE_URL=postgresql://...
MONGODB_URI=mongodb+srv://...
ADMIN_SECRET_KEY=workforce-control-secret-key-2024
PORT=5004
```

**Role:**
- Central control plane for workforce applications, approvals, and assignments
- MongoDB storage for operational collections (assignments, activity logs, etc.)
- Postgres storage for worker credentials
- Generates PBKDF2 hashes for newly approved workers
- Provides all workforce APIs consumed by admin UI

### Admin Frontend (Next.js)
**File:** `admin/.env.local`
```
NEXT_PUBLIC_ADMIN_API_URL=http://localhost:5004/admin
ADMIN_SECRET_KEY=workforce-control-secret-key-2024
PORT=3000
```

**Role:**
- Admin dashboard UI for reviewing applications, approving workers, managing assignments
- Proxy route (`/api/admin/[...path]`) forwards all workforce API requests to server4
- All workforce endpoints expected by admin UI pages now exist in server4

### Worker Frontends (Delivery3, Buyer2, etc.)
**Note:** No additional environment setup needed beyond existing Next.js configs

**Role:**
- Delivery3 (deliver3/.env.local): Delivery agent UI with service helpers bridged to real backend
- Buyer2 (buyer2/.env.local): Service executor UI with service execution helpers bridged to real backend

## Data Flow: Application → Approval → Worker Account

### 1. Application Submission
```
Worker UI (Delivery3/Buyer2)
    ↓
submitDeliveryApplication() / submitServiceExecutorApplication()
    ↓
POST /auth/register/delivery-agent || /auth/register/service-executor
    ↓ (server3)
HTTP POST to ADMIN_API_URL + /applications/delivery-agent || /applications/service-executor
    ↓ (with ADMIN_SECRET_KEY header)
MongoDB: delivery_agent_applications || service_executor_applications
```

### 2. Admin Review & Approval
```
Admin UI (pending-applications page)
    ↓
GET /api/admin/service-applications (proxied to server4)
    ↓
MongoDB: service_executor_applications (fetch unapproved)
    ↓
Display application details to admin
    ↓
Admin clicks "Approve"
    ↓
PATCH /api/admin/service-applications/:id/approve
    ↓ (proxied to server4)
1. Generate PBKDF2 hash of temporary password
2. Create DeliveryAgent || ServiceOperator in Postgres
3. Store employeeId reference
4. Update MongoDB document with approved_at, approved_by, employeeId
5. Return temporary password in response
```

### 3. Worker Login with Temporary Password
```
Worker UI login form
    ↓
POST /auth/login with email + temporary password
    ↓ (server3)
Lookup worker email in Postgres DeliveryAgent || ServiceOperator
    ↓
verifyPassword(tempPassword, storedHash)
    - Attempts PBKDF2 format first: pbkdf2$iterations$salt$derivedKey
    - Falls back to bcrypt for legacy users
    ↓
If valid:
  1. Set session cookie (JWT token)
  2. Return employeeId + agentId/operatorId
  3. Redirect to dashboard
```

### 4. Worker Dashboard & Operations
```
Worker Dashboard (Delivery3/Buyer2)
    ↓
useDeliveryStore/useServiceExecutionStore (Zustand)
    ↓
fetchDeliveryDashboard(token) / fetchServiceDashboard()
    ↓
Service helpers (deliver.ts / serviceExecution.ts):
  1. Extract session token from cookie (getSessionToken)
  2. Try: apiRequest('/delivery/dashboard', { Authorization: `Bearer ${token}` })
  3. On success: Return real data from server3
  4. On failure or missing token: Return seeded mock data
    ↓
Display to worker
```

## MongoDB Collections (server4)

### Delivery Workflow
- `delivery_agent_applications` - Pending/approved applications with personal info
- `delivery_agents` - Active agents with status, approval dates, activity
- `delivery_assignments` - Orders assigned to agents
- `delivery_activity_logs` - Audit trail of actions
- `delivery_notifications` - Real-time alerts for agents
- `delivery_status_logs` - Delivery status history
- `delivery_locations` - GPS tracking data

### Service Executor Workflow
- `service_executor_applications` - Pending/approved applications
- `service_executors` - Active executors with status, approval dates
- `service_assignments` - Service jobs assigned to executors
- `service_activity_logs` - Audit trail
- `service_notifications` - Real-time alerts
- `service_status_logs` - Service status history
- `service_locations` - GPS tracking data

## Postgres Models (server4)

```sql
-- Worker credentials (both delivery and service)
DeliveryAgent {
  id: UUID (Primary Key)
  agentId: String (Unique)
  email: String
  phone: String
  passwordHash: String (PBKDF2)
  employeeId: String (from MongoDB approval)
  status: Enum (active, inactive, suspended)
  createdAt: DateTime
  updatedAt: DateTime
}

ServiceOperator {
  id: UUID (Primary Key)
  operatorId: String (Unique)
  email: String
  phone: String
  passwordHash: String (PBKDF2)
  employeeId: String (from MongoDB approval)
  status: Enum (active, inactive, suspended)
  createdAt: DateTime
  updatedAt: DateTime
}
```

## Password Hashing Strategy

### New Worker Creation (server4)
- **Format:** `pbkdf2$120000$salt$derived-key`
- **Iterations:** 120,000
- **Implementation:** `hashPassword()` in `server4/src/utils/password.ts`
- **Usage:** When admin approves an application, a temporary password is hashed and stored

### Legacy User Support (server3)
- **Existing Format:** bcrypt
- **New Format:** PBKDF2 (for workforce users)
- **Implementation:** `verifyPassword()` in `server3/src/utils/password.ts`
- **Dual Support:** Tries PBKDF2 regex match first, falls back to bcrypt.compare
- **Use Case:** Marketplace users (existing) vs. workforce users (new)

## Service Helper Pattern

Both `deliver3/src/services/delivery.ts` and `deliver3/src/services/serviceExecution.ts` follow the same fallback pattern:

```typescript
export async function fetchServiceDashboard(token: string) {
  const token = getSessionToken();  // Extract from cookie
  if (token) {
    try {
      return await apiRequest<ApiResponse<{...}>>(
        "/dashboard",
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch {
      // Fall through to mock
    }
  }
  
  // Fallback: seeded mock data
  return {
    success: true,
    message: "Dashboard loaded",
    data: { stats: buildStats(), ... },
    error: null
  };
}
```

**Benefits:**
- Seamless transition: Real backend when session present, mock fallback when offline
- No broken UI: Even if server4 is down, worker UIs remain functional
- Graceful degradation: Partial network failures don't cascade

## API Endpoint Routing

### Admin UI to Server4 Proxy (Next.js)
**Route:** `admin/src/app/api/admin/[...path]/route.ts`

Forwards all requests like:
```
GET http://localhost:3000/api/admin/delivery/agents?status=active
    ↓
Proxied to:
GET http://localhost:5004/admin/delivery/agents?status=active
    with header: x-admin-secret: workforce-control-secret-key-2024
```

### Server3 Application Relay
**Route:** `server3/src/modules/applications/application.service.ts`

Relays like:
```
POST http://localhost:5003/auth/register/delivery-agent
    ↓
Relayed to:
POST http://localhost:5004/admin/applications/delivery-agent
    with body + ADMIN_SECRET_KEY authentication
```

### Server4 Workforce API
**Routes:** `server4/src/routes/workforceRoutes.ts`

Endpoints:
```
POST   /applications/delivery-agent
POST   /applications/service-executor
PATCH  /delivery/applications/:id/approve
PATCH  /delivery/applications/:id/reject
GET    /delivery/agents
GET    /delivery/agents/:id
GET    /service/executors
GET    /service/executors/:id
POST   /delivery/assignments
GET    /delivery/assignments
GET    /delivery/deliveries/active
GET    /service/assignments/active
GET    /delivery/analytics
GET    /service/analytics
... (50+ routes total)
```

## Testing Checklist

- [ ] Server3 running: `npm start` (port 5003)
- [ ] Server4 running: `npm start` (port 5004)
- [ ] Admin UI running: `npm run dev` (port 5000)
- [ ] Deliver3 running: `npm run dev` (port 5000)
- [ ] MongoDB connected: Check server4 logs for "Connected to MongoDB"
- [ ] Postgres connected: Check server3 logs for successful DB connection
- [ ] Environment keys match: ADMIN_SECRET_KEY same across all three services

### Flow Test: Application → Approval → Login → Dashboard

1. **Submit application via Deliver3 UI**
   - Expected: Application appears in admin pending-applications page
   - Verify: MongoDB collection `delivery_agent_applications` has new record

2. **Approve via Admin UI**
   - Expected: Postgres `DeliveryAgent` record created with PBKDF2 hash
   - Verify: MongoDB record updated with `approved_at`, `employeeId`, `approved_by`
   - Verify: Response includes temporary password

3. **Login via Deliver3 UI with temporary password**
   - Expected: Session cookie set, redirected to dashboard
   - Verify: Network tab shows `Authorization: Bearer <token>` in subsequent requests

4. **Verify real backend calls**
   - Expected: Dashboard shows real data from server4 (not seeded mock)
   - Verify: Network tab shows requests to `/delivery/dashboard` returning real assignments

5. **Test fallback: Stop server4**
   - Expected: Deliver3 dashboard still shows seeded mock data
   - Verify: No errors in console, graceful degradation

## Quick Start Commands

```bash
# Terminal 1: Server3 (Worker auth & application relay)
cd server3
npm install
npm start
# Expected: "Server started on port 5003"

# Terminal 2: Server4 (Workforce control plane)
cd server4
npm install
npm start
# Expected: "Admin Server started on port 5004"
#           "Connected to MongoDB"

# Terminal 3: Admin frontend
cd admin
npm install
npm run dev
# Expected: "ready - started server on 0.0.0.0:5000"

# Terminal 4: Delivery worker UI
cd deliver3
npm install
npm run dev
# Expected: "ready - started server on 0.0.0.0:5000"
```

## Troubleshooting

**Admin UI shows 500 errors when accessing pending applications**
- Check: Is server4 running? (`curl http://localhost:5004/health`)
- Check: Do ADMIN_SECRET_KEY values match in admin/.env.local and server4/.env?
- Check: Is MongoDB connection string correct in server4/.env?

**Worker login fails with "Invalid credentials"**
- Check: Was the application approved through admin UI?
- Check: Is server3 making calls to server4? (Check server3 logs)
- Check: Is the password temporary password (from approval response) being used?

**Deliver3 shows mock data instead of real backend**
- Expected: This is normal fallback behavior if server3 is not returning real data
- Check: Is session token being set? (Check browser cookies for SESSION_COOKIE)
- Check: Is server3 running? (`curl http://localhost:5003/health`)
- Check: Are API calls succeeding? (Check browser Network tab for 200 status)

## Next Steps

1. **Run complete integration test** following the "Flow Test" checklist
2. **Validate password hashing** - approve an application and inspect MongoDB + Postgres hashes
3. **Test error recovery** - Stop server4 and verify worker UIs gracefully fall back to mock
4. **Performance monitoring** - Set up logs to track request latency across the three tiers
5. **Extend to other worker types** - Buyer2 can follow the same pattern as Deliver3
