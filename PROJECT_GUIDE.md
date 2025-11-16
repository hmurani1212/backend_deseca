# Social Media Analytics Platform - Complete Project Guide

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture Overview](#architecture-overview)
3. [Technology Stack](#technology-stack)
4. [Project Structure](#project-structure)
5. [Models (MongoDB/Mongoose)](#models-mongodbmongoose)
6. [Controllers](#controllers)
7. [Services](#services)
8. [Redis Integration](#redis-integration)
9. [BullMQ (Job Queue System)](#bullmq-job-queue-system)
10. [Routes & API Endpoints](#routes--api-endpoints)
11. [Middlewares](#middlewares)
12. [Background Services](#background-services)
13. [Event-Driven Architecture](#event-driven-architecture)
14. [Caching Strategy](#caching-strategy)
15. [Authentication & Authorization](#authentication--authorization)
16. [Real-time Features (Socket.IO)](#real-time-features-socketio)
17. [Database Design](#database-design)
18. [Performance Optimizations](#performance-optimizations)
19. [Security Features](#security-features)
20. [API Documentation](#api-documentation)

---

## Project Overview

This is a **Social Media Analytics Platform** built with Node.js, TypeScript, Express, MongoDB, Redis, and BullMQ. The platform allows users to:

- Create, schedule, and manage social media posts
- Track engagement metrics (likes, comments, shares, clicks, impressions)
- Analyze optimal posting times
- View engagement trends and platform performance
- Get real-time updates via WebSocket connections
- Access comprehensive analytics dashboards

### Key Features
- **Post Management**: Create, update, delete, and schedule posts for multiple platforms (Twitter, Facebook, Instagram, LinkedIn)
- **Analytics**: Comprehensive analytics including engagement trends, optimal posting times, platform performance, and top posts
- **Real-time Updates**: WebSocket-based real-time engagement updates
- **Background Jobs**: Automated engagement simulation and scheduled post publishing using BullMQ
- **Caching**: Multi-layer caching strategy using Redis and MongoDB
- **Security**: JWT-based authentication, role-based authorization, security logging
- **Performance**: Optimized queries, indexing, and caching for high performance

---

## Architecture Overview

The application follows a **layered architecture** pattern:

```
┌─────────────────────────────────────────────────────────┐
│                    Client (Frontend)                     │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP/WebSocket
┌────────────────────▼────────────────────────────────────┐
│                  Express Server (app.ts)                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Routes     │  │ Middlewares  │  │  Socket.IO   │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  │
└─────────┼──────────────────┼──────────────────┼─────────┘
          │                  │                  │
┌─────────▼──────────────────▼──────────────────▼─────────┐
│                    Controllers Layer                      │
│  (auth, post, analytics, dashboard controllers)          │
└─────────┬──────────────────┬──────────────────┬─────────┘
          │                  │                  │
┌─────────▼──────────────────▼──────────────────▼─────────┐
│                     Services Layer                        │
│  (auth, post, analytics, dashboard services)             │
└─────────┬──────────────────┬──────────────────┬─────────┘
          │                  │                  │
┌─────────▼──────────────────▼──────────────────▼─────────┐
│                    Data Access Layer                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Models     │  │    Redis     │  │   BullMQ     │  │
│  │  (MongoDB)   │  │   (Cache)    │  │  (Jobs)      │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└──────────────────────────────────────────────────────────┘
```

### Flow Diagram

```
Request → Route → Middleware (Auth/Rate Limit) → Controller → Service → Model/Redis → Response
                                                                    ↓
                                                              Event Emitter
                                                                    ↓
                                                              Event Manager
                                                                    ↓
                                                              Security Logs (Redis)
```

---

## Technology Stack

### Core Technologies
- **Runtime**: Node.js
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: MongoDB (with Mongoose ODM)
- **Cache**: Redis (ioredis)
- **Job Queue**: BullMQ (Redis-based)
- **Real-time**: Socket.IO
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcrypt
- **API Documentation**: Swagger/OpenAPI

### Key Dependencies
- `express`: Web framework
- `mongoose`: MongoDB ODM
- `ioredis`: Redis client
- `bullmq`: Job queue system
- `socket.io`: WebSocket server
- `jsonwebtoken`: JWT authentication
- `bcrypt`: Password hashing
- `helmet`: Security middleware
- `cors`: CORS handling
- `express-rate-limit`: Rate limiting
- `swagger-ui-express`: API documentation UI

---

## Project Structure

```
Backend/
├── _core_app_connectivities/    # Core infrastructure connections
│   ├── db_mongo_mongoose.ts     # MongoDB connection
│   ├── redis.ts                 # Redis connection
│   ├── bullmq.ts                # BullMQ manager
│   ├── emitter.ts               # Event emitter
│   ├── socket.io.ts             # Socket.IO server
│   └── app_specific.ts          # App-specific configs
│
├── _bg_services/                # Background services
│   ├── engagement_simulation.service.ts  # Simulates engagement
│   ├── scheduled_posts.service.ts        # Handles scheduled posts
│   └── cache_warming.service.ts          # Pre-warms cache
│
├── controllers/                 # Request handlers
│   ├── auth.controller.ts
│   ├── post.controller.ts
│   ├── analytics.controller.ts
│   └── dashboard.controller.ts
│
├── services/                    # Business logic
│   ├── auth.service.ts
│   ├── post.service.ts
│   ├── analytics.service.ts
│   └── dashboard.service.ts
│
├── models/                      # MongoDB models
│   ├── user.model.ts
│   ├── post.model.ts
│   ├── engagement.model.ts
│   ├── analytics_cache.model.ts
│   └── security_log.model.ts
│
├── routes/                      # API routes
│   ├── auth.routes.ts
│   ├── post.routes.ts
│   ├── analytics.routes.ts
│   └── dashboard.routes.ts
│
├── middlewares/                 # Express middlewares
│   ├── auth.middleware.ts
│   └── rate_limit.middleware.ts
│
├── utils/                       # Utility functions
│   ├── jwt.util.ts
│   ├── password.util.ts
│   └── cache.util.ts
│
├── validations/                 # Request validations
│   ├── auth.validation.ts
│   ├── post.validation.ts
│   └── analytics.validation.ts
│
├── events_driven/               # Event management
│   └── events_manag.ts
│
├── config/                      # Configuration files
│   └── swagger.config.ts
│
├── scripts/                     # Utility scripts
│   ├── seed_posts.ts
│   └── update_posts_to_published.ts
│
├── app.ts                       # Main application file
├── admin_board.ts               # Bull Board dashboard setup
└── package.json                 # Dependencies
```

---

## Models (MongoDB/Mongoose)

### How Models Work

Models in this project use **Mongoose** (MongoDB ODM) to define schemas and interact with MongoDB. Each model:

1. **Defines Schema**: Structure, types, validation rules, indexes
2. **Exports Interface**: TypeScript interface for type safety
3. **Exports Model**: Mongoose model for database operations
4. **Uses Connection Pooling**: Shared MongoDB connection for performance

### Model Details

#### 1. User Model (`models/user.model.ts`)

**Purpose**: Stores user account information

**Schema Fields**:
- `_id`: MongoDB ObjectId (auto-generated)
- `email`: String (unique, lowercase, indexed)
- `password`: String (hashed with bcrypt, min 6 chars)
- `name`: String (required)
- `role`: Enum ['admin', 'user'] (default: 'user', indexed)
- `refresh_token`: String (optional, for JWT refresh)
- `created_at`: Date (auto-generated)
- `updated_at`: Date (auto-updated on save)

**Indexes**:
- `email`: Unique index (automatic from `unique: true`)
- `role`: Index for role-based queries
- `refresh_token`: Index for token lookups

**Pre-save Hook**: Updates `updated_at` timestamp automatically

**Usage Example**:
```typescript
import { user_model } from '../models/user.model';

// Create user
const newUser = new user_model({
  email: 'user@example.com',
  password: hashedPassword,
  name: 'John Doe',
  role: 'user'
});
await newUser.save();

// Find user
const user = await user_model.findOne({ email: 'user@example.com' }).lean();
```

---

#### 2. Post Model (`models/post.model.ts`)

**Purpose**: Stores social media posts

**Schema Fields**:
- `_id`: MongoDB ObjectId
- `user_id`: ObjectId (ref: 'user', indexed)
- `content`: String (required, max 1000 chars, trimmed)
- `platform`: Enum ['twitter', 'facebook', 'instagram', 'linkedin'] (indexed)
- `scheduled_at`: Date (required, indexed)
- `published_at`: Date (optional, indexed)
- `status`: Enum ['draft', 'scheduled', 'published', 'failed'] (default: 'draft', indexed)
- `metadata`: Object
  - `hashtags`: Array of Strings (auto-extracted)
  - `word_count`: Number (auto-calculated)
- `created_at`: Date (indexed)
- `updated_at`: Date

**Indexes**:
- `user_id`: Index for user queries
- `platform`: Index for platform filtering
- `scheduled_at`: Index for scheduled post queries
- `published_at`: Index for published post queries
- `status`: Index for status filtering
- `created_at`: Index for sorting
- **Compound Indexes**:
  - `{ user_id: 1, status: 1, created_at: -1 }`: User posts by status
  - `{ user_id: 1, platform: 1 }`: User posts by platform
  - `{ status: 1, scheduled_at: 1 }`: Scheduled posts query
  - `{ status: 1, published_at: -1 }`: Published posts query

**Pre-save Hook**:
- Updates `updated_at` timestamp
- Calculates `word_count` from content
- Extracts `hashtags` using regex (`/#[\w]+/g`)

**Usage Example**:
```typescript
import { post_model } from '../models/post.model';

// Create post
const newPost = new post_model({
  user_id: userId,
  content: 'Hello world! #socialmedia',
  platform: 'twitter',
  scheduled_at: new Date('2024-01-01'),
  status: 'scheduled'
});
await newPost.save();
// metadata.word_count and metadata.hashtags are auto-calculated
```

---

#### 3. Engagement Model (`models/engagement.model.ts`)

**Purpose**: Stores engagement metrics for posts

**Schema Fields**:
- `_id`: MongoDB ObjectId
- `post_id`: ObjectId (ref: 'post', indexed)
- `user_id`: ObjectId (ref: 'user', indexed)
- `timestamp`: Date (required, default: now)
- `platform`: String (required)
- `metrics`: Object
  - `likes`: Number (default: 0, min: 0)
  - `comments`: Number (default: 0, min: 0)
  - `shares`: Number (default: 0, min: 0)
  - `clicks`: Number (default: 0, min: 0)
  - `impressions`: Number (default: 0, min: 0)
- `hour_of_day`: Number (0-23, denormalized, indexed)
- `day_of_week`: Number (0-6, denormalized, indexed)
- `created_at`: Date

**Indexes**:
- `post_id`: Index for post queries
- `user_id`: Index for user queries
- `hour_of_day`: Index for time analysis
- `day_of_week`: Index for day analysis
- `timestamp`: Index with TTL (90 days expiration)
- **Compound Indexes**:
  - `{ post_id: 1, timestamp: -1 }`: Post engagement over time
  - `{ user_id: 1, timestamp: -1 }`: User engagement over time
  - `{ user_id: 1, day_of_week: 1, hour_of_day: 1 }`: Optimal posting times
  - `{ user_id: 1, timestamp: 1 }`: Date range queries
  - `{ user_id: 1, platform: 1 }`: Platform performance
  - `{ platform: 1 }`: Admin platform queries

**TTL Index**: `{ timestamp: 1 }` with `expireAfterSeconds: 7776000` (90 days)

**Pre-save Hook**: Calculates `hour_of_day` and `day_of_week` from `timestamp`

**Usage Example**:
```typescript
import { engagement_model } from '../models/engagement.model';

// Create engagement record
const engagement = new engagement_model({
  post_id: postId,
  user_id: userId,
  timestamp: new Date(),
  platform: 'twitter',
  metrics: {
    likes: 10,
    comments: 5,
    shares: 2,
    clicks: 50,
    impressions: 1000
  }
});
await engagement.save();
// hour_of_day and day_of_week are auto-calculated
```

---

#### 4. Analytics Cache Model (`models/analytics_cache.model.ts`)

**Purpose**: Stores cached analytics data in MongoDB (fallback cache layer)

**Schema Fields**:
- `_id`: MongoDB ObjectId
- `cache_key`: String (unique, required)
- `user_id`: ObjectId (ref: 'user', indexed)
- `data`: Mixed (any type, required)
- `expires_at`: Date (required, indexed with TTL)
- `created_at`: Date

**Indexes**:
- `cache_key`: Unique index (automatic from `unique: true`)
- `user_id`: Index for user cache queries
- `expires_at`: Index with TTL (auto-delete expired entries)

**Usage**: Used as fallback when Redis is unavailable

---

#### 5. Security Log Model (`models/security_log.model.ts`)

**Purpose**: Stores security audit logs (currently used for MongoDB storage, but primary storage is Redis)

**Schema Fields**:
- `_id`: MongoDB ObjectId
- `log_data`: Mixed (any type, required)
- `timestamp`: Date (indexed, default: now)

**Indexes**:
- `timestamp`: Descending index for recent logs
- `{ 'log_data.action': 1, timestamp: -1 }`: Action-based queries
- `{ 'log_data.user_id': 1, timestamp: -1 }`: User-based queries

**Note**: Primary security logging is done in Redis (7-day TTL), this model is for long-term storage if needed.

---

## Controllers

### How Controllers Work

Controllers are the **request handlers** that:
1. Receive HTTP requests from routes
2. Extract and validate request data
3. Call appropriate service methods
4. Emit events for event-driven features
5. Format and send HTTP responses

### Controller Pattern

All controllers follow this pattern:
```typescript
class controller_name {
  async method_name(req: Request, res: Response): Promise<void> {
    try {
      // 1. Validate authentication (if needed)
      if (!req.user) {
        res.status(401).json({ ... });
        return;
      }

      // 2. Extract request data
      const { param1, param2 } = req.body;

      // 3. Call service
      const result = await service.method(param1, param2);

      // 4. Emit events (if needed)
      eventEmitter.emit('event:name', eventData, req);

      // 5. Send success response
      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: result
      });
    } catch (error: any) {
      // 6. Handle errors
      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'ERROR_TYPE',
        ERROR_CODE: 'VTAPP-XXX001',
        ERROR_DESCRIPTION: error.message
      });
    }
  }
}
```

### Controller Details

#### 1. Auth Controller (`controllers/auth.controller.ts`)

**Endpoints**:
- `POST /api/auth/register`: Register new user
- `POST /api/auth/login`: Login user
- `POST /api/auth/refresh`: Refresh access token
- `POST /api/auth/logout`: Logout user

**Key Features**:
- Emits security events for audit logging
- Returns standardized response format
- Handles authentication errors gracefully

**Example**:
```typescript
async register(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, name, role } = req.body;
    const result = await auth_service.register_user({ email, password, name, role });

    // Emit security event
    eventEmitter.emit('security:auth:register', {
      action: 'register',
      status: 'success',
      user_id: result.user._id,
      user_info: { email, name, role }
    }, req);

    res.status(201).json({
      STATUS: 'SUCCESSFUL',
      DB_DATA: result
    });
  } catch (error: any) {
    // Error handling...
  }
}
```

---

#### 2. Post Controller (`controllers/post.controller.ts`)

**Endpoints**:
- `POST /api/posts`: Create post
- `GET /api/posts`: Get posts (with filters, pagination, search)
- `GET /api/posts/:id`: Get post by ID
- `PUT /api/posts/:id`: Update post
- `DELETE /api/posts/:id`: Delete post

**Key Features**:
- Supports offset and cursor-based pagination
- Advanced filtering (status, platform, date range, search)
- Authorization checks (users can only access own posts, admins can access all)
- Emits security events for post operations

**Pagination Types**:
- **Offset-based**: Traditional page/limit (for backward compatibility)
- **Cursor-based**: Uses `_id` as cursor (better performance for large datasets)

---

#### 3. Analytics Controller (`controllers/analytics.controller.ts`)

**Endpoints**:
- `GET /api/analytics/optimal-times`: Get optimal posting times
- `GET /api/analytics/trends`: Get engagement trends
- `GET /api/analytics/performance/platforms`: Get platform performance
- `GET /api/analytics/performance/top-posts`: Get top posts
- `GET /api/analytics/performance/comparison`: Get performance comparison
- `GET /api/analytics/all`: Get all analytics in one call
- `GET /api/analytics/cache-logs`: Get security logs from Redis

**Key Features**:
- Comprehensive analytics endpoints
- Supports multiple time periods and granularities
- Cached responses for performance
- Admin can see all users' data

---

#### 4. Dashboard Controller (`controllers/dashboard.controller.ts`)

**Endpoints**:
- `GET /api/dashboard/overview`: Get dashboard overview

**Key Features**:
- Aggregates multiple data sources
- Returns comprehensive dashboard data
- Cached for 5 minutes

---

## Services

### How Services Work

Services contain the **business logic** and:
1. Handle data processing and transformations
2. Interact with models and databases
3. Implement caching strategies
4. Perform complex calculations
5. Coordinate between multiple data sources

### Service Pattern

Services follow this pattern:
```typescript
class service_name {
  constructor() {
    // Initialize service
  }

  async method_name(params: Type): Promise<ReturnType> {
    try {
      // 1. Validate inputs
      // 2. Check cache
      // 3. Query database
      // 4. Process data
      // 5. Cache results
      // 6. Return results
    } catch (error: any) {
      throw error;
    }
  }
}
```

### Service Details

#### 1. Auth Service (`services/auth.service.ts`)

**Methods**:
- `register_user()`: Register new user, hash password, generate tokens
- `login_user()`: Authenticate user, verify password, generate tokens
- `refresh_access_token()`: Generate new access token from refresh token
- `logout_user()`: Clear refresh token
- `get_user_by_id()`: Get user by ID

**Key Features**:
- Password hashing with bcrypt (12 rounds)
- JWT token generation (access + refresh tokens)
- Refresh token stored in database
- Email normalization (lowercase)

---

#### 2. Post Service (`services/post.service.ts`)

**Methods**:
- `create_post()`: Create new post, schedule if needed
- `get_post_by_id()`: Get post with authorization check
- `get_posts()`: Get posts with filters, pagination, search
- `update_post()`: Update post, reschedule if needed
- `delete_post()`: Delete post, cancel scheduled job
- `get_published_posts_for_user()`: Get user's published posts
- `get_scheduled_posts_to_publish()`: Get posts ready to publish
- `get_posts_by_ids()`: Get multiple posts by IDs

**Key Features**:
- Content validation (max 1000 chars)
- Authorization checks (users can only access own posts)
- Integration with scheduled posts service
- Supports both offset and cursor pagination
- Advanced search with regex sanitization

**Pagination Implementation**:
```typescript
// Cursor-based pagination (better performance)
if (pagination_type === 'cursor') {
  const posts = await post_model.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)  // Fetch one extra to check has_more
    .lean();
  
  const has_more = posts.length > limit;
  const actual_posts = has_more ? posts.slice(0, limit) : posts;
  const next_cursor = has_more ? actual_posts[actual_posts.length - 1]._id : undefined;
  
  return { posts: actual_posts, next_cursor, has_more };
}
```

---

#### 3. Analytics Service (`services/analytics.service.ts`)

**Methods**:
- `get_post_analytics()`: Get analytics for specific post
- `get_optimal_posting_times()`: Calculate optimal posting times
- `get_engagement_trends()`: Get engagement trends over time
- `get_platform_performance()`: Compare platform performance
- `get_top_posts()`: Get top performing posts
- `get_performance_comparison()`: Comprehensive performance comparison

**Key Features**:
- **Optimal Posting Times Algorithm**:
  - Uses MongoDB aggregation pipeline
  - Statistical analysis (mean, variance, standard deviation)
  - Outlier detection (3-sigma rule)
  - Weighted averages (recent data gets 2x weight)
  - Confidence scores based on sample size
  - Returns top 5 optimal time slots

- **Engagement Trends**:
  - Supports hourly, daily, weekly granularity
  - Moving averages (7-day/7-hour/4-week windows)
  - Growth calculations (period-over-period comparison)
  - Uses MongoDB `$setWindowFields` for efficient moving averages

- **Performance Metrics**:
  - Engagement rate calculation
  - Click-through rate (CTR)
  - Performance scores
  - Platform comparisons

**Optimal Posting Times Algorithm Details**:
```typescript
// 1. Filter last 30 days of data
// 2. Group by day_of_week and hour_of_day
// 3. Calculate engagement rate for each record
// 4. Calculate mean, variance, std_dev for each time slot
// 5. Filter outliers (3-sigma rule)
// 6. Calculate weighted average (recent data 2x weight)
// 7. Calculate confidence scores
// 8. Sort by average engagement
// 9. Return top 5
```

---

#### 4. Dashboard Service (`services/dashboard.service.ts`)

**Methods**:
- `get_dashboard_overview()`: Get comprehensive dashboard data

**Key Features**:
- Aggregates data from multiple sources
- Parallel query execution for performance
- Returns:
  - Post counts (published, scheduled, draft)
  - Total engagement (all-time, last 30 days)
  - Average engagement rate
  - Best performing platform
  - Engagement chart data (last 30 days)
  - Top 5 posts
  - Optimal posting times

**Performance Optimization**:
```typescript
// Run all queries in parallel
const [
  post_counts,
  all_time_engagement,
  last_30d_engagement,
  engagement_chart,
  platform_performance,
  top_posts,
  optimal_times
] = await Promise.all([
  // All queries run simultaneously
]);
```

---

## Redis Integration

### How Redis Works in This Project

Redis is used for:
1. **Caching**: Fast data retrieval
2. **Security Logs**: Temporary storage (7-day TTL)
3. **BullMQ Backend**: Job queue storage
4. **Session Management**: (if needed in future)

### Redis Connection (`_core_app_connectivities/redis.ts`)

**Configuration**:
- Connection URL: `REDIS_URL` environment variable
- Fallback: Individual server configuration
- Retry strategy: Exponential backoff
- Failover support: Multiple Redis servers

**Key Features**:
- Automatic reconnection
- Error handling
- Connection pooling
- BullMQ compatibility (`maxRetriesPerRequest: null`)

**Usage**:
```typescript
import redis_client from './_core_app_connectivities/redis';

// Set value
await redis_client.setex('key', 3600, JSON.stringify(data));

// Get value
const data = await redis_client.get('key');
const parsed = JSON.parse(data);
```

### Cache Utility (`utils/cache.util.ts`)

**Multi-layer Caching Strategy**:
1. **Redis** (Primary): Fast in-memory cache
2. **MongoDB** (Fallback): Persistent cache if Redis fails
3. **Compute** (Last resort): Calculate if cache miss

**Methods**:
- `get_from_redis()`: Get from Redis
- `set_in_redis()`: Set in Redis with TTL
- `get_from_mongodb()`: Get from MongoDB cache
- `set_in_mongodb()`: Set in MongoDB cache
- `get_or_compute()`: Cache-aside pattern
- `save_security_log()`: Save security log to Redis
- `get_security_logs()`: Get security logs from Redis
- `invalidate_cache()`: Invalidate cache by pattern
- `invalidate_user_cache()`: Invalidate user's cache

**Cache-aside Pattern**:
```typescript
async get_or_compute<T>(
  cache_key: string,
  user_id: string,
  compute_fn: () => Promise<T>,
  ttl_seconds: number
): Promise<T> {
  // 1. Try Redis
  let cached = await this.get_from_redis(cache_key);
  if (cached) return cached;

  // 2. Try MongoDB
  cached = await this.get_from_mongodb(cache_key);
  if (cached) {
    // Also set in Redis for next time
    await this.set_in_redis(cache_key, cached, ttl_seconds);
    return cached;
  }

  // 3. Compute
  const computed = await compute_fn();
  
  // 4. Cache asynchronously (non-blocking)
  Promise.all([
    this.set_in_redis(cache_key, computed, ttl_seconds),
    this.set_in_mongodb(cache_key, user_id, computed, ttl_seconds)
  ]).catch(() => {}); // Don't fail request if cache fails

  return computed;
}
```

**Security Logs in Redis**:
- Stored with 7-day TTL
- Uses sorted sets for time-based queries
- Key format: `security_log:user_id:timestamp`
- User logs key: `security_log:user:user_id` (sorted set)

---

## BullMQ (Job Queue System)

### How BullMQ Works

**BullMQ** is a Redis-based job queue system (NOT RabbitMQ). It provides:
- Job scheduling and processing
- Recurring jobs (cron patterns)
- Job retries and error handling
- Job monitoring and management
- Priority queues

### BullMQ Manager (`_core_app_connectivities/bullmq.ts`)

**Features**:
- Queue management (get or create queues)
- Worker management (process jobs)
- Job enqueueing with options
- Job monitoring

**Methods**:
- `getQueue()`: Get or create queue
- `createWorker()`: Create worker to process jobs
- `enqueueJob()`: Add job to queue
- `getJob()`: Get job by ID
- `removeJob()`: Remove job from queue
- `getQueueStats()`: Get queue statistics
- `close()`: Graceful shutdown

**Queue Configuration**:
```typescript
const queue = new Queue(queueName, {
  connection: redis_client,
  defaultJobOptions: {
    attempts: 3,                    // Retry 3 times
    backoff: {
      type: 'exponential',
      delay: 2000                   // Start with 2s delay
    },
    removeOnComplete: {
      age: 24 * 3600,               // Keep completed jobs for 24h
      count: 1000                   // Keep last 1000 completed
    },
    removeOnFail: {
      age: 7 * 24 * 3600            // Keep failed jobs for 7 days
    }
  }
});
```

**Worker Configuration**:
```typescript
const worker = new Worker(queueName, async (job: Job) => {
  // Process job
  return result;
}, {
  connection: redis_client,
  concurrency: 1,                   // Process 1 job at a time
  limiter: {                        // Optional rate limiting
    max: 10,
    duration: 1000                  // 10 jobs per second
  }
});
```

**Recurring Jobs**:
```typescript
// Cron pattern (every 30 seconds)
await bullmq_manager.enqueueJob(
  'queue-name',
  'job-name',
  {},
  {
    repeat: {
      pattern: '*/30 * * * * *'     // Cron: second minute hour day month weekday
    },
    jobId: 'unique-job-id'          // Prevents duplicates
  }
);

// Or repeat every X milliseconds
await bullmq_manager.enqueueJob(
  'queue-name',
  'job-name',
  {},
  {
    repeat: {
      every: 30000                  // Every 30 seconds
    }
  }
);
```

### Background Services Using BullMQ

#### 1. Engagement Simulation Service (`_bg_services/engagement_simulation.service.ts`)

**Purpose**: Simulates engagement metrics for published posts

**How it Works**:
1. Runs every 30 seconds (recurring job)
2. Fetches all published posts
3. Generates random engagement metrics
4. Applies multipliers based on:
   - Time of day (peak hours: 9am-5pm)
   - Day of week (weekdays vs weekends)
   - Post age (newer posts get more engagement)
5. Creates engagement records in database
6. Invalidates cache for affected users
7. Emits real-time updates via Socket.IO

**Queue**: `engagement-simulation`
**Frequency**: Every 30 seconds
**Concurrency**: 1 (processes one batch at a time)

---

#### 2. Scheduled Posts Service (`_bg_services/scheduled_posts.service.ts`)

**Purpose**: Publishes scheduled posts at their scheduled time

**How it Works**:
1. When post is created/updated with `status: 'scheduled'`
2. Service schedules a BullMQ job with delay
3. Job executes at scheduled time
4. Updates post status to `published`
5. Sets `published_at` timestamp

**Queue**: `scheduled-posts`
**Concurrency**: 5 (can process 5 posts concurrently)
**Job ID Format**: `publish-post-{post_id}` (prevents duplicates)

**Example**:
```typescript
// Schedule post for 1 hour from now
const scheduled_at = new Date(Date.now() + 3600000);
await scheduled_posts_service.schedule_post_publication(post_id, scheduled_at);

// BullMQ creates a delayed job that executes in 1 hour
```

---

#### 3. Cache Warming Service (`_bg_services/cache_warming.service.ts`)

**Purpose**: Pre-populates cache during off-peak hours

**How it Works**:
1. Runs during off-peak hours (2 AM - 6 AM daily)
2. Fetches all active users
3. Pre-computes and caches:
   - Dashboard overview
   - Optimal posting times
   - Recent engagement trends
4. Improves response times during peak usage

**Queue**: `cache-warming`
**Frequency**: Every hour from 2 AM to 6 AM
**Cron Pattern**: `0 2-6 * * *`

---

### Bull Board Dashboard

**Access**: `http://localhost:PORT/admin/queues`

**Features**:
- View all queues
- Monitor job status (waiting, active, completed, failed, delayed)
- View job details (data, logs, errors)
- Retry failed jobs
- Remove jobs
- Queue statistics

**Setup**: See `admin_board.ts`

---

## Routes & API Endpoints

### Route Structure

Routes are organized by feature:
- `/api/auth/*`: Authentication endpoints
- `/api/posts/*`: Post management endpoints
- `/api/analytics/*`: Analytics endpoints
- `/api/dashboard/*`: Dashboard endpoints

### Route Pattern

```typescript
router.METHOD(
  '/path',
  middleware1,           // Rate limiting
  middleware2,           // Authentication
  middleware3,           // Validation
  controller.method      // Controller handler
);
```

### API Endpoints

#### Authentication Routes (`routes/auth.routes.ts`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | No | Register new user |
| POST | `/api/auth/login` | No | Login user |
| POST | `/api/auth/refresh` | No | Refresh access token |
| POST | `/api/auth/logout` | Yes | Logout user |

---

#### Post Routes (`routes/post.routes.ts`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/posts` | Yes | Get posts (with filters, pagination) |
| POST | `/api/posts` | Yes | Create post |
| GET | `/api/posts/:id` | Yes | Get post by ID |
| PUT | `/api/posts/:id` | Yes | Update post |
| DELETE | `/api/posts/:id` | Yes | Delete post |
| GET | `/api/posts/:id/analytics` | Yes | Get post analytics |

**Query Parameters for GET /api/posts**:
- `pagination_type`: 'offset' | 'cursor' (default: 'offset')
- `page`: Page number (offset pagination)
- `cursor`: Cursor for next page (cursor pagination)
- `limit`: Items per page (default: 20, max: 100)
- `status`: Filter by status
- `platform`: Filter by platform
- `start_date`: Start date filter
- `end_date`: End date filter
- `search`: Search in content
- `sort`: Sort field (prefix with '-' for descending)

---

#### Analytics Routes (`routes/analytics.routes.ts`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/analytics/optimal-times` | Yes | Get optimal posting times |
| GET | `/api/analytics/trends` | Yes | Get engagement trends |
| GET | `/api/analytics/performance/platforms` | Yes | Get platform performance |
| GET | `/api/analytics/performance/top-posts` | Yes | Get top posts |
| GET | `/api/analytics/performance/comparison` | Yes | Get performance comparison |
| GET | `/api/analytics/all` | Yes | Get all analytics |
| GET | `/api/analytics/cache-logs` | Yes | Get security logs |

**Query Parameters for GET /api/analytics/trends**:
- `period`: Time period (e.g., '7d', '30d', '90d')
- `granularity`: 'hourly' | 'daily' | 'weekly'
- `metric`: 'engagement' | 'impressions' | 'clicks'

---

#### Dashboard Routes (`routes/dashboard.routes.ts`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/dashboard/overview` | Yes | Get dashboard overview |

---

### Response Format

**Success Response**:
```json
{
  "STATUS": "SUCCESSFUL",
  "ERROR_CODE": "",
  "ERROR_FILTER": "",
  "ERROR_DESCRIPTION": "",
  "DB_DATA": {
    // Response data
  }
}
```

**Error Response**:
```json
{
  "STATUS": "ERROR",
  "ERROR_FILTER": "ERROR_TYPE",
  "ERROR_CODE": "VTAPP-XXX001",
  "ERROR_DESCRIPTION": "Error message"
}
```

---

## Middlewares

### 1. Auth Middleware (`middlewares/auth.middleware.ts`)

**Methods**:
- `authenticate`: Verify JWT token, attach user to request
- `authorize_admin`: Check if user is admin

**Features**:
- Extracts token from `Authorization: Bearer <token>` header
- Verifies token signature and expiration
- Automatically refreshes expired tokens (if refresh token provided)
- Attaches user info to `req.user`
- Sets new access token in response header if refreshed

**Usage**:
```typescript
router.get('/protected', auth_middleware.authenticate, controller.method);
router.get('/admin', auth_middleware.authenticate, auth_middleware.authorize_admin, controller.method);
```

---

### 2. Rate Limit Middleware (`middlewares/rate_limit.middleware.ts`)

**Rate Limiters**:
- `auth_rate_limiter`: 30 requests per 15 minutes (for auth endpoints)
- `api_rate_limiter`: 1000 requests per hour (for general API endpoints)

**Features**:
- IP-based rate limiting
- Standard rate limit headers
- Custom error messages
- Configurable via environment variables

**Response Headers**:
- `X-RateLimit-Limit`: Maximum requests
- `X-RateLimit-Remaining`: Remaining requests
- `X-RateLimit-Reset`: Reset timestamp
- `Retry-After`: Seconds to wait

---

## Background Services

### Service Initialization

Background services are initialized in `app.ts` when MongoDB connection is ready:

```typescript
const start_background_services = async () => {
  await engagement_simulation_service.initialize();
  await scheduled_posts_service.initialize();
  await cache_warming_service.initialize();
};
```

### Service Details

See [BullMQ Section](#bullmq-job-queue-system) for detailed information about each background service.

---

## Event-Driven Architecture

### How Events Work

The application uses **Node.js EventEmitter** for event-driven architecture:

1. **Controllers emit events** when actions occur
2. **Event Manager** (`events_driven/events_manag.ts`) listens to events
3. **Event handlers** process events (e.g., save security logs)

### Event Types

**Security Events**:
- `security:auth:register`: User registration
- `security:auth:login`: User login
- `security:auth:logout`: User logout
- `security:auth:refresh_token`: Token refresh
- `security:post:create`: Post creation
- `security:post:update`: Post update
- `security:post:delete`: Post deletion
- `security:authorization:failure`: Authorization failure

### Event Manager (`events_driven/events_manag.ts`)

**Responsibilities**:
- Listen to all security events
- Extract request information (IP, user agent, etc.)
- Save security logs to Redis
- Handle errors gracefully (don't break main flow)

**Event Data Structure**:
```typescript
{
  action: 'register' | 'login' | 'logout' | 'create' | 'update' | 'delete',
  status: 'success' | 'failure',
  user_id: string,
  user_info: { email, name, role },
  // ... additional data
  request_info: {
    ip_address: string,
    user_agent: string,
    method: string,
    url: string,
    // ... more request details
  },
  timestamp: string
}
```

**Usage Example**:
```typescript
// In controller
eventEmitter.emit('security:auth:login', {
  action: 'login',
  status: 'success',
  user_id: user._id,
  user_info: { email: user.email, role: user.role }
}, req);

// Event manager automatically saves to Redis
```

---

## Caching Strategy

### Multi-Layer Caching

1. **Redis (L1 Cache)**: Fast in-memory cache
   - TTL: Varies by data type (5 min - 1 hour)
   - Used for: Analytics, dashboard, optimal times

2. **MongoDB (L2 Cache)**: Persistent cache
   - TTL: Same as Redis
   - Used as fallback if Redis fails

3. **Compute**: Last resort
   - Used if both caches miss

### Cache Keys

**Format**: `{prefix}:{type}:{identifier}:{params}`

**Examples**:
- `social_media_analytics:dashboard_overview:user:123`
- `social_media_analytics:optimal_times:user:123:role:user`
- `social_media_analytics:trends:user:123:30d:daily:engagement:role:user`

### Cache TTLs

| Data Type | TTL |
|-----------|-----|
| Dashboard Overview | 5 minutes |
| Optimal Posting Times | 1 hour |
| Engagement Trends | 15 minutes |
| Platform Performance | 15 minutes |
| Top Posts | 15 minutes |
| Security Logs | 7 days |

### Cache Invalidation

**Triggers**:
- Post created/updated/deleted → Invalidate user cache
- Engagement created → Invalidate user analytics cache
- User action → Invalidate user-specific cache

**Methods**:
- `invalidate_user_cache(user_id)`: Invalidate all user cache
- `invalidate_cache(pattern)`: Invalidate by pattern

---

## Authentication & Authorization

### JWT Authentication

**Token Types**:
1. **Access Token**: Short-lived (15 minutes default)
   - Used for API authentication
   - Stored in `Authorization: Bearer <token>` header

2. **Refresh Token**: Long-lived (7 days default)
   - Used to refresh access token
   - Stored in database (user model)
   - Can be sent in request body or `x-refresh-token` header

**Token Payload**:
```typescript
{
  user_id: string,
  email: string,
  role: 'admin' | 'user'
}
```

### Authentication Flow

1. **Login/Register**:
   - User provides credentials
   - Server validates and generates tokens
   - Returns both access and refresh tokens

2. **API Request**:
   - Client sends access token in header
   - Middleware verifies token
   - If expired, tries to refresh automatically
   - Attaches user info to `req.user`

3. **Token Refresh**:
   - Client sends refresh token
   - Server verifies refresh token
   - Generates new access token
   - Returns new access token

4. **Logout**:
   - Server clears refresh token from database
   - Client discards tokens

### Authorization

**Role-Based Access Control (RBAC)**:
- **User Role**: Can only access own data
- **Admin Role**: Can access all users' data

**Authorization Checks**:
- Performed in services
- Users can only access own posts/analytics
- Admins can access all data

---

## Real-time Features (Socket.IO)

### How Socket.IO Works

Socket.IO provides **WebSocket-based real-time communication**:

1. **Client connects** with authentication token
2. **Server authenticates** connection
3. **User joins rooms**:
   - `user:{user_id}`: User-specific room
   - `admin`: Admin room (if admin)
4. **Server emits events** to rooms
5. **Clients receive** real-time updates

### Socket.IO Manager (`_core_app_connectivities/socket.io.ts`)

**Features**:
- Authentication middleware for connections
- Room management
- User tracking
- Event emission methods

**Methods**:
- `emitToUser(user_id, event, data)`: Emit to specific user
- `emitToAll(event, data)`: Emit to all users
- `emitToAdmins(event, data)`: Emit to admin users only

### Real-time Events

**Engagement Updates**:
- Event: `engagement_chart_update`
- Triggered: When new engagement is created
- Data: Engagement chart data, total engagement

**Data Updated**:
- Event: `engagement_data_updated`
- Triggered: When engagement data changes
- Recipients: Admin users

### Client Connection Example

```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:6050', {
  auth: {
    token: 'your-access-token'
  }
});

socket.on('engagement_chart_update', (data) => {
  console.log('New engagement data:', data);
});
```

---

## Database Design

### Collections

1. **users**: User accounts
2. **posts**: Social media posts
3. **engagements**: Engagement metrics
4. **analytics_caches**: Cached analytics data
5. **security_logs**: Security audit logs (optional, primary in Redis)

### Relationships

```
users (1) ──< (many) posts
posts (1) ──< (many) engagements
users (1) ──< (many) analytics_caches
```

### Indexes Strategy

**Single Field Indexes**:
- Frequently queried fields
- Unique constraints
- TTL indexes

**Compound Indexes**:
- Multi-field queries
- Sorted queries
- Range queries

**Index Examples**:
- `{ user_id: 1, status: 1, created_at: -1 }`: User posts by status, sorted by date
- `{ user_id: 1, timestamp: 1 }`: User engagements by time
- `{ status: 1, scheduled_at: 1 }`: Scheduled posts query

---

## Performance Optimizations

### Database Optimizations

1. **Indexes**: Comprehensive indexing strategy
2. **Aggregation Pipelines**: Complex queries in database
3. **Lean Queries**: Use `.lean()` to return plain objects
4. **Projection**: Select only needed fields
5. **Connection Pooling**: MongoDB connection pool (max 250)

### Caching Optimizations

1. **Multi-layer Caching**: Redis + MongoDB
2. **Cache-aside Pattern**: Compute on miss, cache on hit
3. **Async Cache Writes**: Don't block responses
4. **TTL Management**: Appropriate expiration times

### Query Optimizations

1. **Parallel Queries**: Use `Promise.all()` for independent queries
2. **Cursor Pagination**: Better than offset for large datasets
3. **Aggregation Pipelines**: Process in database, not in application
4. **Field Selection**: Only fetch needed fields

### Background Job Optimizations

1. **Batch Processing**: Process multiple items in one job
2. **Concurrency Control**: Appropriate concurrency limits
3. **Job Retries**: Exponential backoff for failures
4. **Job Cleanup**: Automatic removal of old jobs

---

## Security Features

### Authentication Security

1. **Password Hashing**: bcrypt with 12 rounds
2. **JWT Tokens**: Signed with secret keys
3. **Token Expiration**: Short-lived access tokens
4. **Refresh Tokens**: Stored securely in database

### Authorization Security

1. **Role-Based Access**: User and admin roles
2. **Resource Ownership**: Users can only access own data
3. **Middleware Protection**: All protected routes use auth middleware

### API Security

1. **Rate Limiting**: Prevents abuse
2. **CORS**: Configured allowed origins
3. **Helmet**: Security headers
4. **Input Validation**: Joi validation schemas
5. **SQL Injection Prevention**: Mongoose parameterized queries
6. **XSS Prevention**: Input sanitization

### Security Logging

1. **Audit Trail**: All security events logged
2. **Request Tracking**: IP, user agent, timestamps
3. **Redis Storage**: 7-day retention
4. **Automatic Cleanup**: TTL-based expiration

---

## API Documentation

### Swagger/OpenAPI

**Access**: `http://localhost:PORT/api-docs`

**Features**:
- Interactive API documentation
- Request/response examples
- Authentication testing
- Schema definitions

**Configuration**: `config/swagger.config.ts`

### API Endpoints Summary

See [Routes & API Endpoints](#routes--api-endpoints) section for complete list.

---

## Environment Variables

### Required Variables

```env
# Server
PORT=6050
NODE_ENV=production

# MongoDB
MONGO_CONNECTION_STRING=mongodb://...

# Redis
REDIS_URL=redis://...

# JWT
JWT_ACCESS_SECRET=your-secret
JWT_REFRESH_SECRET=your-secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:3001

# Bcrypt
BCRYPT_ROUNDS=12
```

---

## Running the Application

### Development

```bash
npm install
npm run dev
```

### Production

```bash
npm run build
npm start
```

### Scripts

- `npm run dev`: Start development server
- `npm run build`: Build TypeScript
- `npm start`: Start production server
- `npm test`: Run tests
- `npm run seed-posts`: Seed sample posts

---

## Conclusion

This guide provides a comprehensive overview of the Social Media Analytics Platform. The architecture is designed for:

- **Scalability**: Horizontal scaling with stateless services
- **Performance**: Caching, indexing, and optimized queries
- **Reliability**: Error handling, retries, and graceful degradation
- **Security**: Authentication, authorization, and audit logging
- **Maintainability**: Clean code, separation of concerns, and documentation

For specific implementation details, refer to the source code files mentioned in each section.

