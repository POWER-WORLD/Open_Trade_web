#!/usr/bin/env node

const API_BASE_URL = process.env.API_URL || 'http://localhost:5003';

/**
 * Register a delivery agent
 * @param {Object} userData - User registration data
 * @returns {Promise<Object>} Registration response
 */
async function registerDeliveryAgent(userData) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/applications/delivery-agent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(`Registration failed: ${data.message || response.statusText}`);
    }

    return data;
  } catch (error) {
    throw new Error(`Failed to register user: ${error.message}`);
  }
}

/**
 * Register a service executor
 * @param {Object} userData - User registration data
 * @returns {Promise<Object>} Registration response
 */
async function registerServiceExecutor(userData) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/applications/service-executor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(`Registration failed: ${data.message || response.statusText}`);
    }

    return data;
  } catch (error) {
    throw new Error(`Failed to register user: ${error.message}`);
  }
}

/**
 * Register users with both roles
 */
async function registerUsers() {
  console.log('🚀 Starting user registration...\n');

  // Delivery Agent User
  const deliveryAgentData = {
    fullName: 'John Delivery Agent',
    email: 'john.agent@delivery.com',
    phone: '+1-555-0101',
    address: '123 Main St',
    city: 'Springfield',
    state: 'IL',
    country: 'USA',
    pincode: '62701',
    emergencyContact: '+1-555-9101',
    availability: 'Full-time',
    previousDeliveryExperience: '5 years',
    preferredDeliveryZones: 'Urban areas',
    languagePreferences: 'English',
    vehicleType: 'Motorcycle',
    vehicleNumber: 'DEL-2026-001',
  };

  console.log('📦 Registering Delivery Agent...');
  console.log(`   Name: ${deliveryAgentData.fullName}`);
  console.log(`   Email: ${deliveryAgentData.email}`);
  console.log(`   City: ${deliveryAgentData.city}, ${deliveryAgentData.state}`);

  try {
    const deliveryResponse = await registerDeliveryAgent(deliveryAgentData);
    console.log('✅ Delivery Agent registered successfully!');
    console.log(`   Application ID: ${deliveryResponse.data?.applicationId}`);
    console.log(`   Status: ${deliveryResponse.data?.status}\n`);
  } catch (error) {
    console.error('❌ Delivery Agent registration failed:', error.message, '\n');
  }

  // Service Executor User
  const serviceExecutorData = {
    fullName: 'Jane Service Executor',
    email: 'jane.executor@service.com',
    phone: '+1-555-0202',
    address: '456 Oak Ave',
    city: 'Austin',
    state: 'TX',
    country: 'USA',
    pincode: '78701',
    emergencyContact: '+1-555-9202',
    availability: 'Part-time',
    skills: 'HVAC, Plumbing, Electrical',
    yearsOfExperience: '8',
    certifications: 'EPA 608 Certification',
    serviceCategories: 'HVAC Repair, Installation',
    preferredWorkingZones: 'Residential',
    previousCompanyDetails: 'ABC Services Inc.',
    portfolioNote: 'Specialized in commercial HVAC systems',
  };

  console.log('🔧 Registering Service Executor...');
  console.log(`   Name: ${serviceExecutorData.fullName}`);
  console.log(`   Email: ${serviceExecutorData.email}`);
  console.log(`   Skills: ${serviceExecutorData.skills}`);

  try {
    const serviceResponse = await registerServiceExecutor(serviceExecutorData);
    console.log('✅ Service Executor registered successfully!');
    console.log(`   Application ID: ${serviceResponse.data?.applicationId}`);
    console.log(`   Status: ${serviceResponse.data?.status}\n`);
  } catch (error) {
    console.error('❌ Service Executor registration failed:', error.message, '\n');
  }

  console.log('🎉 User registration process completed!');
  console.log('\n📋 Summary:');
  console.log('   - Delivery Agent: DEL-001 (john.agent@delivery.com)');
  console.log('   - Service Executor: SVC-001 (jane.executor@service.com)');
  console.log('\n💡 Next steps:');
  console.log('   1. Check the API response for user tokens');
  console.log('   2. Users can now login with their email and password');
  console.log('   3. Account status will be "pending" until approved\n');
}

// Run registration
registerUsers().catch((error) => {
  console.error('Fatal error:', error.message);
  process.exit(1);
});
