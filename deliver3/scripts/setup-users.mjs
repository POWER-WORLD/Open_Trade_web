#!/usr/bin/env node

import UserRegistrationManager from './user-registration-manager.mjs';

/**
 * Setup script to register sample users for the deliver3 application
 */
async function setupUsers() {
  const apiUrl = process.env.API_URL || 'http://localhost:5003';
  const manager = new UserRegistrationManager(apiUrl);

  console.log('╔════════════════════════════════════════════════════════════════════╗');
  console.log('║         DELIVER3 USER REGISTRATION SETUP                           ║');
  console.log('╚════════════════════════════════════════════════════════════════════╝\n');

  console.log(`🔗 API URL: ${apiUrl}\n`);

  const users = [
    // Delivery Agents
    {
      type: 'agent',
      data: {
        fullName: 'John Smith',
        email: 'john.smith@deliver3.com',
        phone: '+1-555-0101',
        address: '123 Main Street',
        city: 'Springfield',
        state: 'IL',
        country: 'USA',
        pincode: '62701',
        emergencyContact: '+1-555-9101',
        availability: 'Full-time',
        previousDeliveryExperience: '3 years',
        preferredDeliveryZones: 'Urban & Suburban',
        languagePreferences: 'English, Spanish',
        vehicleType: 'Bike',
        vehicleNumber: 'IL-DEL-001',
      },
    },
    {
      type: 'agent',
      data: {
        fullName: 'Maria Garcia',
        email: 'maria.garcia@deliver3.com',
        phone: '+1-555-0102',
        address: '456 Oak Avenue',
        city: 'Lincoln',
        state: 'NE',
        country: 'USA',
        pincode: '68508',
        emergencyContact: '+1-555-9102',
        availability: 'Full-time',
        previousDeliveryExperience: '5 years',
        preferredDeliveryZones: 'Residential',
        languagePreferences: 'English, Spanish',
        vehicleType: 'Car',
        vehicleNumber: 'NE-DEL-002',
      },
    },
    {
      type: 'agent',
      data: {
        fullName: 'Robert Chen',
        email: 'robert.chen@deliver3.com',
        phone: '+1-555-0103',
        address: '789 Pine Road',
        city: 'Denver',
        state: 'CO',
        country: 'USA',
        pincode: '80202',
        emergencyContact: '+1-555-9103',
        availability: 'Part-time',
        previousDeliveryExperience: '2 years',
        preferredDeliveryZones: 'Downtown',
        languagePreferences: 'English, Mandarin',
        vehicleType: 'Electric Scooter',
        vehicleNumber: 'CO-DEL-003',
      },
    },
    {
      type: 'agent',
      data: {
        fullName: 'Ava Thompson',
        email: 'ava.thompson@deliver3.com',
        phone: '+1-555-0104',
        address: '246 Birch Boulevard',
        city: 'Madison',
        state: 'WI',
        country: 'USA',
        pincode: '53703',
        emergencyContact: '+1-555-9104',
        availability: 'Part-time',
        previousDeliveryExperience: '4 years',
        preferredDeliveryZones: 'Campus and downtown',
        languagePreferences: 'English, French',
        vehicleType: 'Cargo Bike',
        vehicleNumber: 'WI-DEL-004',
      },
    },
    // Service Executors
    {
      type: 'executor',
      data: {
        fullName: 'Sarah Johnson',
        email: 'sarah.johnson@deliver3.com',
        phone: '+1-555-0201',
        address: '321 Elm Street',
        city: 'Austin',
        state: 'TX',
        country: 'USA',
        pincode: '78701',
        emergencyContact: '+1-555-9201',
        availability: 'Full-time',
        skills: 'HVAC Installation, HVAC Repair, Air Conditioning',
        yearsOfExperience: '8',
        certifications: 'EPA 608, NATE Certified',
        serviceCategories: 'HVAC Systems',
        preferredWorkingZones: 'Residential & Commercial',
        previousCompanyDetails: 'Cool Tech Services',
        portfolioNote: 'Specialized in residential HVAC systems with 8+ years of experience',
      },
    },
    {
      type: 'executor',
      data: {
        fullName: 'David Martinez',
        email: 'david.martinez@deliver3.com',
        phone: '+1-555-0202',
        address: '654 Maple Drive',
        city: 'Phoenix',
        state: 'AZ',
        country: 'USA',
        pincode: '85001',
        emergencyContact: '+1-555-9202',
        availability: 'Full-time',
        skills: 'Plumbing, Pipe Installation, Water Systems',
        yearsOfExperience: '10',
        certifications: 'Master Plumber License',
        serviceCategories: 'Plumbing & Water Systems',
        preferredWorkingZones: 'Phoenix Metro Area',
        previousCompanyDetails: 'Flow Master Plumbing',
        portfolioNote: 'Expert in commercial and residential plumbing with master license',
      },
    },
    {
      type: 'executor',
      data: {
        fullName: 'Lisa Wong',
        email: 'lisa.wong@deliver3.com',
        phone: '+1-555-0203',
        address: '987 Cedar Lane',
        city: 'Portland',
        state: 'OR',
        country: 'USA',
        pincode: '97201',
        emergencyContact: '+1-555-9203',
        availability: 'Part-time',
        skills: 'Electrical Wiring, Smart Home Installation, Panel Repair',
        yearsOfExperience: '6',
        certifications: 'Journeyman Electrician',
        serviceCategories: 'Electrical & Smart Home',
        preferredWorkingZones: 'Portland & Suburbs',
        previousCompanyDetails: 'PowerLine Electrical',
        portfolioNote: 'Specializes in modern smart home electrical systems',
      },
    },
  ];

  let successCount = 0;
  let failureCount = 0;

  for (const user of users) {
    try {
      if (user.type === 'agent') {
        console.log(`📦 Registering Delivery Agent: ${user.data.fullName}...`);
        await manager.registerDeliveryAgent(user.data);
        console.log(`   ✅ Successfully registered\n`);
        successCount++;
      } else {
        console.log(`🔧 Registering Service Executor: ${user.data.fullName}...`);
        await manager.registerServiceExecutor(user.data);
        console.log(`   ✅ Successfully registered\n`);
        successCount++;
      }
    } catch (error) {
      console.error(`   ❌ Failed: ${error.message}\n`);
      failureCount++;
    }
  }

  // Print summary
  manager.printSummary();

  console.log(`\n📈 Registration Results:`);
  console.log(`   ✅ Successful: ${successCount}`);
  console.log(`   ❌ Failed: ${failureCount}`);
  console.log(`   📊 Total: ${users.length}\n`);

  // Print login instructions
    console.log('Registered Applications:\n');
  console.log('📦 DELIVERY AGENTS:');
  console.log('   1. John Smith (john.smith@deliver3.com) - Springfield, IL');
  console.log('   2. Maria Garcia (maria.garcia@deliver3.com) - Lincoln, NE');
  console.log('   3. Robert Chen (robert.chen@deliver3.com) - Denver, CO\n');
  console.log('   4. Ava Thompson (ava.thompson@deliver3.com) - Madison, WI\n');

  console.log('🔧 SERVICE EXECUTORS:');
  console.log('   1. Sarah Johnson (sarah.johnson@deliver3.com) - HVAC Specialist');
  console.log('   2. David Martinez (david.martinez@deliver3.com) - Master Plumber');
  console.log('   3. Lisa Wong (lisa.wong@deliver3.com) - Electrician\n');

  console.log('💡 Next Steps:');
  console.log('   1. Applications are now submitted to the system');
  console.log('   2. Admin needs to review and approve applications');
  console.log('   3. Upon approval, user accounts are created with temporary passwords');
  console.log('   4. Users receive email notifications with login credentials');
  console.log('   5. Users can then login and manage their profiles\n');
}

// Execute setup
setupUsers().catch((error) => {
  console.error('❌ Fatal error during setup:', error.message);
  process.exit(1);
});
