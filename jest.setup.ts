/**
 * Jest Global Setup File
 * This file runs before all tests
 * 
 * Use this file to:
 * - Set up test environment variables
 * - Initialize test database connections
 * - Configure global mocks
 */

// Set test environment variables BEFORE any imports
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-jwt-access-secret-key-for-testing-only';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret-key-for-testing-only';
process.env.MONGO_DB_NAME = 'social_media_analytics_test';

// Note: MongoDB auto-connection is prevented by checking NODE_ENV in db_mongo_mongoose.ts
// Redis connections are handled by mocking in individual test files if needed

// Global test timeout
jest.setTimeout(30000);

// Clean up after all tests
afterAll(async () => {
  // Add any global cleanup here
  // e.g., close database connections, clear test data
  const mongoose = require('mongoose');
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

