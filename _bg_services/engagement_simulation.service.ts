import { IPost, post_model } from '../models/post.model';
import { IEngagement, engagement_model } from '../models/engagement.model';
import cache_util from '../utils/cache.util';
import bullmq_manager from '../_core_app_connectivities/bullmq';
import socket_io_manager from '../_core_app_connectivities/socket.io';
import { Job } from 'bullmq';
import mongoose from 'mongoose';

const QUEUE_NAME = 'engagement-simulation';

class engagement_simulation_service {
  private is_initialized: boolean = false;

  constructor() {
    // console.log('FILE: engagement_simulation.service.ts | constructor | Service initialized');
  }

  /**
   * Initialize BullMQ worker and schedule recurring job
   * This replaces the old setInterval approach
   */
  async initialize(): Promise<void> {
    if (this.is_initialized) {
      // console.log('FILE: engagement_simulation.service.ts | initialize | Service already initialized');
      return;
    }

    // console.log('FILE: engagement_simulation.service.ts | initialize | Initializing engagement simulation with BullMQ');

    // Create worker to process jobs
    bullmq_manager.createWorker(
      QUEUE_NAME,
      async (job: Job) => {
        await this.simulate_engagement();
      },
      {
        concurrency: 1, // Process one job at a time
      }
    );

    // Schedule recurring job (every 30 seconds)
    // Using cron pattern: '*/30 * * * * *' means every 30 seconds
    // this will create again the jon on the que after each 30 second, 
    await bullmq_manager.enqueueJob(
      QUEUE_NAME,
      'simulate-engagement',
      {},
      {
        repeat: {
          pattern: '*/30 * * * * *', 
        },
        jobId: 'engagement-simulation-recurring', // Unique ID for recurring job
      }
    );

    // Also run immediately on start
    await bullmq_manager.enqueueJob(
      QUEUE_NAME,
      'simulate-engagement',
      {},
      {
        jobId: 'engagement-simulation-initial',
      }
    );

    this.is_initialized = true;
    // console.log('FILE: engagement_simulation.service.ts | initialize | Engagement simulation initialized with BullMQ');
  }

  /**
   * Stop the service (for graceful shutdown)
   */
  async stop(): Promise<void> {
    // console.log('FILE: engagement_simulation.service.ts | stop | Stopping engagement simulation service');
    // Remove the recurring job
    try {
      await bullmq_manager.removeJob(QUEUE_NAME, 'engagement-simulation-recurring');
    } catch (error) {
      // console.error('FILE: engagement_simulation.service.ts | stop | Error removing recurring job:', error);
    }
    this.is_initialized = false;
  }

  private async simulate_engagement(): Promise<void> {
    try {
      // console.log('FILE: engagement_simulation.service.ts | simulate_engagement | Running engagement simulation');

      // Get all published posts
      const all_posts = await post_model.find({ status: 'published' })
        .limit(1000)
        .lean() as unknown as IPost[];

      if (all_posts.length === 0) {
        // console.log('FILE: engagement_simulation.service.ts | simulate_engagement | No published posts found');
        return;
      }

      const now = new Date();
      const engagements_to_create: Partial<IEngagement>[] = [];

      // Generate engagement for each published post
      for (const post of all_posts) {
        if (!post.published_at) {
          continue;
        }

        // Calculate engagement multipliers based on time factors
        const engagement_multiplier = this.calculate_engagement_multiplier(now, post.published_at);

        // Generate random engagement metrics
        const base_likes = Math.floor(Math.random() * 51); // 0-50
        const base_comments = Math.floor(Math.random() * 21); // 0-20
        const base_shares = Math.floor(Math.random() * 16); // 0-15
        const base_clicks = Math.floor(Math.random() * 101); // 0-100
        const base_impressions = Math.floor(Math.random() * 901) + 100; // 100-1000

        // Apply multipliers
        const likes = Math.floor(base_likes * engagement_multiplier);
        const comments = Math.floor(base_comments * engagement_multiplier);
        const shares = Math.floor(base_shares * engagement_multiplier);
        const clicks = Math.floor(base_clicks * engagement_multiplier);
        const impressions = Math.floor(base_impressions * engagement_multiplier);

        // Only create engagement if there's some activity
        if (likes > 0 || comments > 0 || shares > 0 || clicks > 0) {
          // Use UTC methods to ensure consistency regardless of server timezone
          const utcHour = now.getUTCHours();
          // Convert day_of_week: Monday=0, Tuesday=1, ..., Sunday=6
          // JavaScript getUTCDay() returns: Sunday=0, Monday=1, ..., Saturday=6
          const utcDay = now.getUTCDay();
          const dayOfWeek = utcDay === 0 ? 6 : utcDay - 1; // Convert Sunday (0) to 6, others shift by -1
          
          engagements_to_create.push({
            post_id: post._id,
            user_id: post.user_id,
            timestamp: now,
            platform: post.platform,
            metrics: {
              likes,
              comments,
              shares,
              clicks,
              impressions,
            },
            hour_of_day: utcHour,
            day_of_week: dayOfWeek,
          });
        }
      }

      // Batch insert engagements
      if (engagements_to_create.length > 0) {
        await engagement_model.insertMany(engagements_to_create);
        // console.log(`FILE: engagement_simulation.service.ts | simulate_engagement | Created ${engagements_to_create.length} engagement records`);

        // Invalidate cache for affected users
        const affected_user_ids = [...new Set(engagements_to_create.map(e => e.user_id?.toString()))];
        
        // Emit real-time updates to affected users
        for (const user_id of affected_user_ids) {
          if (user_id) {
            await cache_util.invalidate_user_cache(user_id);
            
            // Calculate engagement data directly using same formulas as dashboard service
            // This avoids cache and ensures real-time data
            try {
              // Get user role from user model
              const { user_model } = await import('../models/user.model');
              const user = await user_model.findById(user_id).lean();
              const user_role = user?.role || 'user';
              
              // Prepare date range for last 30 days (same as dashboard service)
              const end_date = new Date();
              const start_date = new Date();
              start_date.setDate(start_date.getDate() - 30);
              start_date.setHours(0, 0, 0, 0);
              end_date.setHours(23, 59, 59, 999);
              
              // Build match query (same as dashboard service)
              const engagement_match: any = {
                timestamp: { $gte: start_date, $lte: end_date },
              };
              if (user_role !== 'admin') {
                engagement_match.user_id = new mongoose.Types.ObjectId(user_id);
              }
              
              // Calculate engagement chart data (daily aggregation) - same formula as analytics service
              const engagement_chart_aggregation = await engagement_model.aggregate([
                { $match: engagement_match },
                {
                  $group: {
                    _id: {
                      year: { $year: '$timestamp' },
                      month: { $month: '$timestamp' },
                      day: { $dayOfMonth: '$timestamp' },
                    },
                    total_engagement: {
                      $sum: {
                        $add: ['$metrics.likes', '$metrics.comments', '$metrics.shares'],
                      },
                    },
                  },
                },
                { $sort: { '_id': 1 } },
              ]);
              
              // Format engagement chart data (same format as analytics service)
              const engagement_chart = engagement_chart_aggregation.map((item: any) => {
                const date_str = `${item._id.year}-${String(item._id.month).padStart(2, '0')}-${String(item._id.day).padStart(2, '0')}`;
                return {
                  date: date_str,
                  value: item.total_engagement || 0,
                };
              });
              
              // Calculate last 30 days total engagement (same formula as dashboard service)
              const last_30d_engagement_result = await engagement_model.aggregate([
                { $match: engagement_match },
                {
                  $group: {
                    _id: null,
                    total_engagement: {
                      $sum: {
                        $add: ['$metrics.likes', '$metrics.comments', '$metrics.shares'],
                      },
                    },
                  },
                },
              ]);
              
              const last_30d_data = last_30d_engagement_result[0] || { total_engagement: 0 };
              const last_30_days_engagement = last_30d_data.total_engagement || 0;
              
              // Use chart total if available (same logic as dashboard service)
              const chart_total = engagement_chart.reduce((sum, item) => sum + item.value, 0);
              const final_last_30_days_engagement = chart_total > 0 ? chart_total : last_30_days_engagement;
              
              // Prepare socket data (same structure as dashboard)
              const socket_data = {
                engagement_chart: engagement_chart,
                total_engagement: {
                  last_30_days: final_last_30_days_engagement,
                },
                timestamp: new Date().toISOString(),
              };
              
              socket_io_manager.emitToUser(user_id, 'engagement_chart_update', socket_data);
            } catch (error: any) {
              // console.error(`FILE: engagement_simulation.service.ts | simulate_engagement | Error emitting real-time update to user ${user_id}:`, error);
              // Don't throw - continue with other users
            }
          }
        }
        
        // Also emit to admin users (they see all data)
        try {
          // Get all unique user IDs from posts to calculate admin view
          const all_user_ids = [...new Set(all_posts.map(p => p.user_id?.toString()).filter(Boolean))];
          
          // For admin, we need to aggregate all users' data
          // For simplicity, we'll emit a notification that data has been updated
          // Admin can refresh or we can emit aggregated data
          socket_io_manager.emitToAdmins('engagement_data_updated', {
            affected_users: all_user_ids.length,
            timestamp: new Date().toISOString(),
          });
        } catch (error: any) {
          // console.error('FILE: engagement_simulation.service.ts | simulate_engagement | Error emitting to admins:', error);
        }
      }
    } catch (error: any) {
      // console.error('FILE: engagement_simulation.service.ts | simulate_engagement | Error:', error);
    }
  }

  private calculate_engagement_multiplier(current_time: Date, post_published_at: Date): number {
    let multiplier = 1.0;

    // Time of day factor (more engagement during 9am-5pm UTC)
    const hour = current_time.getUTCHours();
    if (hour >= 9 && hour <= 17) {
      multiplier *= 1.5; // Peak hours
    } else if (hour >= 6 && hour <= 8) {
      multiplier *= 1.2; // Morning
    } else if (hour >= 18 && hour <= 22) {
      multiplier *= 1.1; // Evening
    } else {
      multiplier *= 0.7; // Off hours
    }

    // Day of week factor (less engagement on weekends)
    // Convert to our format: Monday=0, Tuesday=1, ..., Sunday=6
    const utcDay = current_time.getUTCDay();
    const day_of_week = utcDay === 0 ? 6 : utcDay - 1; // Convert Sunday (0) to 6, others shift by -1
    if (day_of_week === 5 || day_of_week === 6) { // Saturday (5) or Sunday (6)
      multiplier *= 0.6; // Weekend
    } else {
      multiplier *= 1.2; // Weekday
    }

    // Post age factor (newer posts get more engagement)
    const hours_since_published = (current_time.getTime() - post_published_at.getTime()) / (1000 * 60 * 60);

    if (hours_since_published < 24) {

      multiplier *= 2.0; // First 24 hours
    } else if (hours_since_published < 72) {

      multiplier *= 1.5; // First 3 days
    } else if (hours_since_published < 168) {

      multiplier *= 1.0; // First week

    } else {
      
      multiplier *= 0.5; // Older posts
    }

    return multiplier;
  }
}

export default new engagement_simulation_service();

