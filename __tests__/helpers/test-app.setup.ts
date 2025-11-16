/**
 * Test App Setup
 * 
 * Creates Express app instance for integration testing
 */

import express, { Application } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Set test environment to prevent auto-connections
process.env.NODE_ENV = 'test';

// Import routes (these will use mocked database connections)
import auth_routes from '../../routes/auth.routes';
import post_routes from '../../routes/post.routes';
import analytics_routes from '../../routes/analytics.routes';
import dashboard_routes from '../../routes/dashboard.routes';

/**
 * Create Express app for testing
 * This is a minimal app setup without database connections, Socket.IO, etc.
 */
export const createTestApp = (): Application => {
  const app: Application = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Routes
  app.use('/api/auth', auth_routes);
  app.use('/api/posts', post_routes);
  app.use('/api/analytics', analytics_routes);
  app.use('/api/dashboard', dashboard_routes);

  // Error handler (basic)
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    res.status(err.status || 500).json({
      STATUS: 'ERROR',
      ERROR_FILTER: 'TECHNICAL_ISSUE',
      ERROR_CODE: 'TEST_ERROR',
      ERROR_DESCRIPTION: err.message || 'Internal server error',
    });
  });

  return app;
};

