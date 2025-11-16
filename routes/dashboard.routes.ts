import { Router } from 'express';
import dashboard_controller from '../controllers/dashboard.controller';
import auth_middleware from '../middlewares/auth.middleware';
import { api_rate_limiter } from '../middlewares/rate_limit.middleware';

const router = Router();

/**
 * @swagger
 * /api/dashboard/overview:
 *   get:
 *     summary: Get dashboard overview with key metrics
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard overview retrieved successfully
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
  '/overview',
  api_rate_limiter,
  auth_middleware.authenticate,
  dashboard_controller.get_overview.bind(dashboard_controller)
);

export default router;

