/**
 * Authentication API Integration Tests
 * 
 * Tests for authentication endpoints using Supertest
 */

import request from 'supertest';
import express from 'express';
import { createTestApp } from '../../helpers/test-app.setup';
import { connectTestDB, disconnectTestDB, clearTestDB } from '../../helpers/test-db.setup';
import { user_model } from '../../../models/user.model';
import password_util from '../../../utils/password.util';

// Create app instance
let app: express.Application;

describe('Authentication API', () => {
  // Setup and teardown
  beforeAll(async () => {
    // Connect to test database first
    await connectTestDB();
    // Then create app (routes will use the test database connection)
    app = createTestApp();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  describe('POST /api/auth/register', () => {
    const validUserData = {
      email: 'test@example.com',
      password: 'Password123!',
      name: 'Test User',
      role: 'user',
    };

    it('should register a new user successfully', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send(validUserData);

      expect(response.status).toBe(201);
      expect(response.body.STATUS).toBe('SUCCESSFUL');
      expect(response.body.DB_DATA).toBeDefined();
      expect(response.body.DB_DATA.user).toBeDefined();
      expect(response.body.DB_DATA.user.email).toBe(validUserData.email);
      expect(response.body.DB_DATA.user.name).toBe(validUserData.name);
      expect(response.body.DB_DATA.access_token).toBeDefined();
      expect(response.body.DB_DATA.user.password).toBeUndefined(); // Password should not be returned
    });

    it('should reject duplicate email', async () => {
      // Register first user
      await request(app)
        .post('/api/auth/register')
        .send(validUserData);

      // Try to register with same email
      const response = await request(app)
        .post('/api/auth/register')
        .send(validUserData);

      expect(response.status).toBe(409);
      expect(response.body.STATUS).toBe('ERROR');
      expect(response.body.ERROR_CODE).toBe('VTAPP-AUTH008');
    });

    it('should reject invalid email format', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUserData,
          email: 'invalid-email',
        });

      expect(response.status).toBe(400);
      expect(response.body.STATUS).toBe('ERROR');
    });

    it('should reject short password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUserData,
          password: '12345', // Less than 6 characters
        });

      expect(response.status).toBe(400);
      expect(response.body.STATUS).toBe('ERROR');
    });

    it('should reject missing required fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          // Missing password and name
        });

      expect(response.status).toBe(400);
      expect(response.body.STATUS).toBe('ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    const userData = {
      email: 'login-test@example.com',
      password: 'Password123!',
      name: 'Test User',
    };

    beforeEach(async () => {
      // Clear database first
      await clearTestDB();
      // Delete user if exists (extra safety)
      await user_model.deleteOne({ email: userData.email }).catch(() => {});
      // Create a user for login tests
      const hashedPassword = await password_util.hash_password(userData.password);
      await user_model.create({
        email: userData.email,
        password: hashedPassword,
        name: userData.name,
        role: 'user',
      });
    });

    it('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          password: userData.password,
        });

      expect(response.status).toBe(200);
      expect(response.body.STATUS).toBe('SUCCESSFUL');
      expect(response.body.DB_DATA).toBeDefined();
      expect(response.body.DB_DATA.user).toBeDefined();
      expect(response.body.DB_DATA.user.email).toBe(userData.email);
      expect(response.body.DB_DATA.access_token).toBeDefined();
      expect(response.body.DB_DATA.user.password).toBeUndefined();
    });

    it('should reject invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'wrong@example.com',
          password: userData.password,
        });

      expect(response.status).toBe(401);
      expect(response.body.STATUS).toBe('ERROR');
      expect(response.body.ERROR_CODE).toBe('VTAPP-AUTH010');
    });

    it('should reject invalid password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          password: 'WrongPassword123!',
        });

      expect(response.status).toBe(401);
      expect(response.body.STATUS).toBe('ERROR');
      expect(response.body.ERROR_CODE).toBe('VTAPP-AUTH010');
    });

    it('should reject missing credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          // Missing password
        });

      expect(response.status).toBe(400);
      expect(response.body.STATUS).toBe('ERROR');
    });
  });

  describe('POST /api/auth/refresh', () => {
    const userData = {
      email: 'refresh-test@example.com',
      password: 'Password123!',
      name: 'Test User',
    };

    let userId: string;

    beforeEach(async () => {
      // Clear database first
      await clearTestDB();
      // Delete user if exists (extra safety)
      await user_model.deleteOne({ email: userData.email }).catch(() => {});
      // Create a user and login to get refresh token
      const hashedPassword = await password_util.hash_password(userData.password);
      const user = await user_model.create({
        email: userData.email,
        password: hashedPassword,
        name: userData.name,
        role: 'user',
      });
      userId = user._id.toString();

      // Login to get refresh token stored in database
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          password: userData.password,
        });

      expect(loginResponse.status).toBe(200);
    });

    it('should refresh access token with valid user_id', async () => {
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({
          user_id: userId,
        });

      expect(response.status).toBe(200);
      expect(response.body.STATUS).toBe('SUCCESSFUL');
      expect(response.body.DB_DATA).toBeDefined();
      expect(response.body.DB_DATA.access_token).toBeDefined();
      expect(typeof response.body.DB_DATA.access_token).toBe('string');
    });

    it('should reject invalid user_id', async () => {
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({
          user_id: '507f1f77bcf86cd799439011', // Non-existent user
        });

      expect(response.status).toBe(401);
      expect(response.body.STATUS).toBe('ERROR');
    });

    it('should reject missing user_id', async () => {
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.STATUS).toBe('ERROR');
    });
  });

  describe('POST /api/auth/logout', () => {
    const userData = {
      email: 'logout-test@example.com',
      password: 'Password123!',
      name: 'Test User',
    };

    let accessToken: string;

    beforeEach(async () => {
      // Clear database first
      await clearTestDB();
      // Delete user if exists (extra safety)
      await user_model.deleteOne({ email: userData.email }).catch(() => {});
      // Create user and login
      const hashedPassword = await password_util.hash_password(userData.password);
      await user_model.create({
        email: userData.email,
        password: hashedPassword,
        name: userData.name,
        role: 'user',
      });

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          password: userData.password,
        });

      accessToken = loginResponse.body.DB_DATA.access_token;
    });

    it('should logout authenticated user', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.STATUS).toBe('SUCCESSFUL');
    });

    it('should reject logout without authentication', async () => {
      const response = await request(app)
        .post('/api/auth/logout');

      expect(response.status).toBe(401);
      expect(response.body.STATUS).toBe('ERROR');
    });

    it('should reject logout with invalid token', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.STATUS).toBe('ERROR');
    });
  });
});

