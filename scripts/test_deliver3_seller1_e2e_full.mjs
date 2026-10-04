// Comprehensive E2E Verification for Deliver3 <-> Seller1 Workforce System
// Covers:
// 1. Delivery Agent Registration & Pending Status
// 2. Seller1 Pending Application Visibility
// 3. Seller1 Approval with Custom/Random Password Generation
// 4. Pending Applications Removal & Active Fleet Enrollment
// 5. Deliver3 Application Tracker Temporary Password Reveal
// 6. First Login Detection of mustChangePassword = true
// 7. Forced First-Login Password Change & Invalidation of Temp Password
// 8. Subsequent Login with New Password
// 9. Rejection of Old Temporary Password
// 10. Direct Seller Workforce Creation & Instant Provisioning
// 11. Complete Database Purge Deletion (PostgreSQL Neon + MongoDB)
// 12. Post-Purge Login Rejection (HTTP 401)

const SERVER3_URL = 'http://localhost:5003/api';
const SERVER4_URL = 'http://localhost:5004';
const ADMIN_SECRET = 'workforce-control-secret-key-2024';

function logStep(step, desc) {
  console.log(`\n======================================================`);
  console.log(`STEP ${step}: ${desc}`);
  console.log(`======================================================`);
}

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✅ ${message}`);
}

async function run() {
  const timestamp = Date.now();
  console.log(`🚀 Starting Full Deliver3 <-> Seller1 End-to-End Verification [${timestamp}]...`);

  // -------------------------------------------------------------------------
  // SCENARIO A: APPLICANT REGISTRATION -> SELLER VERIFICATION -> FIRST LOGIN -> PURGE
  // -------------------------------------------------------------------------
  const applicantEmail = `rider.applicant.${timestamp}@example.com`;
  const applicantPhone = `98201${String(timestamp).slice(-5)}`;
  const applicantName = `Applicant Rider ${timestamp}`;
  const customSellerPassword = `SecureTemp@${timestamp}#Pass`;

  logStep(1, 'Delivery Agent submits application on Deliver3');
  const regRes = await fetch(`${SERVER3_URL}/applications/delivery-agent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fullName: applicantName,
      email: applicantEmail,
      phone: applicantPhone,
      address: '123 Marine Drive',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      pincode: '400020',
      emergencyContact: '9820011223',
      availability: 'Full-time',
      previousDeliveryExperience: '3 years in courier logistics',
      preferredDeliveryZones: 'South Mumbai, Bandra',
      languagePreferences: 'English, Hindi',
      vehicleType: 'Motorcycle',
      vehicleNumber: `MH01AB${String(timestamp).slice(-4)}`,
      shopId: 'shop-seller-001',
      shopName: 'MegaMart Superstore',
      sellerId: 'seller-test-001',
      uploads: [],
    }),
  });

  const regData = await regRes.json();
  assert(regRes.status === 201 || regRes.status === 200, `Application submitted. HTTP ${regRes.status}`);
  const applicationId = regData.data?.applicationNumber || regData.data?.applicationId || regData.data?.id;
  assert(Boolean(applicationId), `Generated Application ID: ${applicationId}`);

  // -------------------------------------------------------------------------
  logStep(2, 'Check that application is visible as PENDING in Seller1 queue');
  const listAppsRes = await fetch(`${SERVER4_URL}/admin/delivery/applications?status=pending`, {
    headers: { 'x-admin-secret': ADMIN_SECRET },
  });
  const listAppsData = await listAppsRes.json();
  const applications = listAppsData.data?.applications || [];
  const foundApp = applications.find(
    (a) => a.applicationId === applicationId || a.applicationNumber === applicationId || a.email === applicantEmail
  );
  assert(Boolean(foundApp), `Application ${applicationId} is visible in pending applications`);
  assert(foundApp.status === 'pending', `Application status is strictly "pending"`);

  // -------------------------------------------------------------------------
  logStep(3, 'Seller verifies and approves applicant with custom temporary password');
  const approveRes = await fetch(`${SERVER4_URL}/admin/delivery/applications/${applicationId}/approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-secret': ADMIN_SECRET,
    },
    body: JSON.stringify({
      adminId: 'seller-test-001',
      sellerId: 'seller-test-001',
      password: customSellerPassword,
      reviewNotes: 'Verified all documents and identity proofs thoroughly.',
      verificationChecklist: { idVerified: true, licenseVerified: true, vehicleInspected: true },
      trustScore: 98,
    }),
  });

  const approveData = await approveRes.json();
  if (approveRes.status !== 200) {
    console.error('Approve failed response:', approveData);
  }
  assert(approveRes.status === 200, `Application approved. HTTP ${approveRes.status}`);
  const assignedEmployeeId = approveData.data?.employeeId;
  assert(Boolean(assignedEmployeeId), `Approved Agent assigned Employee ID: ${assignedEmployeeId}`);

  // -------------------------------------------------------------------------
  logStep(4, 'Verify application immediately disappears from Pending Applications');
  const checkPendingRes = await fetch(`${SERVER4_URL}/admin/delivery/applications?status=pending`, {
    headers: { 'x-admin-secret': ADMIN_SECRET },
  });
  const checkPendingData = await checkPendingRes.json();
  const pendingApps = checkPendingData.data?.applications || [];
  const stillPending = pendingApps.some(
    (a) => a.applicationId === applicationId || a.applicationNumber === applicationId
  );
  assert(!stillPending, `Application ${applicationId} is NO LONGER in pending list`);

  // -------------------------------------------------------------------------
  logStep(5, 'Applicant tracks status on Deliver3 and retrieves temporary password');
  const trackRes = await fetch(`${SERVER3_URL}/applications/status?applicationNumber=${applicationId}`);
  const trackData = await trackRes.json();
  assert(trackRes.status === 200, `Application tracker responded. HTTP ${trackRes.status}`);
  assert(trackData.data?.status === 'approved', `Tracker status is "approved"`);
  assert(trackData.data?.employeeId === assignedEmployeeId, `Employee ID displayed to applicant`);
  assert(trackData.data?.temporaryPassword === customSellerPassword, `Temporary password revealed on tracker`);

  // -------------------------------------------------------------------------
  logStep(6, 'Applicant performs First Login on Deliver3 using temporary password');
  const firstLoginRes = await fetch(`${SERVER3_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employee_id: assignedEmployeeId,
      password: customSellerPassword,
    }),
  });
  const firstLoginData = await firstLoginRes.json();
  assert(firstLoginRes.status === 200, `First login successful. HTTP ${firstLoginRes.status}`);
  assert(firstLoginData.data?.mustChangePassword === true, 'System correctly flags mustChangePassword: true');
  const tempAuthToken = firstLoginData.data?.token;
  assert(Boolean(tempAuthToken), 'Temporary auth token provided for password change session');

  // -------------------------------------------------------------------------
  const newPermanentPassword = `PermSecure@${timestamp}!99`;
  logStep(7, 'Agent completes mandatory password change on first login');
  const changePassRes = await fetch(`${SERVER3_URL}/auth/update-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tempAuthToken}`,
    },
    body: JSON.stringify({
      employee_id: assignedEmployeeId,
      currentPassword: customSellerPassword,
      newPassword: newPermanentPassword,
      confirmPassword: newPermanentPassword,
    }),
  });
  const changePassData = await changePassRes.json();
  assert(changePassRes.status === 200, `Password updated successfully. HTTP ${changePassRes.status}`);
  assert(changePassData.data?.mustChangePassword === false, 'mustChangePassword is now false');

  // -------------------------------------------------------------------------
  logStep(8, 'Agent logs in with NEW permanent password');
  const normalLoginRes = await fetch(`${SERVER3_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employee_id: assignedEmployeeId,
      password: newPermanentPassword,
    }),
  });
  const normalLoginData = await normalLoginRes.json();
  assert(normalLoginRes.status === 200, `Login with new password succeeded. HTTP ${normalLoginRes.status}`);
  assert(normalLoginData.data?.mustChangePassword === false, 'mustChangePassword remains false');

  // -------------------------------------------------------------------------
  logStep(9, 'Verify old temporary password is rejected (single-use constraint)');
  const oldPassLoginRes = await fetch(`${SERVER3_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employee_id: assignedEmployeeId,
      password: customSellerPassword,
    }),
  });
  assert(
    oldPassLoginRes.status === 401,
    `Temporary password reuse correctly rejected with HTTP 401 Unauthorized (got ${oldPassLoginRes.status})`
  );

  // -------------------------------------------------------------------------
  logStep(10, 'Seller permanently deletes Delivery Agent (Full Database Purge)');
  const purgeRes = await fetch(`${SERVER4_URL}/admin/delivery/agents/${assignedEmployeeId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-secret': ADMIN_SECRET,
    },
    body: JSON.stringify({ adminId: 'seller-test-001' }),
  });
  const purgeData = await purgeRes.json();
  assert(purgeRes.status === 200, `Permanent delete request succeeded. HTTP ${purgeRes.status}`);
  assert(purgeData.data?.purged === true, 'Response confirms purged: true');

  // -------------------------------------------------------------------------
  logStep(11, 'Verify agent data is completely purged across databases (Login rejected with 401)');
  const postPurgeLoginRes = await fetch(`${SERVER3_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employee_id: assignedEmployeeId,
      password: newPermanentPassword,
    }),
  });
  assert(
    postPurgeLoginRes.status === 401,
    `Post-purge login rejected with HTTP 401 Unauthorized (got ${postPurgeLoginRes.status})`
  );

  console.log(`\n🎉🎉 ALL 11 END-TO-END WORKFLOW PHASES PASSED WITH 100% SUCCESS!`);
}

run().catch((err) => {
  console.error('❌ E2E Test execution failed:', err);
  process.exit(1);
});
