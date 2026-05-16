# Temporary Password & Login Flow - Complete Analysis

## 1. WHERE TEMPORARY PASSWORDS ARE ACTUALLY HANDLED

### Storage Locations:

#### A. In the Admin UI
- **Location**: `admin/src/app/delivery/pending-applications/[applicationId]/page.tsx`
- **Behavior**: The password is captured only in local React state inside `ApprovalModal` and sent to the approval API.
- **Important**: The admin folder does not persist the temporary password anywhere. It is not written to admin local storage, admin MongoDB, or admin PostgreSQL.

#### B. During Approval (Server4)
- **Location**: `server4/src/routes/workforceRoutes.ts` (`approveApplication`)
- **Source of temp password**: `body.password || body.tempPassword || 'OpenTrade@123'`
- **Storage process**:
  ```
  tempPassword = body.password || body.tempPassword || 'OpenTrade@123'
  hashedPassword = hashPassword(tempPassword)
  ```

#### C. After Approval - Stored in runtime databases as a hash

1. **PostgreSQL (server4)** - `delivery_agents` table
  - Column: `password_hash`
  - Value: PBKDF2 hashed password
  - Used by: Server3 login auth

2. **MongoDB (server4)** - `delivery_agents` collection
  - Field: `passwordHash`
  - Value: PBKDF2 hashed password
  - Used by: Server3 fallback auth if PostgreSQL lookup fails

3. **Approval response**
  - The plaintext temporary password is returned once in the approval response as `temporaryPassword`
  - It should be captured immediately by the admin/operator and shared securely with the worker

### Password Hashing Details:

**Algorithm**: PBKDF2 (server4/src/utils/password.ts)
```javascript
PBKDF2_ITERATIONS = 120000
PBKDF2_LENGTH = 64
Format: pbkdf2$120000$<salt>$<derived>
```

---

## 2. LOGIN VERIFICATION FLOW

### Complete Login Chain:

```
deliver3 Frontend
  ↓ POST /auth/login
  ├─ body: { employee_id or email, password, role }
  ↓
Server3 (auth.service.ts)
  ├─ lookupDeliveryAgent(identifier) → PostgreSQL
  │  └─ Query: SELECT * FROM delivery_agents WHERE agent_id = $1 OR LOWER(email) = LOWER($1)
  │
  ├─ If NOT found in PostgreSQL:
  │  └─ Fall back to MongoDB collection 'delivery_agents'
  │
  ├─ verifyPassword(password, passwordHash)
  │  ├─ Check PBKDF2 pattern first
  │  ├─ Verify using crypto.pbkdf2Sync()
  │  └─ Return true/false
  │
  ├─ ensureActiveStatus(status)
  │  └─ Must be 'active' (not pending, approved, rejected, suspended)
  │
  └─ Generate JWT token
     └─ Return: { token, user: { employee_id, name, role, status } }
```

---

## 3. WHY LOGIN MIGHT FAIL - TROUBLESHOOTING

### Common Issues:

#### Issue 1: Account Status Not "Active"
- **Symptom**: Login fails with "Account activation is pending" or "Application is pending review"
- **Cause**: The login service only accepts accounts whose stored status is exactly `active`
- **Fix**: Confirm the approval flow sets `status: 'active'` in both runtime stores:
  - PostgreSQL: `deliveryAgent.create({ ..., status: 'active' })`
  - MongoDB: `passwordHash`, `accountActivatedAt`, `status: 'active'`

#### Issue 2: Password Hash Mismatch
- **Symptom**: Login fails with "Invalid credentials"
- **Cause**: Password verification fails despite using correct password
- **Check**:
  - Verify password_hash in PostgreSQL is in PBKDF2 format (starts with "pbkdf2$")
  - Check MongoDB passwordHash field exists and is not null

#### Issue 3: User Not Created in PostgreSQL
- **Symptom**: PostgreSQL lookup returns null, falls back to MongoDB
- **Cause**: Approval process failed or incomplete
- **Fix**: Verify the approval route created the row successfully:
  ```sql
  SELECT * FROM delivery_agents WHERE agent_id = 'DLV-20250515-0001';
  ```

#### Issue 4: Employee ID Format Wrong
- **Symptom**: Login works but employee ID is wrong
- **Cause**: nextId() function format issue or wrong prefix
- **Format**: `DLV-<YYYYMMDD>-<0001>` (e.g., DLV-20250515-0001)

---

## 4. COMPLETE DELIVERY AGENT CREATION & LOGIN TEST

### Prerequisites:
- Admin Portal accessible
- Deliver3 application running
- MongoDB and PostgreSQL running

### Step 1: Submit Application from Deliver3

**Endpoint**: POST `/applications/delivery-agent` (Server3)

**Request Body**:
```json
{
  "fullName": "Test Delivery Agent",
  "phone": "+91-9876543210",
  "email": "test.agent@example.com",
  "address": "123 Test Street",
  "city": "Mumbai",
  "state": "Maharashtra",
  "country": "India",
  "pincode": "400001",
  "emergencyContact": "+91-9123456789",
  "availability": "Weekdays 9AM-6PM",
  "previousDeliveryExperience": "5 years",
  "preferredDeliveryZones": "Central Mumbai, South Mumbai",
  "languagePreferences": "Hindi, English, Marathi",
  "vehicleType": "Two-wheeler",
  "vehicleNumber": "MH-01-AB-1234",
  "uploads": []
}
```

**Expected Response**:
```json
{
  "success": true,
  "data": {
    "applicationNumber": "DLV-APP-1234567890",
    "status": "pending",
    "role": "delivery-agent",
    "reviewEta": "24-48 business hours",
    "submittedAt": "2025-05-15T10:30:00Z"
  }
}
```

**Data Stored**: MongoDB `delivery_agent_applications` collection

---

### Step 2: Approve Application from Admin

**Endpoint**: PATCH `/delivery/applications/:applicationId/approve` (Server4)

**URL**: `http://admin:5000/delivery/applications/DLV-APP-1234567890/approve`

**Request Body**:
```json
{
  "password": "Test@12345",
  "assignedRegions": ["North", "Central"],
  "reviewNotes": "Approved - verified documents",
  "adminId": "admin-001"
}
```

**What Happens**:
1. Hashes password using PBKDF2
2. Creates entry in PostgreSQL `delivery_agents` table
3. Creates MongoDB profile in `delivery_agents` collection
4. Updates application status to "approved"
5. Returns temporary password in response

**Expected Response**:
```json
{
  "success": true,
  "data": {
    "applicationId": "DLV-APP-1234567890",
    "employeeId": "DLV-20250515-0001",
    "status": "approved",
    "temporaryPassword": "Test@12345"
  }
}
```

**Data Stored**:
- PostgreSQL `delivery_agents`: agentId="DLV-20250515-0001", passwordHash=pbkdf2$...
- MongoDB `delivery_agents`: employeeId="DLV-20250515-0001", passwordHash=pbkdf2$..., status="active"
- MongoDB `delivery_agent_applications`: status="approved", employeeId="DLV-20250515-0001"

---

### Step 3: Login from Deliver3

**Endpoint**: POST `/auth/login` (Server3 public login)

**Request Body**:
```json
{
  "employee_id": "DLV-20250515-0001",
  "password": "Test@12345",
  "role": "delivery-agent"
}
```

**Alternative (using email)**:
```json
{
  "email": "test.agent@example.com",
  "password": "Test@12345",
  "role": "delivery-agent"
}
```

**What Happens**:
1. Server3 queries PostgreSQL `delivery_agents` table
2. Finds record with agent_id="DLV-20250515-0001"
3. Verifies password using crypto.pbkdf2Sync()
4. Checks status is "active"
5. Generates JWT token
6. Returns token and user details

**Expected Response**:
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "employee_id": "DLV-20250515-0001",
      "name": "Test Delivery Agent",
      "role": "delivery_person",
      "status": "active"
    }
  }
}
```

**Token Stored**: In Deliver3 localStorage with key `authToken`

---

## 5. VERIFICATION CHECKLIST

After each step, verify:

### After Application Submission:
```sql
-- Check MongoDB
db.delivery_agent_applications.findOne({ email: "test.agent@example.com" });

-- Expected fields:
-- applicationId, status: "pending", fullName, email, phone, uploads, submittedAt
```

### After Admin Approval:
```sql
-- Check PostgreSQL
SELECT * FROM delivery_agents WHERE email = 'test.agent@example.com';

-- Expected fields:
-- agent_id: "DLV-YYYYMMDD-0001", name, email, status: "active", password_hash: starts with "pbkdf2$"

-- Check MongoDB
db.delivery_agents.findOne({ email: "test.agent@example.com" });

-- Expected fields:
-- employeeId, status: "active", passwordHash: starts with "pbkdf2$", accountActivatedAt
```

### Before Login:
```sql
-- Verify status is EXACTLY "active" (case-sensitive in some checks)
SELECT status FROM delivery_agents WHERE agent_id = 'DLV-20250515-0001';

-- Should return: "active"
```

### After Successful Login:
- Token present in deliver3 localStorage
- Redirected to delivery dashboard
- Able to fetch assignments and orders

---

## 6. DEBUGGING PASSWORD VERIFICATION

### If Login Fails After Approval:

**Step 1**: Verify password was hashed correctly
```javascript
// In server4 approval function, add logging:
console.log('Original password:', tempPassword);
console.log('Hashed password:', hashedPassword);
console.log('First 50 chars of hash:', hashedPassword.substring(0, 50));
```

**Step 2**: Test password verification in isolation
```javascript
// Test script
import { hashPassword } from 'server4/utils/password';
import { verifyPassword } from 'server3/utils/password';

const testPassword = 'Test@12345';
const hashed = hashPassword(testPassword);
console.log('Hashed:', hashed);

const isValid = await verifyPassword(testPassword, hashed);
console.log('Valid:', isValid);
```

**Step 3**: Check database password_hash format
```sql
-- PostgreSQL
SELECT agent_id, password_hash, LENGTH(password_hash) FROM delivery_agents LIMIT 1;

-- Should show format: pbkdf2$120000$<32-char-hex>$<128-char-hex>
```

---

## 7. COMMON PBKDF2 FORMAT

```
pbkdf2$120000$<16-byte-salt-in-hex>$<64-byte-derived-in-hex>

Example:
pbkdf2$120000$a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6$0a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2g3h4i5j6k7l8m9n0o1p2q3r4s5t6u7v8w9x0y1z2
```

---

## 8. FALLBACK AUTH MECHANISM

If PostgreSQL lookup fails:
1. Check MongoDB `delivery_agents` collection
2. Look for: `{ $or: [{ employeeId }, { agentId }, { email }] }`
3. Verify password from `mongoDoc.passwordHash || mongoDoc.hashedPassword`
4. Ensure `status` is "active"

This fallback is for migration scenarios where older admin approvals created MongoDB-only records.

---

## Summary

| Component | Location | Storage | Status |
|-----------|----------|---------|--------|
| **Application** | MongoDB | `delivery_agent_applications` | pending → approved |
| **Temporary Password (Input)** | Admin modal state | Memory only | One-time, not persisted in admin |
| **Hashed Password** | Server4 | Generated via PBKDF2 | pbkdf2$... |
| **PostgreSQL Storage** | server4 DB | `delivery_agents.password_hash` | primary auth source |
| **MongoDB Storage** | server4 DB | `delivery_agents.passwordHash` | fallback auth source |
| **Login Verification** | Server3 | auth.service.ts | Uses verifyPassword() and requires `active` status |
| **Session Token** | Deliver3 | localStorage | JWT token |

---

**Generated**: 2025-05-15
**Document Version**: 1.0
**Status**: Ready for Testing
