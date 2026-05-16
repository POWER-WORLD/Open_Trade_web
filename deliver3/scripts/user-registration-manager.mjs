#!/usr/bin/env node

/**
 * User Registration Manager
 * Handles registration of both Delivery Agents and Service Executors
 */
export class UserRegistrationManager {
  constructor(apiBaseUrl = 'http://localhost:5003') {
    this.apiBaseUrl = apiBaseUrl;
    this.registeredUsers = [];
  }

  /**
   * Register a Delivery Agent
   * @param {Object} agentData - Delivery agent specific data
   * @returns {Promise<Object>} Registration response
   */
  async registerDeliveryAgent(agentData) {
    if (!agentData.fullName || !agentData.email || !agentData.phone || !agentData.address || !agentData.city || !agentData.state) {
      throw new Error('Missing required fields: fullName, email, phone, address, city, state');
    }

    try {
      const response = await fetch(`${this.apiBaseUrl}/api/applications/delivery-agent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(agentData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(`Registration failed: ${data.message || response.statusText}`);
      }

      this.registeredUsers.push({
        name: agentData.fullName,
        email: agentData.email,
        employee_id: agentData.employee_id || null,
        role: 'delivery_person',
        token: data.data?.token,
        status: data.data?.user?.status,
      });

      return data;
    } catch (error) {
      throw new Error(`Failed to register user: ${error.message}`);
    }
  }

  /**
   * Register a Service Executor
   * @param {Object} executorData - Service executor specific data
   * @returns {Promise<Object>} Registration response
   */
  async registerServiceExecutor(executorData) {
    if (!executorData.fullName || !executorData.email || !executorData.phone || !executorData.address || !executorData.city || !executorData.state) {
      throw new Error('Missing required fields: fullName, email, phone, address, city, state');
    }

    try {
      const response = await fetch(`${this.apiBaseUrl}/api/applications/service-executor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(executorData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(`Registration failed: ${data.message || response.statusText}`);
      }

      this.registeredUsers.push({
        name: executorData.fullName,
        email: executorData.email,
        employee_id: executorData.employee_id || null,
        role: 'service_operator',
        token: data.data?.token,
        status: data.data?.user?.status,
      });

      return data;
    } catch (error) {
      throw new Error(`Failed to register user: ${error.message}`);
    }
  }

  /**
   * Get all registered users
   * @returns {Array} List of registered users
   */
  getRegisteredUsers() {
    return this.registeredUsers;
  }

  /**
   * Get user by email
   * @param {string} email - User email
   * @returns {Object|null} User object or null
   */
  getUserByEmail(email) {
    return this.registeredUsers.find(user => user.email === email) || null;
  }

  /**
   * Get user by employee ID
   * @param {string} employeeId - Employee ID
   * @returns {Object|null} User object or null
   */
  getUserByEmployeeId(employeeId) {
    return this.registeredUsers.find(user => user.employee_id === employeeId) || null;
  }

  /**
   * Print registered users summary
   */
  printSummary() {
    console.log('\n📊 Registered Users Summary:');
    console.log('═'.repeat(70));
    
    this.registeredUsers.forEach((user, index) => {
      console.log(`\n${index + 1}. ${user.name}`);
      console.log(`   Role: ${user.role === 'delivery_person' ? '📦 Delivery Agent' : '🔧 Service Executor'}`);
      console.log(`   Employee ID: ${user.employee_id}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Status: ${user.status}`);
      console.log(`   Token: ${user.token?.substring(0, 20)}...`);
    });
    
    console.log('\n' + '═'.repeat(70));
  }
}

export default UserRegistrationManager;
