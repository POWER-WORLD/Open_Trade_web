# Test Delivery Agent Creation & Login Flow

This test script creates a delivery agent application, approves it through admin, and tests login functionality.

## Test Configuration

- **Admin Portal**: http://localhost:3000
- **Deliver3 App**: http://localhost:3003
- **Server3 (Auth)**: http://localhost:5003
- **Server4 (Admin/Approvals)**: http://localhost:5004

## Step 1: Create Delivery Agent Application

### Test Case 1a: Submit via Server3 API

**URL**: POST http://localhost:5003/applications/delivery-agent

**Headers**:
```
Content-Type: application/json
```

**Body**:
```json
{
  "fullName": "John Test Driver",
  "phone": "+91-9876543210",
  "email": "john.test.driver@example.com",
  "address": "123 Main Street, Downtown",
  "city": "Mumbai",
  "state": "Maharashtra",
  "country": "India",
  "pincode": "400001",
  "emergencyContact": "+91-9000000000",
  "availability": "Weekdays 9AM-6PM, Weekend 10AM-4PM",
  "previousDeliveryExperience": "3 years with Express Delivery Company",
  "preferredDeliveryZones": "Central Mumbai, South Mumbai, Suburbs",
  "languagePreferences": "Hindi, English, Marathi",
  "vehicleType": "Two-wheeler (Bike)",
  "vehicleNumber": "MH-01-AB-1234",
  "uploads": []
}
```

**Expected Response** (201 or 200):
```json
{
  "success": true,
  "message": "Delivery application submitted.",
  "data": {
    "applicationId": "DLV-APP-<timestamp>",
    "status": "pending",
    "role": "delivery-agent",
    "reviewEta": "24-48 business hours",
    "submittedAt": "2025-05-15T10:30:00Z"
  },
  "error": null
}
```

**Store**: `applicationId` for next step (e.g., `DLV-APP-1715769000000`)

---

## Step 2: Get Application Details

**URL**: GET http://localhost:5004/delivery/applications/:applicationId

**Headers**:
```
x-admin-secret: workforce-control-secret-key-2024
Content-Type: application/json
```

**Expected Response**: Complete application details

---

## Step 3: Approve Application

### Test Case 3a: Approve via Server4 API

**URL**: PATCH http://localhost:5004/delivery/applications/:applicationId/approve

**Headers**:
```
x-admin-secret: workforce-control-secret-key-2024
Content-Type: application/json
```

**Body**:
```json
{
  "password": "TestAgent@2025",
  "assignedRegions": ["North", "Central", "South"],
  "reviewNotes": "Document verified. Vehicle registration confirmed.",
  "adminId": "admin-test-001"
}
```

**IMPORTANT - Store**: The `temporaryPassword` from response:
```json
{
  "success": true,
  "message": "Delivery application approved.",
  "data": {
    "applicationId": "DLV-APP-1715769000000",
    "employeeId": "DLV-20250515-0001",
    "status": "approved",
    "temporaryPassword": "TestAgent@2025"
  },
  "error": null
}
```

**Store**:
- `employeeId`: `DLV-20250515-0001`
- `temporaryPassword`: `TestAgent@2025`

---

## Step 4: Login from Deliver3

### Test Case 4a: Login via Employee ID

**URL**: POST http://localhost:5003/auth/login

**Headers**:
```
Content-Type: application/json
```

**Body** (Option 1 - Using Employee ID):
```json
{
  "employee_id": "DLV-20250515-0001",
  "password": "TestAgent@2025",
  "role": "delivery-agent"
}
```

**Body** (Option 2 - Using Email):
```json
{
  "email": "john.test.driver@example.com",
  "password": "TestAgent@2025",
  "role": "delivery-agent"
}
```

**Expected Response** (200):
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "employee_id": "DLV-20250515-0001",
      "name": "John Test Driver",
      "role": "delivery_person",
      "status": "active"
    }
  },
  "error": null
}
```

**Store**: `token` for authenticated requests

---

## Step 5: Verify Access to Protected Routes

### Test Case 5a: Get Dashboard Stats

**URL**: GET http://localhost:5003/delivery/dashboard

**Headers**:
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Expected Response**: Dashboard statistics

---

## Debugging - Database Verification

### If any step fails, verify database state:

#### Check MongoDB Application:
```javascript
// MongoDB shell
use my_market
db.delivery_agent_applications.findOne({ email: "john.test.driver@example.com" })

// Should show:
// {
//   _id: ObjectId(...),
//   applicationId: "DLV-APP-1715769000000",
//   role: "delivery-agent",
//   fullName: "John Test Driver",
//   email: "john.test.driver@example.com",
//   status: "pending" (before approval) or "approved" (after)
//   ...
// }
```

#### Check PostgreSQL After Approval:
```sql
-- Server4 Database
SELECT agent_id, name, email, phone, status, password_hash 
FROM delivery_agents 
WHERE email = 'john.test.driver@example.com';

-- Should show:
-- agent_id: DLV-20250515-0001
-- status: active
-- password_hash: pbkdf2$120000$...$...
```

#### Check MongoDB Worker Profile After Approval:
```javascript
// MongoDB shell
use my_market
db.delivery_agents.findOne({ email: "john.test.driver@example.com" })

// Should show:
// {
//   _id: ObjectId(...),
//   employeeId: "DLV-20250515-0001",
//   status: "active",
//   passwordHash: "pbkdf2$120000$...$...",
//   accountActivatedAt: ISODate("2025-05-15T..."),
//   ...
// }
```

---

## Troubleshooting Matrix

| Symptom | Possible Cause | Solution |
|---------|---|---|
| Step 1 fails: 500 error | Server3 not running or MongoDB unavailable | Start server3, check MONGODB_URI |
| Step 3 fails: applicationId not found | Wrong applicationId or not fetched from step 1 | Verify applicationId format |
| Step 4 login fails: "Invalid credentials" | Wrong password or password not hashed correctly | Verify password matches approved password |
| Step 4 login fails: "Invalid credentials" after correct password | Account status not "active" | Check PostgreSQL: SELECT status FROM delivery_agents |
| Step 4 login fails: Employee not found | Not created in PostgreSQL or MongoDB | Check both databases for employeeId |
| Step 5 dashboard fails: 401 Unauthorized | Invalid token or token expired | Re-login in step 4, get fresh token |

---

## Success Criteria

✅ All steps completed successfully if:
1. ✅ Step 1: Application created with pending status
2. ✅ Step 2: Application details retrieved
3. ✅ Step 3: Application approved, employeeId generated, temporaryPassword returned
4. ✅ Step 4: Login successful with JWT token
5. ✅ Step 5: Protected route accessible with token

---

## Expected Test Output

```
[✓] Application submitted - ID: DLV-APP-1715769000000
[✓] Application approved - Employee ID: DLV-20250515-0001
[✓] Temporary Password: TestAgent@2025
[✓] Login successful - Token: eyJhb...
[✓] Dashboard accessible - Stats retrieved
[✓] Test completed successfully!
```

---

**Generated**: 2025-05-15
**Test Version**: 1.0
**Ready to Execute**: YES
