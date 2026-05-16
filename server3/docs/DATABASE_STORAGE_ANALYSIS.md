# Database Storage Analysis: deliver3, Delivery Agents & Service Executors

This document provides a detailed analysis of how data is stored across the system, including deliver3 application, databases, and the relationship between delivery agents and service executors.

---

## 1. DELIVER3 DATA STORAGE OVERVIEW

### 1.1 Frontend Storage (In-Memory & State Management)

**Technology**: Zustand (State Management)

#### A. Delivery Agent Store (`src/store/deliveryStore.ts`)
**What gets stored:**
- **orders**: `DeliveryOrderSummary[]` - List of delivery orders assigned to agent
- **activeOrder**: `DeliveryOrderDetail` - Currently viewing/working order
- **dashboard**: `DeliveryDashboardStats` - Stats like today's deliveries, pending, completed
- **performance**: `DeliveryPerformanceStats` - Performance metrics
- **notifications**: `DeliveryNotification[]` - Push notifications for agent
- **earnings**: Total earnings, pending COD, settlements
- **pagination**: Page, limit, total, totalPages
- **filters**: Status and search filters
- **status**: Loading state (idle/loading/ready/error)

**What's NOT persisted**: This is in-memory Zustand state only - lost on page refresh unless synced with backend

#### B. Service Executor Store (`src/store/serviceExecutionStore.ts`)
**What gets stored:**
- **bookings**: `ServiceBookingDetail[]` - List of service bookings for executor
- **activeBooking**: `ServiceBookingDetail` - Currently viewing/working booking
- **dashboard**: `ServiceDashboardStats` - Stats for service executor dashboard
- **performance**: `ServicePerformanceStats` - Performance metrics
- **notifications**: `ServiceNotification[]` - Push notifications
- **pagination**: Page, limit, total, totalPages
- **filters**: Status, category, search
- **status**: Loading state

### 1.2 Deliver3 Application Data Types

#### A. Delivery Order Structure
```typescript
{
  orderId: string;
  buyerName: string;
  buyerPhone?: string;
  deliveryAddress: {
    line1: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    latitude?: number;
    longitude?: number;
  };
  pickupLocation?: {
    label: string;
    address: string;
    latitude?: number;
    longitude?: number;
  };
  status: DeliveryStatus;  // placed, confirmed, assigned, accepted, picked_up, out_for_delivery, reached_location, delivered, etc.
  paymentType: "prepaid" | "cod";
  codAmount: number;
  distanceKm?: number;
  etaMinutes?: number;
  priority: "low" | "medium" | "high" | "urgent";
  items: [{
    productId: string;
    name: string;
    quantity: number;
    price: number;
  }];
  proof: {
    photoUrl?: string;
    otpRequired: boolean;
    signatureName?: string;
    note?: string;
  };
  codSummary: {
    amountDue: number;
    amountCollected: number;
    settlementStatus: "pending" | "submitted" | "settled";
  };
  timeline: [{
    status: string;
    label: string;
    timestamp: string;
    completed: boolean;
  }];
}
```

#### B. Service Booking Structure
```typescript
{
  bookingId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  serviceName: string;
  category: { name: string; subCategory?: string };
  appointmentTime: string;
  appointmentWindow: { start: string; end: string };
  serviceAddress: {
    label: string;
    address: string;
    latitude?: number;
    longitude?: number;
  };
  status: ServiceBookingStatus;  // booked, confirmed, assigned, accepted, on_the_way, reached_location, service_started, completed, etc.
  estimatedDurationMinutes: number;
  paymentType: "prepaid" | "cod" | "onsite" | "contract";
  priority: "low" | "medium" | "high" | "urgent";
  timeline: [{
    status: string;
    label: string;
    timestamp: string;
    completed: boolean;
  }];
  workSession: {
    startTime?: string;
    pauseTime?: string;
    resumeTime?: string;
    completionTime?: string;
    totalDurationMinutes: number;
  };
  completionProof: {
    beforeImages: string[];
    afterImages: string[];
    otpRequired: boolean;
    signatureName?: string;
    note?: string;
  };
}
```

### 1.3 Application Registration Data (Stored in Service)

#### A. Delivery Agent Application
```typescript
{
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  emergencyContact: string;
  availability: string;
  // Delivery-specific
  previousDeliveryExperience: string;
  preferredDeliveryZones: string;
  languagePreferences: string;
  vehicleType: string;
  vehicleNumber: string;
  // Document uploads
  uploads: [{
    type: "profile_photo" | "government_id" | "driving_license" | "certification";
    label: string;
    fileName: string;
    mimeType: string;
    size: number;
    url: string;  // Cloudinary URL
    publicId?: string;
    uploadedAt: string;
  }];
}
```

#### B. Service Executor Application
```typescript
{
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  emergencyContact: string;
  availability: string;
  // Service-specific
  skills: string;
  yearsOfExperience: string;
  certifications: string;
  serviceCategories: string;
  preferredWorkingZones: string;
  previousCompanyDetails: string;
  portfolioNote: string;
  // Document uploads
  uploads: [{
    type: "profile_photo" | "government_id" | "certification" | "portfolio" | "work_image";
    label: string;
    fileName: string;
    mimeType: string;
    size: number;
    url: string;  // Cloudinary URL
    publicId?: string;
    uploadedAt: string;
  }];
}
```

---

## 2. SERVER3 (MongoDB) - APPLICATION REGISTRATION & AUTH

### 2.1 Collections & Storage

#### A. `delivery_agent_applications` Collection

**Document Structure:**
```javascript
{
  applicationId: "DLV-APP-1234567890",
  role: "delivery-agent",
  fullName: "John Doe",
  phone: "+91-9876543210",
  email: "john.doe@example.com",
  address: "123 Main St",
  city: "Mumbai",
  state: "Maharashtra",
  country: "India",
  pincode: "400001",
  emergencyContact: "+91-9123456789",
  availability: "Weekdays 9AM-6PM",
  // Delivery-specific fields
  previousDeliveryExperience: "3 years",
  preferredDeliveryZones: "Mumbai Central, South Mumbai",
  languagePreferences: "Hindi, English",
  vehicleType: "Two-wheeler",
  vehicleNumber: "MH-01-AB-1234",
  // Application metadata
  status: "pending",  // pending, under_review, approved, rejected, resubmission_required
  submittedAt: "2025-05-15T10:30:00Z",
  updatedAt: "2025-05-15T10:30:00Z",
  // Document uploads
  uploads: [
    {
      type: "profile_photo",
      label: "Profile Photo",
      fileName: "profile.jpg",
      mimeType: "image/jpeg",
      size: 245678,
      url: "https://res.cloudinary.com/.../profile.jpg",
      publicId: "delivery-agents/profile_123",
      resourceType: "image",
      uploadedAt: "2025-05-15T10:25:00Z"
    },
    {
      type: "driving_license",
      label: "Driving License",
      fileName: "dl.pdf",
      mimeType: "application/pdf",
      size: 512000,
      url: "https://res.cloudinary.com/.../dl.pdf",
      publicId: "delivery-agents/dl_123",
      uploadedAt: "2025-05-15T10:28:00Z"
    }
  ],
  // Audit fields (optional)
  employeeId: null,  // Set when application is approved
  activatedAt: null,  // Set when employee account is created
  rejectedReason: null,  // If rejected
  logs: []  // Status change history
}
```

#### B. `service_executor_applications` Collection

**Document Structure:**
```javascript
{
  applicationId: "EXE-APP-1234567890",
  role: "service-executor",
  fullName: "Jane Smith",
  phone: "+91-8765432109",
  email: "jane.smith@example.com",
  address: "456 Oak Ave",
  city: "Bangalore",
  state: "Karnataka",
  country: "India",
  pincode: "560001",
  emergencyContact: "+91-8123456789",
  availability: "Flexible",
  // Service-specific fields
  skills: "AC Repair, Maintenance, Installation",
  yearsOfExperience: "5",
  certifications: "HVAC Certified, Electrical License",
  serviceCategories: "HVAC, Plumbing, Electrical",
  preferredWorkingZones: "Bangalore Metro, East Bangalore",
  previousCompanyDetails: "ServiceCorp Ltd (2020-2024)",
  portfolioNote: "Experienced in residential and commercial services",
  // Application metadata
  status: "pending",  // pending, under_review, approved, rejected, resubmission_required
  submittedAt: "2025-05-15T11:00:00Z",
  updatedAt: "2025-05-15T11:00:00Z",
  // Document uploads
  uploads: [
    {
      type: "profile_photo",
      label: "Profile Photo",
      fileName: "jane_photo.jpg",
      mimeType: "image/jpeg",
      size: 198765,
      url: "https://res.cloudinary.com/.../jane_photo.jpg",
      uploadedAt: "2025-05-15T10:55:00Z"
    },
    {
      type: "certification",
      label: "HVAC Certificate",
      fileName: "hvac_cert.pdf",
      mimeType: "application/pdf",
      size: 450000,
      url: "https://res.cloudinary.com/.../hvac_cert.pdf",
      uploadedAt: "2025-05-15T10:58:00Z"
    },
    {
      type: "portfolio",
      label: "Portfolio Images",
      fileName: "portfolio.zip",
      mimeType: "application/zip",
      size: 5234567,
      url: "https://res.cloudinary.com/.../portfolio.zip",
      uploadedAt: "2025-05-15T11:02:00Z"
    }
  ],
  employeeId: null,  // Set when application is approved
  activatedAt: null,
  rejectedReason: null,
  logs: []  // Status change history
}
```

### 2.2 MongoDB Query Operations

**Finding applications by identifier:**
```javascript
db.delivery_agent_applications.findOne({ 
  $or: [
    { applicationId: "DLV-APP-123" }, 
    { email: "john@example.com" }, 
    { phone: "+91-9876543210" }
  ] 
})
```

**Finding all pending applications:**
```javascript
db.delivery_agent_applications.find({ status: "pending" })
db.service_executor_applications.find({ status: "pending" })
```

---

## 3. SERVER3 (PostgreSQL) - DELIVERY & SERVICE EXECUTION RUNTIME DATA

### 3.1 PostgreSQL Schema (via Prisma)

#### A. `delivery_agents` Table

**Data stored:**
```sql
CREATE TABLE delivery_agents (
  id BIGSERIAL PRIMARY KEY,
  agent_id VARCHAR(40) UNIQUE NOT NULL,      -- e.g., "DELV-001-2024"
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  status VARCHAR(20) DEFAULT 'active',       -- active, inactive, suspended
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Example Record:**
```json
{
  "id": 1,
  "agent_id": "DELV-001-2024",
  "name": "John Doe",
  "email": "john.doe@example.com",
  "phone": "+91-9876543210",
  "password_hash": "bcrypt_hashed_password",
  "status": "active",
  "created_at": "2025-05-15T10:30:00Z"
}
```

#### B. `orders` Table

**Data stored:**
```sql
CREATE TABLE orders (
  order_id UUID PRIMARY KEY DEFAULT uuid(),
  buyer_id VARCHAR(17) NOT NULL,
  seller_id VARCHAR(32) NOT NULL,
  shop_id VARCHAR(255),
  total_amount DECIMAL(12,2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',         -- pending, confirmed, packed, shipped
  payment_status VARCHAR(50) DEFAULT 'pending', -- pending, completed, failed
  assigned_delivery_agent_id BIGINT,            -- Foreign key to delivery_agents
  delivery_status VARCHAR(30) DEFAULT 'pending', -- pending, assigned, accepted, picked_up, out_for_delivery, reached_location, delivered, failed
  address JSONB NOT NULL,                       -- Delivery address as JSON
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  FOREIGN KEY (assigned_delivery_agent_id) REFERENCES delivery_agents(id)
);
```

**Example Record:**
```json
{
  "order_id": "550e8400-e29b-41d4-a716-446655440000",
  "buyer_id": "BUYER-001",
  "seller_id": "SELLER-001",
  "shop_id": "SHOP-001",
  "total_amount": 1500.00,
  "status": "confirmed",
  "payment_status": "completed",
  "assigned_delivery_agent_id": 1,
  "delivery_status": "out_for_delivery",
  "address": {
    "line1": "123 Main St",
    "line2": "Apt 4B",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postalCode": "400001",
    "country": "India",
    "latitude": 19.0760,
    "longitude": 72.8777
  },
  "created_at": "2025-05-15T10:00:00Z",
  "updated_at": "2025-05-15T14:30:00Z"
}
```

#### C. `order_items` Table

**Data stored:**
```sql
CREATE TABLE order_items (
  order_item_id UUID PRIMARY KEY DEFAULT uuid(),
  order_id UUID NOT NULL,
  product_id VARCHAR(255) NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(12,2) NOT NULL,
  total_price DECIMAL(12,2) NOT NULL,
  
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);
```

#### D. `delivery_status_logs` Table (Server3 specific)

**Data stored (PostgreSQL table managed by Server3):**
```sql
CREATE TABLE delivery_status_logs (
  id BIGSERIAL PRIMARY KEY,
  order_id UUID NOT NULL,
  status VARCHAR(30) NOT NULL,        -- Current status
  created_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT,
  cod_collected_amount DECIMAL(12,2)
);
```

#### E. `service_operators` Table

**Data stored:**
```sql
CREATE TABLE service_operators (
  id BIGSERIAL PRIMARY KEY,
  operator_id VARCHAR(40) UNIQUE NOT NULL,  -- e.g., "EXEC-001-2024"
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  status VARCHAR(20) DEFAULT 'active',      -- active, inactive, suspended
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### F. `bookings` Table

**Data stored:**
```sql
CREATE TABLE bookings (
  booking_id UUID PRIMARY KEY DEFAULT uuid(),
  buyer_id VARCHAR(17) NOT NULL,
  provider_id VARCHAR(32) NOT NULL,
  service_id VARCHAR(255) NOT NULL,
  booking_date DATE NOT NULL,
  time_slot VARCHAR(50) NOT NULL,           -- e.g., "10:00-11:00"
  price DECIMAL(12,2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',     -- pending, confirmed, cancelled
  payment_status VARCHAR(50) DEFAULT 'pending',
  assigned_operator_id BIGINT,              -- Foreign key to service_operators
  completion_status VARCHAR(30) DEFAULT 'pending', -- pending, booked, confirmed, assigned, accepted, on_the_way, reached_location, service_started, completed, cancelled, rejected, failed, rescheduled
  notes TEXT,
  service_address JSONB,                    -- Service location as JSON
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  FOREIGN KEY (assigned_operator_id) REFERENCES service_operators(id)
);
```

**Example Record:**
```json
{
  "booking_id": "660e8400-e29b-41d4-a716-446655440000",
  "buyer_id": "BUYER-001",
  "provider_id": "PROVIDER-001",
  "service_id": "SERVICE-AC-REPAIR",
  "booking_date": "2025-05-20",
  "time_slot": "10:00-12:00",
  "price": 500.00,
  "status": "confirmed",
  "payment_status": "completed",
  "assigned_operator_id": 1,
  "completion_status": "in_progress",
  "notes": "Customer available only in morning",
  "service_address": {
    "label": "Home",
    "address": "456 Oak Ave, Bangalore",
    "latitude": 12.9716,
    "longitude": 77.5946
  },
  "created_at": "2025-05-15T11:00:00Z",
  "updated_at": "2025-05-15T15:00:00Z"
}
```

#### G. `service_status_logs` Table

**Data stored:**
```sql
CREATE TABLE service_status_logs (
  id BIGSERIAL PRIMARY KEY,
  booking_id UUID NOT NULL,
  status VARCHAR(30) NOT NULL,       -- Current status
  created_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT
);
```

---

## 4. DATA FLOW DIAGRAM

### Application Submission Flow

```
deliver3 Frontend
    ↓
1. User fills form + uploads documents
    ↓
2. Uploads to Cloudinary (returns URL)
    ↓
3. Submit Application
    ├─ POST /applications/delivery-agent
    └─ POST /applications/service-executor
         ↓
   Server3 (MongoDB)
    └─ Store in delivery_agent_applications / service_executor_applications
       (with documents, status=pending)
         ↓
Admin Portal
    ├─ Review application documents
    ├─ Approve/Reject application
    └─ If Approved:
         ├─ Generate employeeId
         ├─ Update MongoDB (status=approved, employeeId, activatedAt)
         └─ Create user in PostgreSQL (delivery_agents or service_operators)
              ├─ Insert agent/operator record
              ├─ Set status=active
              └─ Hash password
                   ↓
Delivery/Executor Login
    ├─ Query PostgreSQL (delivery_agents/service_operators)
    ├─ Verify password
    └─ Get assignments from deliveries (orders/bookings)
         ↓
Runtime Operations
    ├─ Fetch orders/bookings from PostgreSQL
    ├─ Update status (delivery_status_logs/service_status_logs)
    ├─ Upload proof (photos, signatures, OTP)
    └─ Sync location
```

### Data Relationships

```
MongoDB (server3)
├─ delivery_agent_applications
│  └─ Contains: Full application with documents, status
│
└─ service_executor_applications
   └─ Contains: Full application with documents, status

PostgreSQL (server4)
├─ delivery_agents
│  └─ References: MongoDB application (via email/phone)
│
├─ orders
│  ├─ buyer_id → buyer_users
│  ├─ seller_id → seller_users
│  └─ assigned_delivery_agent_id → delivery_agents (FK)
│
├─ order_items
│  └─ order_id → orders (FK)
│
├─ service_operators
│  └─ References: MongoDB application (via email/phone)
│
├─ bookings
│  ├─ buyer_id → buyer_users
│  ├─ provider_id → sellers/providers
│  └─ assigned_operator_id → service_operators (FK)
│
├─ delivery_status_logs
│  └─ order_id → orders (FK)
│
└─ service_status_logs
   └─ booking_id → bookings (FK)
```

---

## 5. DELIVER3 UPDATE OPERATIONS

### 5.1 Delivery Agent Updates

**What deliver3 can update via API:**

1. **Status Updates** → `delivery_status_logs`
   - assigned → accepted
   - accepted → picked_up
   - picked_up → out_for_delivery
   - out_for_delivery → reached_location
   - reached_location → delivered
   - Any status → failed

2. **Location Updates** → Application runtime (not persisted)
   - Latitude/Longitude
   - Accuracy (GPS accuracy)

3. **Delivery Proof** → `orders` table
   - Photo URL (delivery proof photo)
   - Signature name
   - OTP confirmation
   - Notes

4. **COD Collection** → `delivery_status_logs`
   - cod_collected_amount
   - Settlement status

### 5.2 Service Executor Updates

**What deliver3 can update via API:**

1. **Status Updates** → `service_status_logs`
   - booked → confirmed
   - confirmed → assigned
   - assigned → accepted
   - accepted → on_the_way
   - on_the_way → reached_location
   - reached_location → service_started
   - service_started → in_progress
   - in_progress → completed
   - Any status → rejected/failed/rescheduled

2. **Location Updates** → Application runtime
   - Latitude/Longitude during travel

3. **Work Session** → `bookings` table
   - Start time
   - Pause time
   - Resume time
   - Completion time
   - Total duration

4. **Completion Proof** → `bookings` table
   - Before images (array of URLs)
   - After images (array of URLs)
   - Signature
   - OTP confirmation
   - Notes

---

## 6. ADMIN PANEL DATA FLOW

### 6.1 Admin Application Review

**Admin can view:**
- All pending applications from both collections (MongoDB)
- Application details: name, contact, address, qualifications
- Uploaded documents with URLs to Cloudinary

**Admin can perform:**
1. **Approve Application**
   - MongoDB: Update status → "approved", set employeeId, activatedAt
   - PostgreSQL: Create delivery_agents/service_operators record
   - Generate credentials

2. **Reject Application**
   - MongoDB: Update status → "rejected", set rejectedReason

3. **Request Resubmission**
   - MongoDB: Update status → "resubmission_required"

### 6.2 Admin Runtime Management

**What admin can manage:**
- View all active delivery agents/service operators
- Monitor orders and bookings
- View COD collections and settlements
- Track performance metrics
- Suspend agents/operators
- View delivery/service status logs
- Approve COD payouts

---

## 7. AUTHENTICATION & SESSION MANAGEMENT

### Delivery Agent Login Flow

1. **Input**: agent_id or email + password
2. **Query**: PostgreSQL `delivery_agents` table
3. **Verify**: Password hash using bcrypt
4. **Check Status**: Must be "active"
5. **Generate JWT**: Token with role="delivery-agent", employeeId, dbId
6. **Return**: Token + agent details

### Service Executor Login Flow

1. **Input**: operator_id or email + password
2. **Query**: PostgreSQL `service_operators` table
3. **Verify**: Password hash using bcrypt
4. **Check Status**: Must be "active"
5. **Generate JWT**: Token with role="service-executor", employeeId, dbId
6. **Return**: Token + operator details

### Token Validation (Each API Call)

```
Bearer Token
    ↓
Verify JWT signature
    ↓
Extract role + employeeId + dbId
    ↓
Query PostgreSQL for user details
    ↓
Verify status is "active"
    ↓
Proceed with operation
```

---

## 8. SUMMARY TABLE

| Entity | MongoDB (server3) | PostgreSQL (server4) | Deliver3 Access |
|--------|---|---|---|
| **Delivery Agent Application** | ✓ (full application with docs) | ✗ | View status, submit, track |
| **Active Delivery Agent** | ✗ | ✓ (agent_id, name, email, phone) | Login, get assignments |
| **Orders** | ✗ | ✓ (full order details + COD data) | View, update status, proof, COD |
| **Order Items** | ✗ | ✓ | View |
| **Delivery Status Logs** | ✗ | ✓ | Create (status updates) |
| **Service Executor Application** | ✓ (full application with docs) | ✗ | View status, submit, track |
| **Active Service Operator** | ✗ | ✓ (operator_id, name, email, phone) | Login, get assignments |
| **Bookings** | ✗ | ✓ (full booking details) | View, update status, proof |
| **Service Status Logs** | ✗ | ✓ | Create (status updates) |

---

## 9. KEY INSIGHTS

1. **Separation of Concerns**:
   - MongoDB stores application forms (before approval)
   - PostgreSQL stores operational data (after approval)

2. **No Direct Link**:
   - MongoDB application and PostgreSQL agent/operator are linked via email/phone
   - No foreign key relationship between them

3. **Deliver3 Responsibility**:
   - Only manages live operations (orders, bookings, status updates)
   - Does not manage user registration or approval

4. **Data Integrity**:
   - Status updates are immutable (logs-based)
   - All timestamps are tracked for audit
   - COD amounts tracked separately for settlements

5. **Document Hosting**:
   - All uploads stored on Cloudinary
   - MongoDB stores URLs + metadata
   - No files stored in application databases

6. **Performance**:
   - PostgreSQL indexed on: email, phone, buyer_id, seller_id, delivery_status, created_at
   - Status logs are append-only (no updates)
   - Pagination supported for large datasets

---

## 10. API ENDPOINTS OVERVIEW

### Deliver3 Endpoints (Server3)

**Delivery Agent**:
- `GET /delivery/list` - List agent's deliveries
- `GET /delivery/:orderId` - Get order details
- `PATCH /delivery/:orderId/status` - Update delivery status
- `POST /delivery/:orderId/proof` - Upload delivery proof
- `POST /delivery/:orderId/location` - Update location
- `GET /delivery/dashboard` - Get dashboard stats
- `GET /delivery/notifications` - Get notifications
- `GET /delivery/earnings` - Get earnings & COD

**Service Executor**:
- `GET /executor/list` - List executor's bookings
- `GET /executor/:bookingId` - Get booking details
- `PATCH /executor/:bookingId/status` - Update booking status
- `POST /executor/:bookingId/proof` - Upload completion proof
- `POST /executor/:bookingId/location` - Update location
- `GET /executor/dashboard` - Get dashboard stats
- `GET /executor/performance` - Get performance metrics

**Application Registration**:
- `POST /applications/delivery-agent` - Submit delivery agent application
- `POST /applications/service-executor` - Submit service executor application
- `GET /applications/status` - Track application status
- `POST /auth/login` - Login (agent or executor)
- `GET /auth/me` - Get current user

### Admin Endpoints (Server4 via Server3)

- `GET /delivery-applications` - List pending delivery applications
- `GET /service-applications` - List pending service applications
- `PATCH /applications/:id/approve` - Approve application
- `PATCH /applications/:id/reject` - Reject application
- `GET /delivery-agents` - List active delivery agents
- `GET /service-operators` - List active service operators
- `GET /orders` - List all orders
- `GET /bookings` - List all bookings

---

**Document Generated**: 2025-05-15
**System Architecture**: Multi-tier with separate registration (MongoDB) and operations (PostgreSQL)
