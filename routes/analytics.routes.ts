import { Router } from 'express';
import analytics_controller from '../controllers/analytics.controller';
import analytics_validation from '../validations/analytics.validation';
import auth_middleware from '../middlewares/auth.middleware';
import { api_rate_limiter } from '../middlewares/rate_limit.middleware';

const router = Router();

/**
 * @swagger
 * /api/analytics/optimal-times:
 *   get:
 *     summary: Get optimal posting times
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Optimal posting times retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/optimal-times',
  api_rate_limiter,
  auth_middleware.authenticate,
  analytics_controller.get_optimal_posting_times.bind(analytics_controller)
);

/**
 * @swagger
 * /api/analytics/trends:
 *   get:
 *     summary: Get engagement trends
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           default: 30d
 *           pattern: '^\\d+d$'
 *         description: Time period (e.g., 7d, 30d, 90d)
 *       - in: query
 *         name: granularity
 *         schema:
 *           type: string
 *           enum: [hourly, daily, weekly]
 *           default: daily
 *         description: Time granularity
 *       - in: query
 *         name: metric
 *         schema:
 *           type: string
 *           enum: [engagement, likes, comments, shares, clicks, impressions]
 *           default: engagement
 *         description: Metric to analyze
 *     responses:
 *       200:
 *         description: Engagement trends retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/trends',
  api_rate_limiter,
  auth_middleware.authenticate,
  analytics_validation.validate_trends_query,
  analytics_controller.get_engagement_trends.bind(analytics_controller)
);

/**
 * @swagger
 * /api/analytics/performance/platforms:
 *   get:
 *     summary: Get platform performance comparison
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Platform performance retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/performance/platforms',
  api_rate_limiter,
  auth_middleware.authenticate,
  analytics_controller.get_platform_performance.bind(analytics_controller)
);

/**
 * @swagger
 * /api/analytics/performance/top-posts:
 *   get:
 *     summary: Get top performing posts
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of top posts to return
 *     responses:
 *       200:
 *         description: Top posts retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/performance/top-posts',
  api_rate_limiter,
  auth_middleware.authenticate,
  analytics_controller.get_top_posts.bind(analytics_controller)
);

/**
 * @swagger
 * /api/analytics/performance/comparison:
 *   get:
 *     summary: Get performance comparison
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for comparison
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for comparison
 *     responses:
 *       200:
 *         description: Performance comparison retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/performance/comparison',
  api_rate_limiter,
  auth_middleware.authenticate,
  analytics_validation.validate_performance_comparison_query,
  analytics_controller.get_performance_comparison.bind(analytics_controller)
);

/**
 * @swagger
 * /api/analytics/all:
 *   get:
 *     summary: Get all analytics data in one call (comprehensive endpoint)
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           default: 30d
 *         description: Time period (e.g., 7d, 30d, 90d)
 *       - in: query
 *         name: granularity
 *         schema:
 *           type: string
 *           enum: [hourly, daily, weekly]
 *           default: daily
 *         description: Time granularity for trends
 *       - in: query
 *         name: metric
 *         schema:
 *           type: string
 *           default: engagement
 *         description: Metric to analyze
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of top posts to return
 *     responses:
 *       200:
 *         description: All analytics data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/all',
  api_rate_limiter,
  auth_middleware.authenticate,
  analytics_controller.get_all_analytics.bind(analytics_controller)
);

/**
 * @swagger
 * /api/analytics/cache-logs:
 *   get:
 *     summary: Get security logs from Redis cache for a specific user (last 7 days)
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: user_id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID to get security logs for
 *     responses:
 *       200:
 *         description: Security logs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/cache-logs',
  api_rate_limiter,
  auth_middleware.authenticate,
  analytics_controller.get_cache_access_logs.bind(analytics_controller)
);

export default router;

