# BusinessDetailsPage - Complete Data Display Guide

## What SHOULD Display

The BusinessDetailsPage has THREE sections that display data:

### Section 1: "Current Profile Information" (Read-Only - Auto-Computed)
Shows data auto-generated from your profile + shop records:
```
┌─ Current Profile Information ─────────┐
│  Country: IN                          │
│  Seller Category: Beauty              │
│  Full Name: Flow User                 │
│  Business Legal Name: Flow Space      │
│  Business Email: user@example.com     │
│  Business Phone: 9688555072           │
│  Date of Birth: 1990-01-01            │
│  Residential Address: A-101 Test Lane │
└───────────────────────────────────────┘
```

**Where this comes from:**
- Stored in database: `user` profile + `shop` records
- Computed by backend via `getSharedData()` function
- Appears in API response as `sharedData` field
- **Frontend displays in gray boxes** (read-only reference)

---

### Section 2: "Seller Type" (Shows Which Group You Are)
Shows your seller category classification:
```
┌─ Seller Type ─────────────────────┐
│  [A] Individual / Freelancer      │
│      Required Documents:          │
│      - GST Certificate (optional) │
└───────────────────────────────────┘
```

**Determines:**
- Which form fields appear in Section 3
- What fields are required
- Business rules for validation

---

### Section 3: "Individual / Freelancer" (Editable Form Fields)
Shows form fields you can edit (based on your seller type):
```
┌─ Group A: Individual / Freelancer ────────────────────┐
│  Legal Full Name: [____________]                      │
│  Date of Birth: [____________]                        │
│  National ID: [____________]                          │
│  Residential Address:                                 │
│    [_________________________________]                │
│  Tax Classification: [____________]                    │
└───────────────────────────────────────────────────────┘
```

**Where this comes from:**
- Stored in database: `seller_business_details.business_detail` (JSONB column)
- Retrieved by backend via `findBusinessDetailsBySellerId()`
- Appears in API response as `businessDetail` field
- **Frontend displays as form fields** (editable)
- **Empty fields mean no data saved yet in DB**

---

## Why Data Might Not Be Showing

### Issue #1: No Seller Categories Assigned
**Symptom:** "No seller category assigned" message shows instead of form

**Root Cause:** `sellerProfile.categories` is null/empty
- Backend won't assign groups
- `activeGroups` becomes empty array
- All form sections are hidden

**How to Fix:**
1. Go to Profileinfo page
2. Fill in "Seller Profile" section with:
   - Country
   - Seller Category (select one or more)
3. Save changes
4. Return to BusinessDetailsPage - form should now appear

### Issue #2: Empty Form Fields (All Fields Show Blank)
**Symptom:** Form renders, but all fields are empty strings

**Root Cause:** `businessDetail` is `{}` (empty object)
- No data has been saved to `seller_business_details` table yet
- **This is NORMAL on first visit** - it's a new form
- Data accumulates as you fill and save the form

**How to Check:**
1. Open Browser DevTools: F12 → Network tab
2. Reload page
3. Find request: `GET /api/business-details/me`
4. Click → Response tab
5. Should see:
   ```json
   {
     "sharedData": { /* populated */ },
     "businessDetail": { },  // ← EMPTY?
     "details": { }
   }
   ```

**This means:**
- ✅ Backend is working correctly
- ✅ You're authenticated and data loaded
- ⚠️ No business details saved in database yet (normal)
- Next: Fill the form and click "Save Changes"

### Issue #3: Some Fields Are Empty, Others Show Values
**Symptom:** Some form fields have saved data, others are blank

**Root Cause:** Partial save - you saved some fields but not all

**This is Normal:** Each field is independent
- You can save emails/phone without filling national ID
- Other fields remain empty until you fill them

---

## Field Type Detection

The form auto-detects input types from field names:

| Field Name Pattern | Input Type | Example |
|-------------------|-----------|---------|
| contains "email" | email field | businessContactEmail |
| contains "phone" | tel field | businessContactPhone |
| contains "date" | date picker | dateOfBirth, licenseExpiryDate |
| contains "address" | textarea | residentialAddress, factoryAddress |
| contains "upload" or "certificate" | file upload | certificateUpload, factoryComplianceCertificate |
| everything else | text input | ownerName, nationalId, legalFullName |

---

## Data Flow Diagram: What Happens When You Open the Page

```
┌─────────────────────────────────────────────────────────────┐
│ 1. YOU OPEN PAGE: BusinessDetailsPage                       │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. FRONTEND: useEffect → loadBusinessDetails()              │
│    - Makes TWO API calls:                                   │
│    - GET /api/profile/me (gets seller profile)             │
│    - GET /api/business-details/me (gets business info)     │
└────────────────────┬────────────────────────────────────────┘
                     │
      ┌──────────────┴───────────────┐
      ▼                              ▼
 ┌─────────────┐            ┌──────────────────┐
 │ API Response│            │ API Response     │
 │ /profile/me │            │ /business-...me  │
 ├─────────────┤            ├──────────────────┤
 │ profile: {  │            │ sharedData: {    │
 │  userId     │            │   country        │
 │  categories │            │   categories     │
 │  email      │            │   ...            │
 │ }           │            │ }                │
 └──────┬──────┘            │ businessDetail:{}│
        │                   │ }                │
        │                   └────────┬─────────┘
        └───────────┬────────────────┘
                    ▼
        ┌────────────────────────┐
        │ FRONTEND: State Update │
        ├────────────────────────┤
        │ setSellerProfile(prof) │
        │ setBusinessDetails({}) │
        │ setBusinessSharedData{}│
        └────────────┬───────────┘
                     │
                     ▼
        ┌────────────────────────┐
        │ COMPUTE: activeGroups  │
        │ From profile.category  │
        │ → Maps to Group A-F    │
        └────────────┬───────────┘
                     │
        ┌────────────┴──────────┐
        ▼                       ▼
    ┌─────────┐            ┌──────────────┐
    │ Has     │            │ No Groups    │
    │ Groups? │            │ Assigned     │
    └────┬────┘            └──────────────┘
         │                        │
         │ YES                    │ NO
         ▼                        ▼
    ┌────────────────────┐   ┌──────────────────┐
    │ RENDER: Form with  │   │ SHOW: Empty State│
    │ sections for each  │   │ "No seller       │
    │ group             │   │  category..."    │
    │ Fields populated  │   └──────────────────┘
    │ from:             │
    │ businessDetails   │
    │ (from state)      │
    └────────────────────┘
```

---

## How to Test & Verify Data Is Loading

### Step 1: Open Browser DevTools
- Press `F12` (or right-click → Inspect)
- Go to "Network" tab

### Step 2: Reload Page
- Press `F5` or `Ctrl+R`
- Watch network requests

### Step 3: Find Business Details API Call
- Look for request named: `business-details...me`
- Click on it

### Step 4: Check Response
- Click "Response" tab
- Should see:
```json
{
  "sharedData": {
    "country": "IN",
    "sellerCategory": ["beauty"],
    "fullName": "Your Name",
    "businessLegalName": "Your Business",
    "businessContactEmail": "your@email.com",
    "businessContactPhone": "+91-xxxxxxxxxx"
  },
  "businessDetail": {
    // EMPTY {} if nothing saved yet, OR
    // Contains: { ownerName, nationalId, ... } if data exists
  }
}
```

### Step 5: Check React State (Optional)
- Install React DevTools browser extension
- Go to "Components" tab
- Find `BusinessDetailsPage` component
- Expand "hooks"
- Check these states:
  - `businessDetails` - should match `businessDetail` from API
  - `sellerProfile` - should have `categories`
  - `businessSharedData` - should have country, categories

---

## What Each State Variable Means

### `businessDetails` State
```typescript
const [businessDetails, setBusinessDetails] = useState({});
```
- **Contains:** User-provided business form data
- **Source:** `businessRes.businessDetail` from API
- **Where stored:** Database table `seller_business_details.business_detail` (JSONB)
- **Persists:** Across page reloads (saved in DB)
- **Editable:** YES - form fields update this

### `businessSharedData` State
```typescript
const [businessSharedData, setBusinessSharedData] = useState({});
```
- **Contains:** Auto-computed profile data (country, categories, name, etc.)
- **Source:** `businessRes.sharedData` from API
- **Where stored:** NOT in business_details table - computed from user/shop records
- **Persists:** Auto-generated each time you open page
- **Editable:** NO - read-only display only

### `sellerProfile` State
```typescript
const [sellerProfile, setSellerProfile] = useState(null);
```
- **Contains:** Your seller profile information
- **Source:** `profileRes.profile` from `/api/profile/me`
- **Where stored:** Multiple tables (users, sellers, shops)
- **Used for:** Computing `activeGroups`
- **Critical field:** `categories` array - determines which form section shows

### `activeGroups` (Computed)
```typescript
const activeGroups = useMemo(
  () => getActiveGroupsFromCategories(getCategoriesFromSeller(sellerProfile)),
  [sellerProfile]
);
```
- **Contains:** Which seller groups apply to you (A, B, C, etc.)
- **Computed from:** `sellerProfile.categories`
- **Example values:** `['A']` or `['B', 'C']`
- **If empty:** Form doesn't render, shows "No category assigned"
- **Determines:** Which form fields appear in Section 3

---

## Complete Group Reference

| Group | Category Name | Example Seller Type | Required Fields |
|-------|---|---|---|
| **A** | individual | Freelancer, Solo seller | 5 fields |
| **B** | business_seller | Registered business | 10 fields |
| **C** | manufacturer | Factory, wholesale | 9 fields |
| **D** | professional_service | Doctor, lawyer, consultant | 8 fields |
| **E** | local_service | Plumber, electrician, salon | 7 fields |
| **F** | online_service | Agency, consulting, SaaS | 9 fields |

---

## Group A (Individual/Freelancer) - Field Details

If your `sellerCategory` maps to Group A, you'll see these fields:

```
1. Legal Full Name
   Type: text input
   Required: YES
   Stored in: businessDetail.legalFullName
   Can Auto-fill from: Profile name

2. Date of Birth
   Type: date picker
   Required: YES
   Stored in: businessDetail.dateOfBirth
   Format: YYYY-MM-DD
   Can Auto-fill from: Profile date

3. National ID
   Type: text input
   Required: YES
   Stored in: businessDetail.nationalId
   Example: ABCDE1234F

4. Residential Address
   Type: textarea
   Required: YES
   Stored in: businessDetail.residentialAddress
   Can Auto-fill from: Profile address

5. Tax Classification
   Type: text input
   Required: YES
   Stored in: businessDetail.taxClassification
   Example: "individual" or "sole_proprietor"
```

---

## Common Issues & Solutions

### "Form Not Showing At All"
1. Check: Are you logged in?
2. Check: Do you have a seller category assigned?
   - Go to Profileinfo → Seller Profile section
   - Select a category and save
   - Return to BusinessDetailsPage
3. Check: DevTools Network → `/business-details/me` response

### "Form Shows But All Fields Are Empty"
1. This is normal - no data saved yet
2. Start filling the form with your information
3. Click "Save Changes" to persist
4. Fields will show values on next page reload

### "Some Fields Show Values, Others Are Empty"
1. Partially saved data
2. Fill in remaining empty fields
3. Click "Save Changes"
4. All fields will persist

### "Getting API Error (401, 403, 404)"
1. 401: Not logged in - check auth
2. 403: Permission denied - check seller status
3. 404: Not found - check seller_id validity

---

## Testing Checklist

- [ ] Page loads without errors
- [ ] "Current Profile Information" section displays (country, name, email, phone)
- [ ] "Seller Type" section shows your group (A, B, C, etc.)
- [ ] Form fields for your group appear (read text labels)
- [ ] Form fields can be edited (type in them)
- [ ] Changes don't persist until you click "Save Changes"
- [ ] After saving, reload page - values still show
- [ ] File upload fields work for certificates
- [ ] Date fields have date picker
- [ ] Email fields validate format
- [ ] Phone fields accept international format

---

## Debug By Modifying BusinessDetailsPage

If you want more visibility, you can add console logging to see exactly what data is being loaded:

**Add this inside `loadBusinessDetails()` function (around line 116):**

```typescript
const loadBusinessDetails = useCallback(async () => {
  if (!token) return;

  try {
    setLoading(true);
    const [profileRes, businessRes] = await Promise.all([
      apiRequest('/api/profile/me', { method: 'GET', token }),
      apiRequest('/api/business-details/me', { method: 'GET', token })
    ]);

    console.log('🔍 DEBUG - Profile Response:', profileRes);
    console.log('🔍 DEBUG - Business Response:', businessRes);

    const profile = profileRes?.profile || {};
    console.log('🔍 DEBUG - Extracted Profile:', profile);
    console.log('🔍 DEBUG - Profile Categories:', profile.categories);

    setSellerProfile(profile);

    const details = businessRes?.businessDetail || businessRes?.details || {};
    const shared = businessRes?.sharedData || {};
    
    console.log('🔍 DEBUG - Extracted businessDetail:', details);
    console.log('🔍 DEBUG - Extracted sharedData:', shared);
    console.log('🔍 DEBUG - businessDetail Keys:', Object.keys(details));
    console.log('🔍 DEBUG - businessDetail Values:', Object.values(details));
    
    setBusinessDetails(details);
    setBusinessSharedData(shared);
    setSharedData(shared);
  } catch (error) {
    console.error('❌ ERROR Loading Business Details:', error);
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

**Then in browser Console (F12), you'll see:**
```
🔍 DEBUG - Profile Response: {profile: {...}, ...}
🔍 DEBUG - Business Response: {sharedData: {...}, businessDetail: {...}}
🔍 DEBUG - businessDetail: {ownerName: "...", nationalId: "..."}
🔍 DEBUG - businessDetail Keys: ['ownerName', 'nationalId', ...]
```

This tells you exactly what data is coming from the API and why fields might be empty.

---

## Next Steps

1. **If form isn't showing:**
   - Go to Profileinfo
   - Assign a seller category
   - Return to BusinessDetailsPage

2. **If form shows but fields are empty:**
   - Fill in the form fields
   - Click "Save Changes"
   - Reload page - values should persist

3. **If you want sample data:**
   - Run: `npm run seed` (in server1 directory)
   - This populates test merchant data
   - Reload page to see populated form

4. **If you're debugging:**
   - Add console.log as shown above
   - Open DevTools Console (F12)
   - Watch what data loads from API
