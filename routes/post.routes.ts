import { Router } from 'express';
import post_controller from '../controllers/post.controller';
import analytics_controller from '../controllers/analytics.controller';
import post_validation from '../validations/post.validation';
import auth_middleware from '../middlewares/auth.middleware';
import { api_rate_limiter } from '../middlewares/rate_limit.middleware';

const router = Router();

/**
 * @swagger
 * /api/posts:
 *   get:
 *     summary: Get all posts with filters, pagination, search, and sort
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: pagination_type
 *         schema:
 *           type: string
 *           enum: [offset, cursor]
 *           default: offset
 *         description: Type of pagination (offset or cursor-based). Cursor-based is recommended for better performance with large datasets.
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number (for offset-based pagination)
 *       - in: query
 *         name: cursor
 *         schema:
 *           type: string
 *         description: Cursor for cursor-based pagination (use the next_cursor from previous response)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *           minimum: 1
 *           maximum: 100
 *         description: Items per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, scheduled, published, failed]
 *         description: Filter by status
 *       - in: query
 *         name: platform
 *         schema:
 *           type: string
 *           enum: [twitter, facebook, instagram, linkedin]
 *         description: Filter by platform
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in content
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           default: -created_at
 *         description: Sort field (prefix with - for descending)
 *     responses:
 *       200:
 *         description: Posts retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             examples:
 *               offset_pagination:
 *                 summary: Offset-based pagination response
 *                 value:
 *                   STATUS: 'SUCCESSFUL'
 *                   DB_DATA:
 *                     posts: []
 *                     total: 100
 *                     page: 1
 *                     limit: 20
 *                     total_pages: 5
 *               cursor_pagination:
 *                 summary: Cursor-based pagination response
 *                 value:
 *                   STATUS: 'SUCCESSFUL'
 *                   DB_DATA:
 *                     posts: []
 *                     limit: 20
 *                     next_cursor: '507f1f77bcf86cd799439011'
 *                     has_more: true
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/',
  api_rate_limiter,
  auth_middleware.authenticate,
  post_validation.validate_query_params,
  post_controller.get_posts.bind(post_controller)
);

/**
 * @swagger
 * /api/posts:
 *   post:
 *     summary: Create a new post
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreatePostRequest'
 *     responses:
 *       201:
 *         description: Post created successfully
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
router.post(
  '/',
  api_rate_limiter,
  auth_middleware.authenticate,
  post_validation.validate_create,
  post_controller.create_post.bind(post_controller)
);

/**
 * @swagger
 * /api/posts/{id}:
 *   get:
 *     summary: Get post by ID
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *     responses:
 *       200:
 *         description: Post retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       404:
 *         description: Post not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/:id',
  api_rate_limiter,
  auth_middleware.authenticate,
  post_controller.get_post_by_id.bind(post_controller)
);

/**
 * @swagger
 * /api/posts/{id}:
 *   put:
 *     summary: Update a post
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdatePostRequest'
 *     responses:
 *       200:
 *         description: Post updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       404:
 *         description: Post not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put(
  '/:id',
  api_rate_limiter,
  auth_middleware.authenticate,
  post_validation.validate_update,
  post_controller.update_post.bind(post_controller)
);

/**
 * @swagger
 * /api/posts/{id}:
 *   delete:
 *     summary: Delete a post
 *     tags: [Posts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *     responses:
 *       200:
 *         description: Post deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       404:
 *         description: Post not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete(
  '/:id',
  api_rate_limiter,
  auth_middleware.authenticate,
  post_controller.delete_post.bind(post_controller)
);

/**
 * @swagger
 * /api/posts/{id}/analytics:
 *   get:
 *     summary: Get analytics for a specific post
 *     tags: [Posts, Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *     responses:
 *       200:
 *         description: Post analytics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       404:
 *         description: Post not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/:id/analytics',
  api_rate_limiter,
  auth_middleware.authenticate,
  analytics_controller.get_post_analytics.bind(analytics_controller)
);

export default router;

