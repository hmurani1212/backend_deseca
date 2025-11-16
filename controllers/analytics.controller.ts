import { Request, Response } from 'express';
import analytics_service from '../services/analytics.service';
import { post_model } from '../models/post.model';
import cache_util from '../utils/cache.util';
import mongoose from 'mongoose';

class analytics_controller {
  async get_post_analytics(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: analytics.controller.ts | get_post_analytics | Get post analytics request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-ANAL001',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;

      const analytics = await analytics_service.get_post_analytics(
        id,
        req.user.user_id,
        req.user.role
      );

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: analytics,
      });
    } catch (error: any) {
      // console.error('FILE: analytics.controller.ts | get_post_analytics | Error:', error);

      if (error.message === 'Unauthorized to access this post analytics') {
        res.status(403).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-ANAL002',
          ERROR_DESCRIPTION: error.message,
        });
        return;
      }

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-ANAL003',
        ERROR_DESCRIPTION: error.message || 'Failed to get post analytics',
      });
    }
  }

  async get_optimal_posting_times(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: analytics.controller.ts | get_optimal_posting_times | Get optimal posting times request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-ANAL004',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const optimal_times = await analytics_service.get_optimal_posting_times(req.user.user_id, req.user.role);

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: optimal_times,
      });
    } catch (error: any) {
      // console.error('FILE: analytics.controller.ts | get_optimal_posting_times | Error:', error);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-ANAL005',
        ERROR_DESCRIPTION: error.message || 'Failed to get optimal posting times',
      });
    }
  }

  async get_engagement_trends(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: analytics.controller.ts | get_engagement_trends | Get engagement trends request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-ANAL006',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const period = (req.query.period as string) || '30d';
      const granularity = (req.query.granularity as 'hourly' | 'daily' | 'weekly') || 'daily';
      const metric = (req.query.metric as string) || 'engagement';

      const trends = await analytics_service.get_engagement_trends(
        req.user.user_id,
        period,
        granularity,
        metric,
        req.user.role
      );

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: trends,
      });
    } catch (error: any) {
      // console.error('FILE: analytics.controller.ts | get_engagement_trends | Error:', error);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-ANAL007',
        ERROR_DESCRIPTION: error.message || 'Failed to get engagement trends',
      });
    }
  }

  async get_platform_performance(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: analytics.controller.ts | get_platform_performance | Get platform performance request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-ANAL008',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const performance = await analytics_service.get_platform_performance(req.user.user_id, req.user.role);

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: performance,
      });
    } catch (error: any) {
      // console.error('FILE: analytics.controller.ts | get_platform_performance | Error:', error);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-ANAL009',
        ERROR_DESCRIPTION: error.message || 'Failed to get platform performance',
      });
    }
  }

  async get_top_posts(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: analytics.controller.ts | get_top_posts | Get top posts request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-ANAL010',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

      const top_posts = await analytics_service.get_top_posts(req.user.user_id, limit, req.user.role);

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: top_posts,
      });
    } catch (error: any) {
      // console.error('FILE: analytics.controller.ts | get_top_posts | Error:', error);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-ANAL011',
        ERROR_DESCRIPTION: error.message || 'Failed to get top posts',
      });
    }
  }

  async get_performance_comparison(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: analytics.controller.ts | get_performance_comparison | Get performance comparison request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-ANAL012',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const start_date = req.query.start_date ? new Date(req.query.start_date as string) : undefined;
      const end_date = req.query.end_date ? new Date(req.query.end_date as string) : undefined;

      const comparison = await analytics_service.get_performance_comparison(
        req.user.user_id,
        start_date,
        end_date,
        req.user.role
      );

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: comparison,
      });
    } catch (error: any) {
      // console.error('FILE: analytics.controller.ts | get_performance_comparison | Error:', error);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-ANAL013',
        ERROR_DESCRIPTION: error.message || 'Failed to get performance comparison',
      });
    }
  }

  // Comprehensive analytics endpoint - returns all analytics data in one call
  async get_all_analytics(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: analytics.controller.ts | get_all_analytics | Get all analytics request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-ANAL014',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const period = (req.query.period as string) || '30d';
      const granularity = (req.query.granularity as 'hourly' | 'daily' | 'weekly') || 'daily';
      const metric = (req.query.metric as string) || 'engagement';
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

      // Get all analytics data in parallel
      const [
        engagement_trends,
        platform_performance,
        top_posts,
        optimal_posting_times,
      ] = await Promise.all([
        analytics_service.get_engagement_trends(
          req.user.user_id,
          period,
          granularity,
          metric,
          req.user.role
        ),
        analytics_service.get_platform_performance(req.user.user_id, req.user.role),
        analytics_service.get_top_posts(req.user.user_id, limit, req.user.role),
        analytics_service.get_optimal_posting_times(req.user.user_id, req.user.role),
      ]);

      // Get post details for top posts
      const top_post_ids = top_posts.map(p => p.post_id);
      const object_ids = top_post_ids.map(id => new mongoose.Types.ObjectId(id));
      
      const post_query: any = {
        _id: { $in: object_ids },
      };
      
      if (req.user.role !== 'admin') {
        post_query.user_id = new mongoose.Types.ObjectId(req.user.user_id);
      }
      
      const top_posts_details = await post_model.find(post_query).lean();
      
      const top_posts_with_details = top_posts.map(top_post => {
        const post_detail = top_posts_details.find((p: any) => p._id.toString() === top_post.post_id);
        if (!post_detail) return null;
        return {
          ...top_post,
          content: (post_detail as any).content?.substring(0, 100) || '',
          platform: (post_detail as any).platform || '',
        };
      }).filter(post => post !== null);

      // Format optimal posting times
      const formatted_optimal_times = optimal_posting_times.map(opt => ({
        day_of_week: opt.day_of_week,
        hour: opt.hour,
        day_name: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][opt.day_of_week],
        average_engagement: Math.round(opt.average_engagement * 100) / 100,
        confidence_score: Math.round(opt.confidence_score * 100) / 100,
      }));

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: {
          engagement_trends,
          platform_performance,
          top_posts: top_posts_with_details,
          optimal_posting_times: formatted_optimal_times,
        },
      });
    } catch (error: any) {
      // console.error('FILE: analytics.controller.ts | get_all_analytics | Error:', error);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-ANAL015',
        ERROR_DESCRIPTION: error.message || 'Failed to get all analytics',
      });
    }
  }

  async get_cache_access_logs(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: analytics.controller.ts | get_cache_access_logs | Getting security logs from cache');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-ANAL016',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      // Get user_id from query parameter
      const user_id = req.query.user_id as string;

      if (!user_id) {
        res.status(400).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'VALIDATION_ERROR',
          ERROR_CODE: 'VTAPP-ANAL017',
          ERROR_DESCRIPTION: 'user_id query parameter is required',
        });
        return;
      }

      // Only allow users to access their own logs, or admins to access any user's logs
      if (req.user.role !== 'admin' && req.user.user_id !== user_id) {
        res.status(403).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-ANAL019',
          ERROR_DESCRIPTION: 'You can only access your own security logs',
        });
        return;
      }

      // Get security logs from Redis (last 7 days)
      const logs = await cache_util.get_security_logs(user_id);

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: {
          logs,
          count: logs.length,
          user_id,
        },
      });
    } catch (error: any) {
      // console.error('FILE: analytics.controller.ts | get_cache_access_logs | Error:', error);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-ANAL018',
        ERROR_DESCRIPTION: error.message || 'Failed to get security logs',
      });
    }
  }
}

export default new analytics_controller();

