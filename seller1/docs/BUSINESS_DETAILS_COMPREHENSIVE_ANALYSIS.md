# BusinessDetailsPage - Comprehensive Data Flow Analysis

## Executive Summary
**Why Form Fields Appear Empty:**

The form fields in BusinessDetailsPage appear empty because:
1. **Frontend loads data correctly** from the API response
2. **State is properly initialized** with `businessDetails` (from API)
3. **Field rendering relies on state values** (`businessDetails[field] || ''`)
4. **Fields appear empty when:**
   - API returns `businessDetail: {}` (empty object - no data saved yet)
   - User's seller profile has no categories assigned (activeGroups is empty)
   - Seed data was not run or user hasn't filled in business details yet

---

## Part 1: API Response Structure

### Endpoint: `GET /api/business-details/me`

**Full Response Format:**
```json
{
  "sharedData": {
    "country": "IN",
    "countryCode": "IN",
    "sellerCategory": ["beauty"],
    "fullName": "Flow User",
    "dateOfBirth": "1990-01-01",
    "businessLegalName": "Flow Space",
    "businessContactEmail": "user@example.com",
    "businessContactPhone": "9688555072",
    "residentialAddress": "A-101 Test Lane",
    "businessAddress": "B-202 Business Lane",
    "shopAddress": "B-202 Business Lane",
    "registeredBusinessAddress": "B-202 Business Lane",
    "registeredOfficeAddress": "B-202 Business Lane",
    "userId": "UR-XXX",
    "sellerId": "SHP-XXX",
    "shopId": "SHP-XXX"
  },
  "businessDetail": {
    "ownerName": "Flow User",
    "nationalId": "ABCDE1234F",
    "taxClassification": "individual",
    "certificates": [
      {
        "certificateName": "GST Certificate",
        "providerName": "Government of India",
        "documentStatus": "Verified",
        "fileName": "gst_cert.pdf",
        "fileType": "pdf",
        "fileUrl": "https://cdn.example.com/..."
      }
    ]
  },
  "details": {}  // Alias for businessDetail
}
```

### Response Field Breakdown:

**sharedData** (auto-generated from user + shop profile):
| Field | Source | Purpose |
|-------|--------|---------|
| `country` / `countryCode` | Normalized from user/shop | Country filter (IN, US, UK, AE) |
| `sellerCategory` | From shop.categories array | Determines active groups (A-F) |
| `fullName` | From user profile | Display in read-only section |
| `dateOfBirth` | From user profile | Converted to YYYY-MM-DD |
| `businessLegalName` | From shop.space_name | Display in read-only section |
| `businessContactEmail` | From shop or user | Display in read-only section |
| `businessContactPhone` | From shop or user | Display in read-only section |
| Various addresses | From user/shop records | Display in read-only section |
| `userId`, `sellerId`, `shopId` | Auth context | For API calls |

**businessDetail** (user-provided, stored in DB):
- All dynamic fields based on seller group (A-F)
- Can include certificates array
- Stores custom fields and form responses
- **Empty object `{}` if no data saved yet**

---

## Part 2: Backend Implementation

### Route: `GET /api/business-details/me`

**File:** [server1/src/routes/businessDetailsRoutes.js](../server1/src/routes/businessDetailsRoutes.js)
```javascript
router.get('/me', requireAuth, asyncHandler(businessDetailsController.getMyBusinessDetails));
```

### Controller: `businessDetailsController.getMyBusinessDetails()`

**File:** [server1/src/modules/account/controllers/businessDetailsController.js](../server1/src/modules/account/controllers/businessDetailsController.js)

```javascript
getMyBusinessDetails = async (req, res) => {
  const sellerId = req.auth.seller_id || req.auth.user_id;
  const result = await this.businessDetailsService.getMyBusinessDetails({
    userId: req.auth.user_id,
    sellerId
  });
  return res.json(result);
};
```

### Service: `businessDetailsService.getMyBusinessDetails()`

**File:** [server1/src/modules/account/services/businessDetailsService.js](../server1/src/modules/account/services/businessDetailsService.js)

```javascript
async getMyBusinessDetails({ userId, sellerId }) {
  // 1. Fetch user record
  const user = await this.accountRepository.findUserByOwner(userId, sellerId);
  if (!user) throw new AppError(404, 'User not found');

  // 2. Fetch shop record
  const shop = await this.accountRepository.findShopByUserId(userId, sellerId);
  if (!shop) throw new AppError(404, 'Shop not found');

  // 3. Fetch business details from DB
  const businessDetails = await this.accountRepository.findBusinessDetailsBySellerId(sellerId);
  const businessDetail = businessDetails?.business_detail || businessDetails?.details || {};

  // 4. Compute sharedData from user/shop
  return {
    sharedData: getSharedData({ user, shop }),  // Auto-generated
    businessDetail,                              // From DB (empty if not saved)
    details: businessDetail                      // Alias
  };
}
```

### Repository: `findBusinessDetailsBySellerId()`

**File:** [server1/src/modules/account/repositories/accountRepository.js](../server1/src/modules/account/repositories/accountRepository.js)

```javascript
async findBusinessDetailsBySellerId(sellerId) {
  const { rows } = await pgPool.query(
    `SELECT * FROM seller_business_details
     WHERE seller_id = $1
     LIMIT 1`,
    [sellerId]
  );
  return rows[0] || null;  // Returns null if no record
}
```

### Database Schema: `seller_business_details` Table

**File:** [server1/src/database/initSchema.js](../server1/src/database/initSchema.js#L420)

```sql
CREATE TABLE IF NOT EXISTS seller_business_details (
  seller_id VARCHAR(32) PRIMARY KEY,
  business_detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_seller_business_details_business_detail_object
    CHECK (jsonb_typeof(business_detail) = 'object')
);
```

**Key Points:**
- `seller_id` is PRIMARY KEY (one record per seller)
- `business_detail` is JSONB column storing all user-provided fields
- Defaults to empty JSON object `{}`
- No predefined columns for business fields (all stored in JSONB)

---

## Part 3: Frontend Data Flow

### BusinessDetailsPage.tsx - Data Loading

**File:** [seller1/src/pages/settings/BusinessDetailsPage.tsx](../seller1/src/pages/settings/BusinessDetailsPage.tsx#L116)

#### State Initialization:
```typescript
const [businessDetails, setBusinessDetails] = useState<BusinessDetailsData>({});
const [sellerProfile, setSellerProfile] = useState<any>(null);
const [businessSharedData, setBusinessSharedData] = useState<any>({});
const [sharedData, setSharedData] = useState<any>({}); // Backward compat
```

#### Load Function:
```typescript
const loadBusinessDetails = useCallback(async () => {
  if (!token) return;

  try {
    setLoading(true);
    const [profileRes, businessRes] = await Promise.all([
      apiRequest('/api/profile/me', { method: 'GET', token }),
      apiRequest('/api/business-details/me', { method: 'GET', token })
    ]);

    const profile = profileRes?.profile || {};
    setSellerProfile(profile);

    // KEY LINE: Extract businessDetail or details from response
    const details = businessRes?.businessDetail || businessRes?.details || {};
    const shared = businessRes?.sharedData || {};
    
    setBusinessDetails(details);        // ← Form gets these values
    setBusinessSharedData(shared);
    setSharedData(shared);
  } catch (error) {
    toast({
      title: 'Load Failed',
      description: (error as Error).message,
      variant: 'destructive'
    });
  } finally {
    setLoading(false);
  }
}, [token, toast]);
```

### Computing Active Groups:

```typescript
const activeGroups = useMemo(
  () => getActiveGroupsFromCategories(getCategoriesFromSeller(sellerProfile)),
  [sellerProfile]
);
```

**What `getCategoriesFromSeller()` does:**
- Checks `sellerProfile.categories` (array)
- Falls back to `sellerProfile.category` (string)
- Returns empty array `[]` if neither exists
- **⚠️ If activeGroups is empty, NO FORM FIELDS ARE RENDERED**

### Field Rendering:

```typescript
const fieldMetadata: FieldMeta[] = useMemo(() => {
  const meta: FieldMeta[] = [];
  activeGroups.forEach((group: string) => {
    const fields = requiredFieldsByGroup[group] || [];
    fields.forEach((field: string) => {
      // Generate metadata for each field
      meta.push({ field, label, isRequired: true, type, group });
    });
  });
  return meta.sort((a, b) => {
    if (a.group !== b.group) return a.group.localeCompare(b.group);
    return a.field.localeCompare(b.field);
  });
}, [activeGroups, requiredFieldsByGroup]);
```

### Form Input Rendering:

```typescript
<FormInput
  type="email"
  label={label}
  value={businessDetails[field] || ''}  // ← Gets value from state
  onChange={(e) => handleFieldChange(field, e.target.value)}
  disabled={saving}
  placeholder={`Enter ${label.toLowerCase()}`}
/>
```

---

## Part 4: Field Mappings - businessDetailsConfig.ts

**File:** [seller1/src/config/businessDetailsConfig.ts](../seller1/src/config/businessDetailsConfig.ts)

### Category-to-Group Mapping:
```javascript
CATEGORY_TO_GROUP = {
  // GROUP A: Individual / Solo
  individual_retail: 'A',
  freelancer: 'A',
  digital_product: 'A',

  // GROUP B: Registered Business
  business_seller: 'B',
  private_label: 'B',
  dropshipper: 'B',

  // GROUP C: Manufacturing
  manufacturer: 'C',
  wholesaler: 'C',
  import_export: 'C',

  // GROUP D: Licensed Professional
  professional_service: 'D',

  // GROUP E: Local Physical Service
  local_service: 'E',
  in_shop_service: 'E',

  // GROUP F: Online / Agency / Enterprise
  online_service: 'F',
  agency: 'F',
  consulting_firm: 'F',
  enterprise_service: 'F'
}
```

### Required Fields Per Group:

| Group | Category | Required Fields |
|-------|----------|-----------------|
| **A** | Individual/Freelancer | legalFullName, dateOfBirth, nationalId, residentialAddress, taxClassification |
| **B** | Registered Business | businessLegalName, businessRegistrationNumber, gstTaxId, companyType, yearOfRegistration, registeredBusinessAddress, authorizedSignatoryName, authorizedSignatoryIdProof, businessContactEmail, businessContactPhone |
| **C** | Manufacturing | businessLegalName, manufacturingLicenseNumber, factoryAddress, warehouseAddress, gstTaxId, companyType, yearOfEstablishment, authorizedSignatoryName, factoryComplianceCertificate |
| **D** | Licensed Professional | legalFullName, professionalLicenseNumber, issuingAuthority, licenseExpiryDate, professionalCertificationUpload, officeAddress, serviceArea, yearsOfExperience |
| **E** | Local Service | shopLegalName, shopAddress, tradeLicenseNumber, ownerName, yearsInOperation, serviceRadiusKm, workingHours |
| **F** | Online/Agency/Enterprise | businessLegalName, businessRegistrationNumber, taxId, companyType, registeredOfficeAddress, teamSize, yearsInOperation, primaryServiceCategory, authorizedSignatoryName |

---

## Part 5: Why Data Doesn't Display

### Root Causes:

#### **1. No Categories Assigned to Seller**
**Symptom:** Form not rendered at all
```typescript
if (activeGroups.length === 0) {
  return (
    <div className="text-center py-12 text-gray-500">
      <p>No seller category assigned. Please update your profile category first.</p>
    </div>
  );
}
```

**Check:** Verify `sellerProfile.categories` or `sellerProfile.category` is set

---

#### **2. API Returns Empty businessDetail**
**Symptom:** Form renders but all fields are empty
```json
{
  "sharedData": { /* populated */ },
  "businessDetail": {},  // ← Empty!
  "details": {}
}
```

**Why:** No data has been saved to `seller_business_details` table yet

**Evidence:** From database:
```sql
SELECT * FROM seller_business_details WHERE seller_id = 'SHP-XXX';
-- Returns: NULL (no record) or { business_detail: '{}' }
```

---

#### **3. Field Names Mismatch**
**Symptom:** Form renders, but specific fields stay empty
```typescript
value={businessDetails[field] || ''}
```

If `field = 'legalFullName'` but API returned `'legalFullname'` (lowercase 'n'):
- Value will be empty string
- UI shows nothing

**Check:** Verify field names match exactly with camelCase

---

#### **4. Page Still Loading**
**Symptom:** Blank page or spinner showing
```typescript
if (loading) {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <LoadingSpinner size="lg" />
      <p>Loading business details...</p>
    </div>
  );
}
```

**Check:** Wait for `loading` state to become `false`

---

## Part 6: Example Data from Seeds

**File:** [server1/scripts/seed-five-shops.mjs](../server1/scripts/seed-five-shops.mjs#L464)

### Seed Data Structure:
```javascript
await callApi('/api/business-details/me', {
  method: 'PUT',
  token,
  body: {
    ownerName: seed.fullName,
    legalFullName: seed.fullName,
    dateOfBirth: '1993-08-15',
    businessLegalName: `${seed.spaceName} Pvt Ltd`,
    taxRegistrationNumber: `GSTIN${randomDigits(10)}`,
    businessRegistrationNumber: `BRN${randomDigits(10)}`,
    businessType: seed.spaceType,
    businessContactEmail: email,
    businessContactPhone: phone,
    residentialAddress: `House ${index + 10}, ${seed.city}`,
    businessAddress: `Plot ${120 + index}, Business Avenue, ${seed.city}`,
    registeredOfficeAddress: `Plot ${120 + index}, Business Avenue, ${seed.city}`,
    employeeCount: 12 + index,
    annualTurnoverBand: '10L-50L',
    websiteUrl: `https://${seed.key}.example.com`,
    gstRegistered: true,
    onboardingCompletedBy: 'seed-script'
  }
});
```

### After Seed, API Returns:
```json
{
  "message": "Business details updated successfully",
  "sharedData": {
    "country": "IN",
    "countryCode": "IN",
    "sellerCategory": ["beauty"],
    "fullName": "Merchant User 1",
    "businessLegalName": "Blue Merchant Store Pvt Ltd",
    "businessContactEmail": "user1@example.com",
    "businessContactPhone": "+91-98765-43210"
  },
  "businessDetail": {
    "ownerName": "Merchant User 1",
    "legalFullName": "Merchant User 1",
    "dateOfBirth": "1993-08-15",
    "businessLegalName": "Blue Merchant Store Pvt Ltd",
    "taxRegistrationNumber": "GSTIN1234567890",
    "businessRegistrationNumber": "BRN1234567890",
    "businessType": "merchant",
    "businessContactEmail": "user1@example.com",
    "businessContactPhone": "+91-98765-43210",
    "residentialAddress": "House 11, City1",
    "businessAddress": "Plot 121, Business Avenue, City1",
    "registeredOfficeAddress": "Plot 121, Business Avenue, City1",
    "employeeCount": 13,
    "annualTurnoverBand": "10L-50L",
    "websiteUrl": "https://key1.example.com",
    "gstRegistered": true,
    "onboardingCompletedBy": "seed-script"
  }
}
```

---

## Part 7: Data Separation - sharedData vs businessDetail

### SHARED_FIELDS (backend logic):
```javascript
const SHARED_FIELDS = new Set([
  'country',
  'sellerCategory',
  'legalFullName',
  'dateOfBirth',
  'businessLegalName',
  'businessContactEmail',
  'businessContactPhone',
  'residentialAddress',
  'businessAddress',
  'shopAddress',
  'registeredBusinessAddress',
  'registeredOfficeAddress'
]);
```

### Backend Sanitization Logic:

```javascript
const sanitizeDetailsPayload = (payload = {}) => {
  const details = {};

  Object.entries(payload).forEach(([key, value]) => {
    // SKIP shared fields
    if (SHARED_FIELDS.has(key)) return;

    // Special handling for certificates
    if (key === 'certificates') {
      details.certificates = Array.isArray(value)
        ? value.map((item) => {
            const next = item && typeof item === 'object' ? { ...item } : {};
            delete next.fileData;
            if (typeof next.fileUrl === 'string') {
              next.fileUrl = next.fileUrl.trim();
            }
            return next;
          })
        : [];
      return;
    }

    // All other fields → businessDetail
    details[key] = value;
  });

  return details;
};
```

### PUT Request Flow:

**Frontend sends:**
```json
{
  "legalFullName": "John Doe",        // Will be extracted by backend
  "dateOfBirth": "1990-01-01",        // Will be extracted by backend
  "nationalId": "ABCD1234F",          // Will be stored in businessDetail
  "residentialAddress": "123 Main St" // Will be extracted by backend
}
```

**Backend processes:**
1. Extract SHARED_FIELDS → ignore/reconstruct from user/shop
2. Store rest → businessDetail
3. Regenerate sharedData from user/shop records

**Response sent back:**
```json
{
  "sharedData": {
    // Reconstructed from user/shop, not from request
    "legalFullName": "John Doe",          // From user profile
    "businessLegalName": "Store Name",    // From shop record
    "residentialAddress": "Current addr"  // From user address
  },
  "businessDetail": {
    "nationalId": "ABCD1234F",    // Stored in DB
    "taxClassification": "individual",
    // All custom fields
  }
}
```

---

## Part 8: Complete Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        USER OPENS FORM                               │
└─────────────────────┬───────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 1. Frontend: loadBusinessDetails()                                  │
│    - GET /api/profile/me                                            │
│    - GET /api/business-details/me                                   │
└─────────────────────┬───────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 2. Backend: businessDetailsController.getMyBusinessDetails()        │
│    - Extract sellerId from auth token                               │
│    - Call businessDetailsService                                    │
└─────────────────────┬───────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 3. Service: getMyBusinessDetails()                                  │
│    Step A: Find user record from seller_users table                │
│    Step B: Find shop record from MongoDB (SellerShop)              │
│    Step C: Find business details from seller_business_details      │
│    Step D: Compute sharedData from user + shop                     │
│    Step E: Extract businessDetail from JSONB column                │
└─────────────────────┬───────────────────────────────────────────────┘
                      │
          ┌───────────┴────────────┐
          ▼                        ▼
    ┌──────────────┐          ┌──────────────────┐
    │ User Record  │          │ Shop Record      │
    ├──────────────┤          ├──────────────────┤
    │ user_id      │          │ seller_id        │
    │ full_name    │          │ space_name       │
    │ email        │          │ business_email   │
    │ phone        │          │ business_phone   │
    │ address      │          │ categories[]     │
    └──────────────┘          └──────────────────┘
          │                         │
          └───────────┬─────────────┘
                      ▼
            ┌──────────────────────┐
            │ getSharedData()       │
            ├──────────────────────┤
            │ Normalize country    │
            │ Extract categories   │
            │ Map addresses        │
            │ Get contact info     │
            └────────┬─────────────┘
                     │
        ┌────────────┴────────────┐
        ▼                         ▼
    ┌──────────────┐        ┌──────────────┐
    │ sharedData   │        │ businessDetail
    ├──────────────┤        ├──────────────┤
    │ country      │        │ customFields │
    │ categories[] │        │ certificates │
    │ addresses    │        │ ... (JSONB)  │
    │ ...          │        │              │
    └──────────────┘        └──────────────┘
        │                         │
        └────────────┬────────────┘
                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 4. Return Response:                                                 │
│ {                                                                   │
│   "sharedData": { ... },                                            │
│   "businessDetail": { ... },                                        │
│   "details": { ... }  // Alias                                      │
│ }                                                                   │
└─────────────────────┬───────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 5. Frontend: State Update                                           │
│    setSellerProfile(profile)                                        │
│    setBusinessDetails(businessDetail)                               │
│    setBusinessSharedData(sharedData)                                │
└─────────────────────┬───────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 6. Compute activeGroups                                            │
│    getCategoriesFromSeller(sellerProfile)                          │
│      → Gets categories from profile                                │
│    getActiveGroupsFromCategories(categories)                       │
│      → Maps each category to group A-F                             │
│    Result: activeGroups = ['A'] or ['B', 'C'] etc.                │
└─────────────────────┬───────────────────────────────────────────────┘
                      │
        ┌─────────────┴──────────────┐
        ▼                            ▼
   ┌─────────────┐          ┌────────────────┐
   │ activeGroups│          │ Empty State?   │
   │ empty?      │          │ (no categories)│
   └──────┬──────┘          └────────────────┘
          │ NO
          ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 7. Render Form                                                      │
│    For each group in activeGroups:                                 │
│      For each field in GROUP_REQUIRED_FIELDS[group]:              │
│        Render <FormInput>                                          │
│          value={businessDetails[field] || ''}                      │
└─────────────────────┬───────────────────────────────────────────────┘
                      │
        ┌─────────────┴──────────────────────────────┐
        ▼                                            ▼
   ┌─────────────────────┐          ┌──────────────────────┐
   │ businessDetail has  │          │ businessDetail is   │
   │ data (from seed)    │          │ {} (empty)           │
   ├─────────────────────┤          ├──────────────────────┤
   │ Fields populated ✓  │          │ Fields show empty ✗  │
   │                     │          │                      │
   │ "ownerName"         │          │ legalFullName: ""    │
   │ "nationalId"        │          │ dateOfBirth: ""      │
   │ "taxClassification" │          │ nationalId: ""       │
   └─────────────────────┘          └──────────────────────┘
```

---

## Part 9: Troubleshooting Checklist

### To Debug Empty Form Fields:

#### 1. **Check Browser DevTools Network Tab:**
   - Make request to `GET /api/business-details/me`
   - View Response tab
   - Verify `businessDetail` contains data (not empty `{}`)

#### 2. **Check Frontend State in React DevTools:**
   - Open React DevTools Profiler
   - Find `BusinessDetailsPage` component
   - Check state:
     - `businessDetails` - should match API response
     - `sellerProfile` - should have categories
     - `sharedData` - should have country, categories

#### 3. **Check Database:**
   ```sql
   SELECT * FROM seller_business_details 
   WHERE seller_id = 'SHP-<seller_id>';
   -- If empty, no data has been saved yet
   ```

#### 4. **Check Seller Profile Categories:**
   ```sql
   SELECT categories, space_type FROM sellers 
   WHERE seller_id = 'SHP-<seller_id>';
   -- If categories is null/empty, activeGroups will be empty
   ```

#### 5. **Run Seed Script to Populate Data:**
   ```bash
   npm run seed  # In server1 directory
   # This creates sample business details for all merchants
   ```

#### 6. **Verify API Response Structure:**
   - Response should have: `sharedData`, `businessDetail`, `details`
   - If response has different structure, frontend extraction fails
   - Check: `businessRes?.businessDetail || businessRes?.details || {}`

#### 7. **Check Field Names Match:**
   - Config file defines: `'legalFullName'`, `'dateOfBirth'`, etc.
   - API response must return exact same camelCase names
   - Database stores in JSONB with same keys

---

## Part 10: Type Safety & Interfaces

### Frontend Types (BusinessDetailsPage.tsx):
```typescript
interface BusinessDetailsData {
  [key: string]: any;
}

interface FieldMeta {
  field: string;
  label: string;
  isRequired: boolean;
  type: 'text' | 'email' | 'phone' | 'number' | 'date' | 'select' | 'file' | 'textarea';
  group: string;
}
```

### API Types (conceptual):
```typescript
// Request (PUT)
{
  [fieldName: string]: any  // Flexible - sanitized by backend
}

// Response (GET/PUT)
{
  sharedData: {
    country: string;
    countryCode: string;
    sellerCategory: string[];
    fullName: string;
    dateOfBirth: string;
    businessLegalName: string;
    businessContactEmail: string;
    businessContactPhone: string;
    residentialAddress: string;
    businessAddress: string;
    shopAddress: string;
    registeredBusinessAddress: string;
    registeredOfficeAddress: string;
    userId: string;
    sellerId: string;
    shopId: string;
  };
  businessDetail: Record<string, any>;
  details: Record<string, any>;  // Alias
  message?: string;  // On PUT/DELETE
}
```

---

## Part 11: File Reference Map

### Backend (server1)
| File | Purpose |
|------|---------|
| [src/routes/businessDetailsRoutes.js](../server1/src/routes/businessDetailsRoutes.js) | Route definitions (GET/PUT/DELETE /me) |
| [src/modules/account/controllers/businessDetailsController.js](../server1/src/modules/account/controllers/businessDetailsController.js) | Request handlers |
| [src/modules/account/services/businessDetailsService.js](../server1/src/modules/account/services/businessDetailsService.js) | Business logic (getSharedData, sanitize) |
| [src/modules/account/repositories/accountRepository.js](../server1/src/modules/account/repositories/accountRepository.js) | DB queries |
| [src/modules/account/dtos/businessDetailsSchemas.js](../server1/src/modules/account/dtos/businessDetailsSchemas.js) | Zod validation schema |
| [src/database/initSchema.js](../server1/src/database/initSchema.js) | Table definition |
| [API_ENDPOINT_SENDER_RESPONSE_DATA.md](../server1/API_ENDPOINT_SENDER_RESPONSE_DATA.md) | API documentation |

### Frontend (seller1)
| File | Purpose |
|------|---------|
| [src/pages/settings/BusinessDetailsPage.tsx](../seller1/src/pages/settings/BusinessDetailsPage.tsx) | Main page component |
| [src/config/businessDetailsConfig.ts](../seller1/src/config/businessDetailsConfig.ts) | Field mappings, groups, config |
| [src/services/apiClient.ts](../seller1/src/services/apiClient.ts) | HTTP client |

### Scripts & Docs
| File | Purpose |
|------|---------|
| [server1/scripts/seed-five-shops.mjs](../server1/scripts/seed-five-shops.mjs) | Sample data seeding |
| [server1/docs/CARD_INFORMATION_AUDIT.md](../buyer2/docs/CARD_INFORMATION_AUDIT.md) | Payment/business info structure |

---

## Conclusion

**The form appears empty because:**

1. **Most Common:** API returns `businessDetail: {}` (no data saved yet)
   - **Solution:** Use seed script or manually fill form and save

2. **Second Most Common:** User has no seller category assigned
   - **Solution:** Verify `sellerProfile.categories` is populated

3. **API Response Mismatch:** Field names don't match between frontend expectations and API response
   - **Solution:** Check field names are camelCase and match config

4. **Network Issue:** API call fails silently
   - **Solution:** Check browser DevTools Network tab for 4xx/5xx errors

The data flow is properly implemented - the issue is almost always **no data in the database yet** or **missing seller category**.
