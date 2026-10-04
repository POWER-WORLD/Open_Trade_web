// Automated Test for Seller Workforce Management: Creation, Login, and Database Purge Deletion

const SERVER3_URL = 'http://localhost:5003/api';
const SERVER4_URL = 'http://localhost:5004';
const ADMIN_SECRET = 'workforce-control-secret-key-2024';

function logStep(step, desc) {
  console.log(`\n========================================`);
  console.log(`STEP ${step}: ${desc}`);
  console.log(`========================================`);
}

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✅ ${message}`);
}

async function runTests() {
  const timestamp = Date.now();
  const deliveryEmail = `direct.delivery.${timestamp}@example.com`;
  const serviceEmail = `direct.service.${timestamp}@example.com`;
  const deliveryPassword = `DirectDlv@${timestamp}!`;
  const servicePassword = `DirectSrv@${timestamp}!`;

  console.log(`🚀 Starting Seller Workforce Management & Database Purge Tests...`);

  // =========================================================================
  // TEST 1: DELIVERY AGENT DIRECT CREATION, LOGIN, AND COMPLETE PURGE
  // =========================================================================
  logStep(1, 'Seller creates a new Delivery Agent directly');
  const createDlvRes = await fetch(`${SERVER4_URL}/admin/delivery/agents`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-secret': ADMIN_SECRET
    },
    body: JSON.stringify({
      fullName: `Direct Driver ${timestamp}`,
      email: deliveryEmail,
      phone: `97654${String(timestamp).slice(-5)}`,
      vehicleType: 'motorcycle',
      vehicleNumber: `MH02AB${String(timestamp).slice(-4)}`,
      city: 'Mumbai',
      state: 'Maharashtra',
      assignedRegions: ['Bandra West', 'Khar'],
      password: deliveryPassword,
      mustChangePassword: true,
      shopId: 'shop-seller-001',
      shopName: 'MegaMart Superstore',
      sellerId: 'seller-test-001'
    })
  });

  const createDlvData = await createDlvRes.json();
  assert(createDlvRes.status === 201, `Delivery agent created successfully. Status: ${createDlvRes.status}`);
  const dlvEmployeeId = createDlvData.data?.employeeId;
  assert(Boolean(dlvEmployeeId), `Assigned Employee ID: ${dlvEmployeeId}`);
  assert(createDlvData.data?.temporaryPassword === deliveryPassword, `Temporary password assigned: ${createDlvData.data?.temporaryPassword}`);

  // -------------------------------------------------------------------------
  logStep(2, 'Delivery Agent logs in using credentials created by Seller');
  const loginDlvRes = await fetch(`${SERVER3_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employee_id: dlvEmployeeId,
      password: deliveryPassword
    })
  });

  const loginDlvData = await loginDlvRes.json();
  assert(loginDlvRes.status === 200, `Login successful with provisioned credentials. Status: ${loginDlvRes.status}`);
  assert(loginDlvData.data?.mustChangePassword === true, 'mustChangePassword flag is true on first login');

  // -------------------------------------------------------------------------
  logStep(3, 'Seller permanently deletes Delivery Agent (Database Purge)');
  const deleteDlvRes = await fetch(`${SERVER4_URL}/admin/delivery/agents/${dlvEmployeeId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-secret': ADMIN_SECRET
    },
    body: JSON.stringify({
      adminId: 'seller-test-001'
    })
  });

  const deleteDlvData = await deleteDlvRes.json();
  assert(deleteDlvRes.status === 200, `Delivery agent delete request succeeded. Status: ${deleteDlvRes.status}`);
  assert(deleteDlvData.data?.purged === true, 'Response confirms data purged: true');

  // -------------------------------------------------------------------------
  logStep(4, 'Verify Delivery Agent data is completely purged (Login rejected with 401)');
  const loginAfterDeleteDlvRes = await fetch(`${SERVER3_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employee_id: dlvEmployeeId,
      password: deliveryPassword
    })
  });

  assert(
    loginAfterDeleteDlvRes.status === 401,
    `Login after permanent delete correctly rejected with HTTP 401 Unauthorized (got ${loginAfterDeleteDlvRes.status})`
  );

  // =========================================================================
  // TEST 2: SERVICE EXECUTOR DIRECT CREATION, LOGIN, AND COMPLETE PURGE
  // =========================================================================
  logStep(5, 'Seller creates a new Service Executor directly');
  const createSrvRes = await fetch(`${SERVER4_URL}/admin/service/executors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-secret': ADMIN_SECRET
    },
    body: JSON.stringify({
      fullName: `Direct Specialist ${timestamp}`,
      email: serviceEmail,
      phone: `96543${String(timestamp).slice(-5)}`,
      skills: 'Washing Machine Repair, Refrigerator Diagnostics',
      yearsOfExperience: 6,
      assignedCategories: ['Home Appliances', 'Maintenance'],
      assignedRegions: ['Aundh', 'Baner'],
      city: 'Pune',
      state: 'Maharashtra',
      password: servicePassword,
      mustChangePassword: true,
      shopId: 'shop-seller-001',
      shopName: 'MegaMart Superstore',
      sellerId: 'seller-test-001'
    })
  });

  const createSrvData = await createSrvRes.json();
  assert(createSrvRes.status === 201, `Service executor created successfully. Status: ${createSrvRes.status}`);
  const srvEmployeeId = createSrvData.data?.employeeId;
  assert(Boolean(srvEmployeeId), `Assigned Service Employee ID: ${srvEmployeeId}`);
  assert(createSrvData.data?.temporaryPassword === servicePassword, `Temporary password assigned: ${createSrvData.data?.temporaryPassword}`);

  // -------------------------------------------------------------------------
  logStep(6, 'Service Executor logs in using credentials created by Seller');
  const loginSrvRes = await fetch(`${SERVER3_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employee_id: srvEmployeeId,
      password: servicePassword
    })
  });

  const loginSrvData = await loginSrvRes.json();
  assert(loginSrvRes.status === 200, `Login successful with provisioned service credentials. Status: ${loginSrvRes.status}`);
  assert(loginSrvData.data?.mustChangePassword === true, 'mustChangePassword flag is true on first login');

  // -------------------------------------------------------------------------
  logStep(7, 'Seller permanently deletes Service Executor (Database Purge)');
  const deleteSrvRes = await fetch(`${SERVER4_URL}/admin/service/executors/${srvEmployeeId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-secret': ADMIN_SECRET
    },
    body: JSON.stringify({
      adminId: 'seller-test-001'
    })
  });

  const deleteSrvData = await deleteSrvRes.json();
  assert(deleteSrvRes.status === 200, `Service executor delete request succeeded. Status: ${deleteSrvRes.status}`);
  assert(deleteSrvData.data?.purged === true, 'Response confirms service data purged: true');

  // -------------------------------------------------------------------------
  logStep(8, 'Verify Service Executor data is completely purged (Login rejected with 401)');
  const loginAfterDeleteSrvRes = await fetch(`${SERVER3_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      employee_id: srvEmployeeId,
      password: servicePassword
    })
  });

  assert(
    loginAfterDeleteSrvRes.status === 401,
    `Login after permanent delete correctly rejected with HTTP 401 Unauthorized (got ${loginAfterDeleteSrvRes.status})`
  );

  console.log(`\n🎉 ALL 8 TESTS PASSED SUCCESSFULLY!`);
  console.log(`Both Delivery Agent and Service Executor creation, instant credential provisioning, and full database purge deletion verified!`);
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
