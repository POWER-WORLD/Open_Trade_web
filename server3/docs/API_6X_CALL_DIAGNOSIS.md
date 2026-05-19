# Delivery Agent Application - API Call Diagnosis Guide

## Issue
When submitting the delivery agent application form, the API is being called **6 times** instead of once.

## Changes Made
Added comprehensive logging to trace the exact flow:

### Frontend (deliver3):
- `DeliveryAgentApplicationForm.tsx` - Logs form submission steps
- `PublicEntryPage.tsx` - Logs file uploads and API calls
- `services/applications.ts` - Logs API request details
- `services/http.ts` - Logs HTTP request/response

### Backend (server3):
- `application.controller.ts` - Logs each incoming request

## How to Diagnose

### Step 1: Check Browser Console
1. Open DevTools (F12)
2. Go to **Console** tab
3. Filter by `[DeliveryAgentApplicationForm]`, `[handleSubmitApplication]`, `[submitApplication]`, `[apiRequest]`
4. Submit the form and observe the logs

### Step 2: Check Browser Network Tab
1. Open DevTools (F12)
2. Go to **Network** tab
3. Filter by `delivery-agent` or `service-executor`
4. Submit the form
5. Count actual POST requests made

### Step 3: Check Server Logs
1. Terminal where server3 is running
2. Look for `[submitDeliveryApplicationController]` logs
3. Count how many times "request received" appears
4. Note timestamps to correlate with frontend

### Step 4: Check Backend Database
```javascript
// In MongoDB console for server3 database
db.delivery_agent_applications.find().count()
// Should be 1, not 6, after submission
```

## Possible Root Causes

### Cause #1: React Component Re-renders
- **Sign**: 2x calls (StrictMode double rendering)
- **Check**: Look for `handleSubmit called` appearing twice in logs

### Cause #2: Multiple Form Handlers
- **Sign**: Multiple `handleSubmitApplication` logs
- **Check**: Verify `onSubmit` prop is not being called multiple times

### Cause #3: Retry Logic
- **Sign**: Same request repeated with delays
- **Check**: Look for pattern in network tab timestamps

### Cause #4: Browser Behavior
- **Sign**: Requests made in quick succession
- **Check**: Timestamps in console logs

### Cause #5: Middleware/Interceptor
- **Sign**: Backend logs show 6 requests
- **Check**: Look for common request/response middleware

## Expected Behavior (Single Submission)
```
[DeliveryAgentApplicationForm] handleSubmit called, currentStep: 3
[DeliveryAgentApplicationForm] Submitting application
[DeliveryAgentApplicationForm] Documents to upload: 3 documents
[handleSubmitApplication] Starting submission for role: delivery-agent
[handleSubmitApplication] Uploading file: profile_photo.jpg
[handleSubmitApplication] File uploaded: ...
[handleSubmitApplication] Uploading file: government_id.pdf
[handleSubmitApplication] File uploaded: ...
[handleSubmitApplication] Uploading file: driving_license.pdf
[handleSubmitApplication] File uploaded: ...
[handleSubmitApplication] All files uploaded. Calling submitApplication with 3 uploads
[submitApplication] Starting API call to: /applications/delivery-agent
[apiRequest] POST http://localhost:5003/api/applications/delivery-agent
[apiRequest] Response status: 201
[apiRequest] Response data received
[submitApplication] API response received: {applicationNumber: "DLV-APP-...", status: "pending", ...}
[handleSubmitApplication] Application submitted. Result: {...}
[DeliveryAgentApplicationForm] onSubmit completed successfully

// Backend
[submitDeliveryApplicationController] Delivery application submission request received
[submitDeliveryApplicationController] Email: user@example.com
[submitDeliveryApplicationController] Uploads count: 3
[submitDeliveryApplicationController] Delivery application submitted successfully
```

## After Diagnosis

Once you identify the cause, run:
```bash
cd deliver3
npm run build
npm run start  # or npm run dev for development
```

Then test the form submission again with the browser console open.

## Report Findings
Share the console logs and network requests that show the 6x calls pattern.
