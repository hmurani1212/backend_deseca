/**
 * Test Data Fixtures
 * 
 * Reusable test data for tests
 */

import mongoose from 'mongoose';

export const testUser = {
  _id: new mongoose.Types.ObjectId(),
  email: 'test@example.com',
  password: '$2b$10$hashedpassword', // This will be hashed in actual tests
  name: 'Test User',
  role: 'user',
  created_at: new Date(),
  updated_at: new Date(),
};

export const testAdmin = {
  _id: new mongoose.Types.ObjectId(),
  email: 'admin@example.com',
  password: '$2b$10$hashedpassword',
  name: 'Admin User',
  role: 'admin',
  created_at: new Date(),
  updated_at: new Date(),
};

export const testPost = {
  _id: new mongoose.Types.ObjectId(),
  user_id: testUser._id,
  content: 'Test post content',
  platform: 'facebook',
  status: 'published',
  scheduled_time: new Date(),
  created_at: new Date(),
  updated_at: new Date(),
};

export const testEngagement = {
  _id: new mongoose.Types.ObjectId(),
  post_id: testPost._id,
  user_id: testUser._id,
  platform: 'facebook',
  timestamp: new Date(),
  day_of_week: 1,
  hour_of_day: 10,
  metrics: {
    likes: 10,
    comments: 5,
    shares: 2,
    impressions: 100,
  },
};

export const createTestUser = (overrides?: any) => ({
  ...testUser,
  _id: new mongoose.Types.ObjectId(),
  ...overrides,
});

export const createTestPost = (overrides?: any) => ({
  ...testPost,
  _id: new mongoose.Types.ObjectId(),
  ...overrides,
});

export const createTestEngagement = (overrides?: any) => ({
  ...testEngagement,
  _id: new mongoose.Types.ObjectId(),
  ...overrides,
});

