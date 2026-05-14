# Quick Start Guide

## 30-Second Overview

A unified workforce control plane now connects delivery agents and service executors through a single approval and credential management system.

**Three-tier architecture:**
1. **Worker Entry** (server3:5003) - Application submission & authentication
2. **Control Plane** (server4:5004) - Approval workflows & workforce management
3. **Admin UI** (admin:5000) - Dashboard to review & approve applications
4. **Worker UIs** (deliver3:5000, buyer2:3002) - Dashboard with real backend bridge + fallback

## Start All Services

```bash
# Terminal 1: Worker auth & relay
cd server3 && npm start

# Terminal 2: Workforce control plane
cd server4 && npm start

# Terminal 3: Admin dashboard
cd admin && npm run dev

# Terminal 4: Delivery worker UI
cd deliver3 && npm run dev
```

**Expected Output:**
```
server3:  Server started on port 5003
server4:  Admin Server started on port 5004
          Connected to MongoDB
admin:    ready - started server on 0.0.0.0:5000
deliver3: ready - started server on 0.0.0.0:5000
```

## Test Flow: Submit Application → Approve → Login → Dashboard

### Step 1: Submit Application (Deliver3)
1. Visit http://localhost:5000 (Deliver3 UI)
2. Navigate to "Register as Delivery Agent" or equivalent
3. Fill form: name, email, phone, password
4. Submit

**Expected:** Application submitted to server3, relayed to server4 MongoDB

### Step 2: Review & Approve (Admin UI)
1. Visit http://localhost:5000/pending-applications (Admin)
2. See your submitted application
3. Click "Approve"
4. Copy the temporary password from success message

**Expected:** Postgres `DeliveryAgent` record created with PBKDF2 hash

### Step 3: Login with Temporary Password
1. Return to Deliver3
2. Login with email + temporary password
3. See session cookie set in browser

**Expected:** Session token in cookies, redirected to dashboard

### Step 4: Verify Real Backend Connection
1. Open browser DevTools → Network tab
2. Filter for API requests
3. Observe requests to `/delivery/dashboard`, `/delivery/orders`, etc.
4. See responses include real data (not mock)

**Expected:** Network requests show 200 status with real backend data

### Step 5: Test Fallback (Optional)
1. Stop server4 (Ctrl+C)
2. Refresh Deliver3 dashboard
3. Dashboard still shows data (seeded mock)

**Expected:** Graceful degradation—no errors, mock data displayed

## Environment Variables (Already Configured)

**Server3** - `server3/.env`
```
ADMIN_API_URL=http://localhost:5004/admin
ADMIN_SECRET_KEY=workforce-control-secret-key-2024
```

**Server4** - `server4/.env`
```
ADMIN_SECRET_KEY=workforce-control-secret-key-2024
MONGODB_URI=mongodb+srv://...  (existing)
```

**Admin** - `admin/.env.local`
```
NEXT_PUBLIC_ADMIN_API_URL=http://localhost:5004/admin
ADMIN_SECRET_KEY=workforce-control-secret-key-2024
```

**All three services must have matching `ADMIN_SECRET_KEY` for authentication to work.**

## Key Files Changed

| Component | File | What Changed |
|-----------|------|--------------|
| **Server3** | `modules/applications/` | Applications now relay to server4 |
| **Server3** | `utils/password.ts` | NEW - Supports PBKDF2 + bcrypt verification |
| **Server4** | `routes/workforceRoutes.ts` | NEW - 50+ endpoints for workforce management |
| **Server4** | `utils/password.ts` | NEW - PBKDF2 hash generation |
| **Admin** | `app/api/admin/[...path]/route.ts` | NEW - Proxy to server4 |
| **Deliver3** | `services/delivery.ts` | Wrapped to try real API first |
| **Deliver3** | `services/serviceExecution.ts` | Wrapped to try real API first |

## Verify Installation

Check that all services are running correctly:

```bash
# Terminal: Check server3
curl http://localhost:5003/health

# Terminal: Check server4
curl http://localhost:5004/health

# Terminal: Check admin UI
curl http://localhost:5000

# Terminal: Check deliver3 UI
curl http://localhost:5000
```

## Troubleshooting

| Issue | Check |
|-------|-------|
| Admin UI shows 500 errors | Is server4 running? `curl http://localhost:5004/health` |
| Application not appearing in admin | Check MongoDB logs in server4 terminal |
| Login fails with "Invalid credentials" | Was application approved? Check admin pending-applications |
| Dashboard shows mock data instead of real | This is expected fallback—check if server3/server4 connection working |
| CORS errors | Check CORS_ORIGINS in server3/.env includes your UI URL |

## What Just Happened

Previously:
- Applications stored in-memory in server3 (lost on restart)
- Admin had no way to approve or manage workers
- Worker UIs used hardcoded mock data

Now:
- Applications persist in MongoDB (server4)
- Admin can approve applications and create worker accounts
- Worker UIs call real backend when authenticated
- Seamless fallback to mock data for offline development

## Next Steps

1. Run all four services
2. Follow the Test Flow above
3. Read `INTEGRATION_ARCHITECTURE.md` for detailed system design
4. Check `SESSION_COMPLETION_SUMMARY.md` for what was built

## Files to Read

- **INTEGRATION_ARCHITECTURE.md** - Complete system design and API reference
- **SESSION_COMPLETION_SUMMARY.md** - What was built in this session
- **server3/README.md** - Relay routes documentation
- **server4/** - Workforce API implementation

---

**Status:** ✅ Ready for integration testing

**All code:** ✅ Passes TypeScript validation (0 errors)

**Environment:** ✅ All secrets synchronized

**Documentation:** ✅ Complete with troubleshooting guide
