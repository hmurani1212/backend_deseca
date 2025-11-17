import express, { Application, Request, Response, NextFunction } from 'express';
import { createServer } from 'http';
import bodyParser from 'body-parser';
import helmet from 'helmet';
import cors from 'cors';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import swagger_spec from './config/swagger.config';
import mongoose_connection from './_core_app_connectivities/db_mongo_mongoose';
import redis_client from './_core_app_connectivities/redis';
import eventEmitter from './_core_app_connectivities/emitter';
import socket_io_manager from './_core_app_connectivities/socket.io';
import './events_driven/events_manag'; // Initialize event manager (handles all events including security)
import engagement_simulation_service from './_bg_services/engagement_simulation.service';
import scheduled_posts_service from './_bg_services/scheduled_posts.service';
import cache_warming_service from './_bg_services/cache_warming.service';
import { initializeBullBoard } from './admin_board';

// Import routes
import auth_routes from './routes/auth.routes';
import post_routes from './routes/post.routes';
import analytics_routes from './routes/analytics.routes';
import dashboard_routes from './routes/dashboard.routes';

// Load environment variables
dotenv.config();

// Suppress BullMQ eviction policy warnings
const originalWarn = console.warn;
console.warn = (...args: any[]) => {
  const message = args.join(' ');
  if (message.includes('IMPORTANT! Eviction policy') && message.includes('should be "noeviction"')) {
    // Suppress BullMQ eviction policy warnings
    return;
  }
  originalWarn.apply(console, args);
};

const app: Application = express();
const http_server = createServer(app);
const PORT = process.env.PORT || 6050;

// Initialize Socket.IO server
socket_io_manager.initialize(http_server);

// Trust proxy for rate limiting behind reverse proxy
// Set to false to prevent IP bypass in rate limiting (set to 1 or specific IPs in production behind reverse proxy)
app.set('trust proxy', false);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"], // Allow inline styles for Swagger UI
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Allow inline scripts for Swagger UI
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false, // Disable for Swagger UI compatibility
}));

// CORS configuration - Proper security settings
const cors_origins = process.env.CORS_ORIGIN 
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : [
      'http://localhost:3000', 
      'http://localhost:3001',
      'https://frontend-deseca-git-main-hmurani1212s-projects.vercel.app',
      'https://frontend-deseca.vercel.app'
    ]; // Default to common development origins and production frontend

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) {
      return callback(null, true);
    }
    
    // Check if origin is in allowed list
    if (cors_origins.includes(origin) || cors_origins.includes('*')) {
      callback(null, true);
    } else {
      // Allow Vercel preview deployments (for development/testing)
      // This allows any Vercel deployment from the same account
      if (origin.includes('.vercel.app') && origin.includes('frontend-deseca')) {
        return callback(null, true);
      }
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-refresh-token'],
  exposedHeaders: ['X-New-Access-Token'],
  maxAge: 86400, // 24 hours
}));

// Body parser middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swagger_spec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Social Media Analytics Platform API Documentation',
}));

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [Health]
 *     security: []
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 */
// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    STATUS: 'SUCCESSFUL',
    ERROR_CODE: '',
    ERROR_FILTER: '',
    ERROR_DESCRIPTION: '',
    DB_DATA: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      mongodb: mongoose_connection.readyState === 1 ? 'connected' : 'disconnected',
      redis: redis_client.status === 'ready' ? 'connected' : 'disconnected',
    },
  });
});

// Initialize Bull Board Dashboard (for monitoring BullMQ queues)
// Access at: http://localhost:PORT/admin/queues
initializeBullBoard(app, '/admin/queues');

// API routes
app.use('/api/auth', auth_routes);
app.use('/api/posts', post_routes);
app.use('/api/analytics', analytics_routes);
app.use('/api/dashboard', dashboard_routes);




// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    STATUS: 'ERROR',
    ERROR_FILTER: 'INVALID_REQUEST',
    ERROR_CODE: 'VTAPP-404001',
    ERROR_DESCRIPTION: 'Route not found',
  });
});

// Error handler - Prevent exposing internals
// app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
//   // console.error('FILE: app.ts | error_handler | Unhandled error:', err);
//   // Log full error details server-side only
//   if (err.stack) {
//     // console.error('FILE: app.ts | error_handler | Stack trace:', err.stack);
//   }
  
//   // Determine if this is a known error or unexpected error
//   const is_production = process.env.NODE_ENV === 'production';
//   const is_known_error = err.message && (
//     err.message.includes('Validation') ||
//     err.message.includes('Unauthorized') ||
//     err.message.includes('Forbidden') ||
//     err.message.includes('Not found') ||
//     err.message.includes('already exists') ||
//     err.message.includes('Invalid')
//   );
  
//   // Only expose error message if it's a known validation/authorization error
//   // Never expose stack traces, internal paths, or system details
//   const error_description = is_production
//     ? (is_known_error ? err.message : 'Internal server error')
//     : err.message;
  
//   res.status(500).json({
//     STATUS: 'ERROR',
//     ERROR_FILTER: 'TECHNICAL_ISSUE',
//     ERROR_CODE: 'VTAPP-500001',
//     ERROR_DESCRIPTION: error_description,
//   });
// });

// // Start background services when MongoDB is connected
// eventEmitter.on('rabbitMQConnected', async () => {
//   // console.log('FILE: app.ts | rabbitMQConnected | Starting background services with BullMQ');
  
//   // Initialize engagement simulation service with BullMQ (runs every 30 seconds)
//   await engagement_simulation_service.initialize();
  
//   // Initialize scheduled posts service with BullMQ (runs every minute)
//   await scheduled_posts_service.initialize();
  
//   // Initialize cache warming service with BullMQ (runs during off-peak hours: 2 AM - 6 AM)
//   await cache_warming_service.initialize();
// });

// Also start services when MongoDB connection is ready
const start_background_services = async () => {
  // console.log('FILE: app.ts | start_background_services | Starting background services with BullMQ');
  await engagement_simulation_service.initialize();
  await scheduled_posts_service.initialize();
  await cache_warming_service.initialize();
};

if (mongoose_connection.readyState === 1) {
  start_background_services();
} else {
  mongoose_connection.once('connected', () => {
    start_background_services();
  });
  
  // Also start after a delay to ensure connection is established
  setTimeout(() => {
    if (mongoose_connection.readyState === 1) {
      start_background_services();
    }
  }, 2000);
}

// Start server
http_server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});


