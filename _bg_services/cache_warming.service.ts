import bullmq_manager from '../_core_app_connectivities/bullmq';
import dashboard_service from '../services/dashboard.service';
import analytics_service from '../services/analytics.service';
import { user_model } from '../models/user.model';

const QUEUE_NAME = 'cache-warming';

/**
 * Cache Warming Background Service
 * Pre-populates cache during off-peak hours (2 AM - 6 AM)
 * to improve response times during peak usage
 */
class cache_warming_service {
  private is_initialized: boolean = false;

  constructor() {
    // console.log('FILE: cache_warming.service.ts | constructor | Cache warming service initialized');
  }

  /**
   * Initialize the cache warming service with BullMQ
   */
  async initialize(): Promise<void> {
    if (this.is_initialized) {
      // console.log('FILE: cache_warming.service.ts | initialize | Service already initialized');
      return;
    }

    // console.log('FILE: cache_warming.service.ts | initialize | Initializing cache warming service');

    // Create worker to process cache warming jobs
    bullmq_manager.createWorker(
      QUEUE_NAME,
      async (job) => {
        // console.log(`FILE: cache_warming.service.ts | worker | Processing cache warming job: ${job.id}`);
        await this.warm_cache();
      },
      {
        concurrency: 1, // Process one job at a time
      }
    );

    // Schedule recurring job during off-peak hours (2 AM - 6 AM daily)
    // Cron pattern: '0 2-6 * * *' means every hour from 2 AM to 6 AM
    await bullmq_manager.enqueueJob(
      QUEUE_NAME,
      'warm-cache',
      {},
      {
        repeat: {
          pattern: '0 2-6 * * *', // Every hour from 2 AM to 6 AM
        },
        jobId: 'cache-warming-recurring', // Unique ID for recurring job
      }
    );

    // Also run immediately on start (optional, for testing)
    // Uncomment if you want to warm cache on application start
    // await bullmq_manager.enqueueJob(
    //   QUEUE_NAME,
    //   'warm-cache',
    //   {},
    //   {
    //     jobId: 'cache-warming-initial',
    //   }
    // );

    this.is_initialized = true;
    // console.log('FILE: cache_warming.service.ts | initialize | Cache warming service initialized successfully');
  }

  /**
   * Warm cache for all active users
   * Pre-populates:
   * - Dashboard overview data
   * - Optimal posting times
   * - Recent engagement trends
   */
  private async warm_cache(): Promise<void> {
    try {
      // console.log('FILE: cache_warming.service.ts | warm_cache | Starting cache warming process');

      // Get all active users (users who have created posts in the last 30 days)
      // Note: This date is not used in the query below, but kept for potential future use
      // const {start_date: thirty_days_ago} = date_util.getDateRangePKTime(30);

      // Find users who have posts created in the last 30 days
      const active_users = await user_model
        .find({})
        .select('_id role')
        .lean();

      // console.log(`FILE: cache_warming.service.ts | warm_cache | Found ${active_users.length} users to warm cache for`);

      // Warm cache for each user
      const warm_promises = active_users.map(async (user) => {
        try {
          const user_id = user._id.toString();
          const user_role = user.role;

          // Warm dashboard overview cache (5 minutes TTL)
          await dashboard_service.get_dashboard_overview(user_id, user_role);

          // Warm optimal posting times cache (1 hour TTL)
          await analytics_service.get_optimal_posting_times(user_id, user_role);

          // Warm recent engagement trends (15 minutes TTL)
          // Get trends for last 7 days with daily granularity
          await analytics_service.get_engagement_trends(
            user_id,
            '7d',
            'daily',
            'engagement',
            user_role
          );

          // console.log(`FILE: cache_warming.service.ts | warm_cache | Cache warmed for user: ${user_id}`);
        } catch (error: any) {
          // console.error(
          //   `FILE: cache_warming.service.ts | warm_cache | Error warming cache for user ${user._id}:`,
          //   error
          // );
          // Continue with other users even if one fails
        }
      });

      await Promise.all(warm_promises);

      // console.log('FILE: cache_warming.service.ts | warm_cache | Cache warming process completed');
    } catch (error: any) {
      // console.error('FILE: cache_warming.service.ts | warm_cache | Error during cache warming:', error);
      throw error;
    }
  }

  /**
   * Manually trigger cache warming (useful for testing or manual operations)
   */
  async trigger_warm_cache(): Promise<void> {
    // console.log('FILE: cache_warming.service.ts | trigger_warm_cache | Manually triggering cache warming');
    await bullmq_manager.enqueueJob(
      QUEUE_NAME,
      'warm-cache',
      {},
      {
        jobId: `cache-warming-manual-${Date.now()}`,
      }
    );
  }
}

export default new cache_warming_service();

