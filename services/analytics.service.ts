import { IEngagement, engagement_model } from '../models/engagement.model';
import { IPost, post_model } from '../models/post.model';
import cache_util from '../utils/cache.util';
import mongoose from 'mongoose';

interface IOptimalPostingTime {
  day_of_week: number;
  hour: number;
  average_engagement: number;
  confidence_score: number;
  sample_size: number;
}

interface IEngagementTrendData {
  date: string;
  value: number;
  cumulative?: number;
  moving_avg?: number;
}

interface IEngagementTrendsResponse {
  data: IEngagementTrendData[];
  summary: {
    total: number;
    average: number;
    growth: number;
    peak: {
      date: string;
      value: number;
    };
  };
}

interface IPlatformPerformance {
  platform: string;
  total_engagement: number;
  total_impressions: number;
  total_clicks: number;
  avg_engagement_rate: number;
}

interface ITopPost {
  post_id: string;
  total_engagement: number;
  total_impressions: number;
  total_clicks: number;
  total_shares: number;
  engagement_rate: number;
}

class analytics_service {
  constructor() {
    // console.log('FILE: analytics.service.ts | constructor | Service initialized');
  }

  async get_post_analytics(post_id: string, user_id: string, user_role: string): Promise<any> {
    try {
      // console.log(`FILE: analytics.service.ts | get_post_analytics | Getting analytics for post: ${post_id}`);

      // Verify post ownership
      const post = await post_model.findById(post_id).lean() as IPost | null;
      if (!post) {
        throw new Error('Post not found');
      }

      if (user_role !== 'admin' && post.user_id.toString() !== user_id) {
        throw new Error('Unauthorized to access this post analytics');
      }

      // Get aggregation
      const aggregation = await this.get_engagement_aggregation_for_post(post_id);

      if (!aggregation) {
        return {
          total_engagement: 0,
          engagement_rate: 0,
          click_through_rate: 0,
          average_engagement_per_hour: 0,
          performance_score: 0,
          total_likes: 0,
          total_comments: 0,
          total_shares: 0,
          total_clicks: 0,
          total_impressions: 0,
        };
      }

      return aggregation;
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | get_post_analytics | Error:', error);
      throw error;
    }
  }

  async get_optimal_posting_times(user_id: string, user_role?: string): Promise<IOptimalPostingTime[]> {
    try {
      // console.log(`FILE: analytics.service.ts | get_optimal_posting_times | Getting optimal posting times for user: ${user_id}, role: ${user_role}`);

      const cache_key = `optimal_times:user:${user_id}:role:${user_role || 'user'}`;
      const ttl_seconds = 3600; // 1 hour

      return await cache_util.get_or_compute(
        cache_key,
        user_id,
        async () => {
          return await this.calculate_optimal_posting_times(user_id, user_role);
        },
        ttl_seconds
      ) as IOptimalPostingTime[];
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | get_optimal_posting_times | Error:', error);
      throw error;
    }
  }

  /**
   * Calculate optimal posting times based on engagement data analysis
   * 
   * Algorithm Complexity: O(n + k*m) where:
   *   - n = number of engagement records
   *   - k = number of unique time slots (max 168 = 7 days * 24 hours)
   *   - m = average data points per slot
   * 
   * Statistical Methods:
   *   - Uses sample variance (Bessel's correction) for small samples
   *   - 3-sigma rule for outlier detection
   *   - Weighted average with exponential decay (recent data 2x weight)
   * 
   * Edge Cases Handled:
   *   - No data: Returns empty array
   *   - Insufficient samples: Minimum 2 data points required per slot
   *   - Zero variance: Handles cases where all values are identical
   *   - Division by zero: Validates impressions > 0
   *   - Empty slots after filtering: Skips slots with < 2 data points
   * 
   * @param user_id - User ID to calculate optimal times for
   * @param user_role - User role (admin sees all users' data)
   * @returns Array of top 5 optimal posting times with confidence scores
   */
  private async calculate_optimal_posting_times(user_id: string, user_role?: string): Promise<IOptimalPostingTime[]> {
    try {
      const start_time = Date.now();
      // console.log(`FILE: analytics.service.ts | calculate_optimal_posting_times | Calculating optimal posting times for role: ${user_role}`);

      // EDGE CASE: Get last 30 days of engagement data
      const days_back = 30;
      const start_date = new Date();
      start_date.setDate(start_date.getDate() - days_back);
      start_date.setHours(0, 0, 0, 0);

      const RECENT_DAYS_WEIGHT = 7; // Days considered "recent" for 2x weighting
      const MIN_SAMPLE_SIZE = 2; // Minimum data points required for statistical validity
      const OUTLIER_SIGMA = 3; // 3-sigma rule for outlier detection

      // Build match stage - OPTIMIZATION: Uses index {user_id: 1, timestamp: 1} or {user_id: 1, day_of_week: 1, hour_of_day: 1}
      const match_stage: any = {
        timestamp: { $gte: start_date },
        'metrics.impressions': { $gt: 0 }, // Filter zero impressions early
      };
      
      if (user_role !== 'admin') {
        match_stage.user_id = new mongoose.Types.ObjectId(user_id);
      }

      // OPTIMIZATION: Use MongoDB aggregation pipeline instead of loading all documents
      // This performs all calculations in the database, much faster than JavaScript processing
      const pipeline: any[] = [
        // Stage 1: $match - Filter by date range, user, and valid impressions (uses indexes)
        {
          $match: match_stage,
        },
        // Stage 2: $addFields - Calculate engagement rate for each record
        {
          $addFields: {
            total_engagement: {
              $add: [
                { $ifNull: ['$metrics.likes', 0] },
                { $ifNull: ['$metrics.comments', 0] },
                { $ifNull: ['$metrics.shares', 0] },
              ],
            },
          },
        },
        {
          $addFields: {
            engagement_rate: {
              $multiply: [
                {
                  $divide: [
                    '$total_engagement',
                    { $ifNull: ['$metrics.impressions', 1] },
                  ],
                },
                100,
              ],
            },
            // Calculate days ago for weighting (MongoDB date subtraction returns milliseconds)
            // Using $$NOW for current date (available in MongoDB 4.2+)
            days_ago: {
              $divide: [
                {
                  $subtract: [
                    '$$NOW', // Current date system variable
                    '$timestamp',
                  ],
                },
                1000 * 60 * 60 * 24, // Convert milliseconds to days
              ],
            },
          },
        },
        // Stage 3: $group - Group by time slot and collect engagement rates with timestamps
        {
          $group: {
            _id: {
              day_of_week: '$day_of_week',
              hour: '$hour_of_day',
            },
            engagement_rates: { $push: '$engagement_rate' },
            timestamps: { $push: '$timestamp' },
            days_ago_array: { $push: '$days_ago' },
            count: { $sum: 1 },
          },
        },
        // Stage 4: $match - Filter slots with insufficient samples
        {
          $match: {
            count: { $gte: MIN_SAMPLE_SIZE },
          },
        },
        // Stage 5: $addFields - Calculate mean, variance, and standard deviation
        {
          $addFields: {
            mean: {
              $divide: [
                { $reduce: {
                  input: '$engagement_rates',
                  initialValue: 0,
                  in: { $add: ['$$value', '$$this'] },
                }},
                '$count',
              ],
            },
          },
        },
        {
          $addFields: {
            variance: {
              $divide: [
                {
                  $reduce: {
                    input: '$engagement_rates',
                    initialValue: 0,
                    in: {
                      $add: [
                        '$$value',
                        {
                          $pow: [
                            { $subtract: ['$$this', '$mean'] },
                            2,
                          ],
                        },
                      ],
                    },
                  },
                },
                { $subtract: ['$count', 1] }, // Bessel's correction
              ],
            },
          },
        },
        {
          $addFields: {
            std_dev: {
              $cond: [
                { $gt: ['$variance', 0] },
                { $sqrt: '$variance' },
                0,
              ],
            },
          },
        },
        {
          $addFields: {
            outlier_threshold: {
              $add: [
                '$mean',
                { $multiply: [OUTLIER_SIGMA, '$std_dev'] },
              ],
            },
          },
        },
        // Stage 6: $addFields - Filter outliers and calculate weighted averages
        {
          $addFields: {
            filtered_data: {
              $map: {
                input: { $range: [0, '$count'] },
                as: 'idx',
                in: {
                  engagement_rate: { $arrayElemAt: ['$engagement_rates', '$$idx'] },
                  days_ago: { $arrayElemAt: ['$days_ago_array', '$$idx'] },
                },
              },
            },
          },
        },
        {
          $addFields: {
            filtered_data: {
              $filter: {
                input: '$filtered_data',
                as: 'item',
                cond: {
                  $lte: ['$$item.engagement_rate', '$outlier_threshold'],
                },
              },
            },
          },
        },
        {
          $addFields: {
            filtered_count: { $size: '$filtered_data' },
          },
        },
        // Stage 7: $match - Filter slots with insufficient data after outlier removal
        {
          $match: {
            filtered_count: { $gte: MIN_SAMPLE_SIZE },
          },
        },
        // Stage 8: $addFields - Calculate weighted average (recent data gets 2x weight)
        {
          $addFields: {
            weighted_sum: {
              $reduce: {
                input: '$filtered_data',
                initialValue: 0,
                in: {
                  $add: [
                    '$$value',
                    {
                      $multiply: [
                        '$$this.engagement_rate',
                        {
                          $cond: [
                            { $lte: ['$$this.days_ago', RECENT_DAYS_WEIGHT] },
                            2, // Recent data weight
                            1, // Older data weight
                          ],
                        },
                      ],
                    },
                  ],
                },
              },
            },
            total_weight: {
              $reduce: {
                input: '$filtered_data',
                initialValue: 0,
                in: {
                  $add: [
                    '$$value',
                    {
                      $cond: [
                        { $lte: ['$$this.days_ago', RECENT_DAYS_WEIGHT] },
                        2,
                        1,
                      ],
                    },
                  ],
                },
              },
            },
          },
        },
        {
          $addFields: {
            average_engagement: {
              $cond: [
                { $gt: ['$total_weight', 0] },
                { $divide: ['$weighted_sum', '$total_weight'] },
                0,
              ],
            },
          },
        },
        // Stage 9: $project - Prepare final structure
        {
          $project: {
            day_of_week: '$_id.day_of_week',
            hour: '$_id.hour',
            average_engagement: 1,
            sample_size: '$filtered_count',
            // Confidence score will be calculated after getting global max
          },
        },
      ];

      // Execute aggregation
      const time_slot_results = await engagement_model.aggregate(pipeline, {
        allowDiskUse: true,
      });

      // EDGE CASE: No valid time slots found
      if (!time_slot_results || time_slot_results.length === 0) {
        // console.log('FILE: analytics.service.ts | calculate_optimal_posting_times | No valid time slots found');
        return [];
      }

      // Calculate global max engagement rate for confidence score normalization
      const global_max_engagement_rate = Math.max(
        ...time_slot_results.map((slot: any) => slot.average_engagement || 0)
      );

      // Calculate confidence scores and format results
      const formatted_results: IOptimalPostingTime[] = time_slot_results
        .map((slot: any) => {
          const normalized_engagement = global_max_engagement_rate > 0
            ? slot.average_engagement / global_max_engagement_rate
            : 0;
          const sample_confidence = Math.min(1, slot.sample_size / 10);
          const confidence_score = sample_confidence * normalized_engagement;

          return {
            day_of_week: slot.day_of_week,
            hour: slot.hour,
            average_engagement: Math.round(slot.average_engagement * 100) / 100,
            confidence_score: Math.round(confidence_score * 100) / 100,
            sample_size: slot.sample_size,
          };
        })
        .filter((slot: IOptimalPostingTime) => slot.average_engagement > 0);

      // Sort by average engagement (descending), then by confidence score (descending)
      formatted_results.sort((a, b) => {
        if (b.average_engagement !== a.average_engagement) {
          return b.average_engagement - a.average_engagement;
        }
        return b.confidence_score - a.confidence_score;
      });

      const execution_time = Date.now() - start_time;
      // console.log(`FILE: analytics.service.ts | calculate_optimal_posting_times | Completed in ${execution_time}ms, found ${formatted_results.length} time slots`);

      // Return top 5
      return formatted_results.slice(0, 5);
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | calculate_optimal_posting_times | Error:', error);
      throw error;
    }
  }

  async get_engagement_trends(
    user_id: string,
    period: string = '30d',
    granularity: 'hourly' | 'daily' | 'weekly' = 'daily',
    metric: string = 'engagement',
    user_role?: string
  ): Promise<IEngagementTrendsResponse> {
    try {
      // console.log(`FILE: analytics.service.ts | get_engagement_trends | Getting engagement trends for user: ${user_id}, role: ${user_role}`);

      // Parse period (e.g., '7d', '30d', '90d')
      const days = parseInt(period.replace('d', ''), 10);
      const end_date = new Date();
      const start_date = new Date();
      start_date.setDate(start_date.getDate() - days);

      const cache_key = `trends:user:${user_id}:${period}:${granularity}:${metric}:role:${user_role || 'user'}`;
      const ttl_seconds = 900; // 15 minutes

      return await cache_util.get_or_compute(
        cache_key,
        user_id,
        async () => {
          return await this.calculate_engagement_trends(user_id, start_date, end_date, granularity, metric, user_role);
        },
        ttl_seconds
      );
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | get_engagement_trends | Error:', error);
      throw error;
    }
  }

  private async calculate_engagement_trends(
    user_id: string,
    _start_date: Date,
    _end_date: Date,
    granularity: 'hourly' | 'daily' | 'weekly',
    metric: string,
    user_role?: string
  ): Promise<IEngagementTrendsResponse> {
    try {
      const trends_data = await this.get_engagement_trends_data(
        user_id,
        _start_date,
        _end_date,
        granularity,
        user_role
      );

      // Format data - moving averages are already calculated in MongoDB aggregation pipeline
      const formatted_data: IEngagementTrendData[] = trends_data.map((item: any) => {
        let date_str = '';
        if (granularity === 'hourly') {
          date_str = `${item._id.year}-${String(item._id.month).padStart(2, '0')}-${String(item._id.day).padStart(2, '0')} ${String(item._id.hour).padStart(2, '0')}:00:00`;
        } else if (granularity === 'daily') {
          date_str = `${item._id.year}-${String(item._id.month).padStart(2, '0')}-${String(item._id.day).padStart(2, '0')}`;
        } else if (granularity === 'weekly') {
          date_str = `${item._id.year}-W${String(item._id.week).padStart(2, '0')}`;
        }

        const value = metric === 'engagement' 
          ? item.total_engagement 
          : metric === 'impressions' 
            ? item.total_impressions 
            : item.total_clicks;

        return {
          date: date_str,
          value,
          // Moving average is already calculated in MongoDB aggregation pipeline using $setWindowFields
          // Round to 2 decimal places for consistency
          moving_avg: item.moving_avg ? Math.round(item.moving_avg * 100) / 100 : undefined,
        };
      });

      // Calculate cumulative engagement over time
      let cumulative_sum = 0;
      formatted_data.forEach((item) => {
        cumulative_sum += item.value;
        item.cumulative = cumulative_sum;
      });

      // Calculate summary
      const total = formatted_data.reduce((sum, item) => sum + item.value, 0);
      const average = formatted_data.length > 0 ? total / formatted_data.length : 0;

      // Calculate growth: Compare current period vs previous period (% change)
      // For daily: compare last 7 days vs previous 7 days
      // For weekly: compare last week vs previous week
      // For hourly: compare last 24 hours vs previous 24 hours
      let growth = 0;
      if (granularity === 'daily' && formatted_data.length >= 14) {
        // Compare last 7 days vs previous 7 days
        const current_period = formatted_data.slice(-7);
        const previous_period = formatted_data.slice(-14, -7);
        const current_avg = current_period.reduce((sum, item) => sum + item.value, 0) / current_period.length;
        const previous_avg = previous_period.reduce((sum, item) => sum + item.value, 0) / previous_period.length;
        growth = previous_avg > 0 ? ((current_avg - previous_avg) / previous_avg) * 100 : 0;
      } else if (granularity === 'weekly' && formatted_data.length >= 2) {
        // Compare last week vs previous week
        const current_period = formatted_data.slice(-1);
        const previous_period = formatted_data.slice(-2, -1);
        const current_avg = current_period[0]?.value || 0;
        const previous_avg = previous_period[0]?.value || 0;
        growth = previous_avg > 0 ? ((current_avg - previous_avg) / previous_avg) * 100 : 0;
      } else if (granularity === 'hourly' && formatted_data.length >= 48) {
        // Compare last 24 hours vs previous 24 hours
        const current_period = formatted_data.slice(-24);
        const previous_period = formatted_data.slice(-48, -24);
        const current_avg = current_period.reduce((sum, item) => sum + item.value, 0) / current_period.length;
        const previous_avg = previous_period.reduce((sum, item) => sum + item.value, 0) / previous_period.length;
        growth = previous_avg > 0 ? ((current_avg - previous_avg) / previous_avg) * 100 : 0;
      } else if (formatted_data.length >= 2) {
        // Fallback: compare last period vs previous period (half split)
        const midpoint = Math.floor(formatted_data.length / 2);
        const current_period = formatted_data.slice(midpoint);
        const previous_period = formatted_data.slice(0, midpoint);
        const current_avg = current_period.reduce((sum, item) => sum + item.value, 0) / current_period.length;
        const previous_avg = previous_period.reduce((sum, item) => sum + item.value, 0) / previous_period.length;
        growth = previous_avg > 0 ? ((current_avg - previous_avg) / previous_avg) * 100 : 0;
      }

      // Find peak
      const peak_item = formatted_data.reduce((max, item) => 
        item.value > max.value ? item : max,
        formatted_data[0] || { date: '', value: 0 }
      );

      return {
        data: formatted_data,
        summary: {
          total,
          average: Math.round(average * 100) / 100,
          growth: Math.round(growth * 100) / 100,
          peak: {
            date: peak_item.date,
            value: peak_item.value,
          },
        },
      };
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | calculate_engagement_trends | Error:', error);
      throw error;
    }
  }

  async get_platform_performance(user_id: string, user_role?: string): Promise<IPlatformPerformance[]> {
    try {
      // console.log(`FILE: analytics.service.ts | get_platform_performance | Getting platform performance for user: ${user_id}, role: ${user_role}`);

      const cache_key = `platform_performance:user:${user_id}:role:${user_role || 'user'}`;
      const ttl_seconds = 900; // 15 minutes

      return await cache_util.get_or_compute(
        cache_key,
        user_id,
        async () => {
          return await this.get_platform_performance_data(user_id, user_role);
        },
        ttl_seconds
      );
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | get_platform_performance | Error:', error);
      throw error;
    }
  }

  async get_top_posts(user_id: string, limit: number = 10, user_role?: string): Promise<ITopPost[]> {
    try {
      // console.log(`FILE: analytics.service.ts | get_top_posts | Getting top posts for user: ${user_id}, role: ${user_role}`);

      const cache_key = `top_posts:user:${user_id}:limit:${limit}:role:${user_role || 'user'}`;
      const ttl_seconds = 900; // 15 minutes

      return await cache_util.get_or_compute(
        cache_key,
        user_id,
        async () => {
          const top_posts_data = await this.get_top_posts_by_engagement_data(user_id, limit, user_role);
          
          // Format response
          return top_posts_data.map((item: any) => ({
            post_id: item._id.toString(),
            total_engagement: item.total_engagement,
            total_impressions: item.total_impressions,
            total_clicks: item.total_clicks,
            total_shares: item.total_shares,
            engagement_rate: Math.round(item.engagement_rate * 100) / 100,
          }));
        },
        ttl_seconds
      );
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | get_top_posts | Error:', error);
      throw error;
    }
  }

  async get_performance_comparison(
    user_id: string,
    _start_date?: Date,
    _end_date?: Date,
    user_role?: string
  ): Promise<{
    platforms: IPlatformPerformance[];
    top_posts: ITopPost[];
    underperforming_posts: ITopPost[];
  }> {
    try {
      // console.log(`FILE: analytics.service.ts | get_performance_comparison | Getting performance comparison for role: ${user_role}`);

      const cache_key = `performance_comparison:user:${user_id}:role:${user_role || 'user'}`;
      const ttl_seconds = 900; // 15 minutes

      return await cache_util.get_or_compute(
        cache_key,
        user_id,
        async () => {
          // Get platform performance
          const platforms = await this.get_platform_performance(user_id, user_role);

          // Get top posts (sorted by engagement rate)
          const top_posts = await this.get_top_posts(user_id, 10, user_role);

          // Get all posts with engagement data to calculate average engagement rate
          // We need to get a larger sample to calculate the true average
          const all_posts_data = await this.get_top_posts_by_engagement_data(user_id, 1000, user_role);
          
          // Calculate average engagement rate from ALL posts (not just top posts)
          const avg_engagement_rate = all_posts_data.length > 0
            ? all_posts_data.reduce((sum, post) => {
                const engagement_rate = post.engagement_rate || 0;
                return sum + engagement_rate;
              }, 0) / all_posts_data.length
            : 0;

          // Find underperforming posts (below 50% of average engagement rate)
          const threshold = avg_engagement_rate * 0.5;
          const underperforming_posts_data = all_posts_data.filter(post => {
            const engagement_rate = post.engagement_rate || 0;
            return engagement_rate < threshold;
          });

          // Format underperforming posts
          const underperforming_posts: ITopPost[] = underperforming_posts_data.map((item: any) => ({
            post_id: item._id.toString(),
            total_engagement: item.total_engagement,
            total_impressions: item.total_impressions,
            total_clicks: item.total_clicks,
            total_shares: item.total_shares,
            engagement_rate: Math.round(item.engagement_rate * 100) / 100,
          }));

          // Sort underperforming posts by engagement rate (lowest first)
          underperforming_posts.sort((a, b) => a.engagement_rate - b.engagement_rate);

          return {
            platforms,
            top_posts: top_posts.slice(0, 10),
            underperforming_posts: underperforming_posts.slice(0, 20), // Return top 20 underperforming posts
          };
        },
        ttl_seconds
      );
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | get_performance_comparison | Error:', error);
      throw error;
    }
  }

  private async get_engagement_aggregation_for_post(post_id: string): Promise<any> {
    try {
      const result = await engagement_model.aggregate([
        {
          $match: {
            post_id: new mongoose.Types.ObjectId(post_id),
          },
        },
        {
          $group: {
            _id: null,
            total_likes: { $sum: '$metrics.likes' },
            total_comments: { $sum: '$metrics.comments' },
            total_shares: { $sum: '$metrics.shares' },
            total_clicks: { $sum: '$metrics.clicks' },
            total_impressions: { $sum: '$metrics.impressions' },
            first_timestamp: { $min: '$timestamp' },
            last_timestamp: { $max: '$timestamp' },
          },
        },
      ]);

      if (!result || result.length === 0) {
        return null;
      }

      const agg = result[0];
      const total_engagement = agg.total_likes + agg.total_comments + agg.total_shares;
      
      // Calculate hours since first engagement
      const hours_diff = agg.first_timestamp && agg.last_timestamp
        ? Math.max(1, (agg.last_timestamp.getTime() - agg.first_timestamp.getTime()) / (1000 * 60 * 60))
        : 1;

      const engagement_rate = agg.total_impressions > 0
        ? (total_engagement / agg.total_impressions) * 100
        : 0;

      const click_through_rate = agg.total_impressions > 0
        ? (agg.total_clicks / agg.total_impressions) * 100
        : 0;

      const average_engagement_per_hour = total_engagement / hours_diff;

      // Performance score: (engagementRate * 0.4) + (clickThroughRate * 0.3) + (shares * 0.3)
      const performance_score = (engagement_rate * 0.4) + (click_through_rate * 0.3) + (agg.total_shares * 0.3);

      return {
        total_engagement,
        total_likes: agg.total_likes,
        total_comments: agg.total_comments,
        total_shares: agg.total_shares,
        total_clicks: agg.total_clicks,
        total_impressions: agg.total_impressions,
        engagement_rate,
        click_through_rate,
        average_engagement_per_hour,
        performance_score,
      };
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | get_engagement_aggregation_for_post | Error:', error);
      throw error;
    }
  }

  /**
   * Get engagement trends data using optimized MongoDB aggregation pipeline
   * 
   * Pipeline Structure:
   * 1. $match: Filter by date range and user (uses index: {user_id: 1, timestamp: 1})
   * 2. $group: Group by time granularity and calculate metrics
   * 3. $sort: Sort by date for window functions
   * 4. $setWindowFields: Calculate moving averages (MongoDB 5.0+)
   * 5. $project: Limit fields for better performance
   * 
   * Performance: <500ms for 30 days of data with proper indexes
   * 
   * @param user_id - User ID to filter data
   * @param start_date - Start date for date range
   * @param end_date - End date for date range
   * @param granularity - Time granularity (hourly, daily, weekly)
   * @param user_role - User role (admin sees all users' data)
   * @returns Aggregated engagement trends data with moving averages
   */
  private async get_engagement_trends_data(
    user_id: string,
    start_date: Date,
    end_date: Date,
    granularity: 'hourly' | 'daily' | 'weekly',
    user_role?: string
  ): Promise<any[]> {
    try {
      const start_time = Date.now();
      
      // Define date grouping format based on granularity
      let date_group_format: any = {};
      let window_size = 7; // Default window size for moving average
      
      if (granularity === 'hourly') {
        date_group_format = {
          year: { $year: '$timestamp' },
          month: { $month: '$timestamp' },
          day: { $dayOfMonth: '$timestamp' },
          hour: { $hour: '$timestamp' },
        };
        window_size = 7; // 7-hour moving average
      } else if (granularity === 'daily') {
        date_group_format = {
          year: { $year: '$timestamp' },
          month: { $month: '$timestamp' },
          day: { $dayOfMonth: '$timestamp' },
        };
        window_size = 7; // 7-day moving average
      } else if (granularity === 'weekly') {
        date_group_format = {
          year: { $year: '$timestamp' },
          week: { $week: '$timestamp' },
        };
        window_size = 4; // 4-week moving average (approximately 30 days)
      }

      // Build match stage - OPTIMIZATION: Uses index {user_id: 1, timestamp: 1}
      const match_stage: any = {
        timestamp: {
          $gte: start_date,
          $lte: end_date,
        },
      };
      
      // INDEX UTILIZATION: Filter by user_id first to use compound index efficiently
      if (user_role !== 'admin') {
        match_stage.user_id = new mongoose.Types.ObjectId(user_id);
      }

      // console.log(`FILE: analytics.service.ts | get_engagement_trends_data | Query: ${JSON.stringify(match_stage)}, Granularity: ${granularity}`);
      
      // Build aggregation pipeline
      const pipeline: any[] = [
        // Stage 1: $match - Filter by date range and user (uses index)
        {
          $match: match_stage,
        },
        // Stage 2: $group - Group by time granularity and calculate metrics
        {
          $group: {
            _id: date_group_format,
            total_engagement: {
              $sum: {
                $add: ['$metrics.likes', '$metrics.comments', '$metrics.shares'],
              },
            },
            total_likes: { $sum: '$metrics.likes' },
            total_comments: { $sum: '$metrics.comments' },
            total_shares: { $sum: '$metrics.shares' },
            total_clicks: { $sum: '$metrics.clicks' },
            total_impressions: { $sum: '$metrics.impressions' },
          },
        },
        // Stage 3: $sort - Sort by date for window functions
        {
          $sort: { '_id': 1 },
        },
      ];

      // Stage 4: $setWindowFields - Calculate moving averages (MongoDB 5.0+)
      // This is more efficient than calculating in JavaScript
      // Window bounds: [lower_bound, upper_bound]
      // Negative numbers = before current, 0 = current, positive = after current
      // For 7-day moving average: [-6, 0] means "from 6 documents before to current"
      pipeline.push({
        $setWindowFields: {
          partitionBy: null, // No partitioning needed
          sortBy: { '_id': 1 },
          output: {
            moving_avg: {
              $avg: '$total_engagement',
              window: {
                documents: [-(window_size - 1), 0], // Current and previous (window_size - 1) documents
              },
            },
          },
        },
      });

      // Stage 5: $project - Limit fields for better performance
      pipeline.push({
        $project: {
          _id: 1,
          total_engagement: 1,
          total_likes: 1,
          total_comments: 1,
          total_shares: 1,
          total_clicks: 1,
          total_impressions: 1,
          moving_avg: 1,
        },
      });

      // Execute aggregation with allowDiskUse for large datasets
      // OPTIMIZATION: allowDiskUse allows MongoDB to use disk for large result sets
      const result = await engagement_model.aggregate(pipeline, {
        allowDiskUse: true,
      });

      const execution_time = Date.now() - start_time;
      // console.log(`FILE: analytics.service.ts | get_engagement_trends_data | Found ${result.length} trend data points in ${execution_time}ms`);
      
      // Performance warning if query takes too long
      if (execution_time > 500) {
        // console.warn(`FILE: analytics.service.ts | get_engagement_trends_data | Query took ${execution_time}ms (>500ms threshold). Consider optimizing indexes.`);
      }

      return result;
    } catch (error: any) {
      // Handle MongoDB version compatibility - if $setWindowFields is not supported, fall back to JavaScript calculation
      if (error.message && error.message.includes('$setWindowFields')) {
        // console.warn('FILE: analytics.service.ts | get_engagement_trends_data | $setWindowFields not supported, falling back to JavaScript calculation');
        return await this.get_engagement_trends_data_fallback(user_id, start_date, end_date, granularity, user_role);
      }
      // console.error('FILE: analytics.service.ts | get_engagement_trends_data | Error:', error);
      throw error;
    }
  }

  /**
   * Fallback method for MongoDB versions < 5.0 that don't support $setWindowFields
   * Calculates moving averages in JavaScript after aggregation
   */
  private async get_engagement_trends_data_fallback(
    user_id: string,
    start_date: Date,
    end_date: Date,
    granularity: 'hourly' | 'daily' | 'weekly',
    user_role?: string
  ): Promise<any[]> {
    try {
      let date_group_format: any = {};
      
      if (granularity === 'hourly') {
        date_group_format = {
          year: { $year: '$timestamp' },
          month: { $month: '$timestamp' },
          day: { $dayOfMonth: '$timestamp' },
          hour: { $hour: '$timestamp' },
        };
      } else if (granularity === 'daily') {
        date_group_format = {
          year: { $year: '$timestamp' },
          month: { $month: '$timestamp' },
          day: { $dayOfMonth: '$timestamp' },
        };
      } else if (granularity === 'weekly') {
        date_group_format = {
          year: { $year: '$timestamp' },
          week: { $week: '$timestamp' },
        };
      }

      const match_stage: any = {
        timestamp: {
          $gte: start_date,
          $lte: end_date,
        },
      };
      
      if (user_role !== 'admin') {
        match_stage.user_id = new mongoose.Types.ObjectId(user_id);
      }

      const result = await engagement_model.aggregate([
        { $match: match_stage },
        {
          $group: {
            _id: date_group_format,
            total_engagement: {
              $sum: {
                $add: ['$metrics.likes', '$metrics.comments', '$metrics.shares'],
              },
            },
            total_likes: { $sum: '$metrics.likes' },
            total_comments: { $sum: '$metrics.comments' },
            total_shares: { $sum: '$metrics.shares' },
            total_clicks: { $sum: '$metrics.clicks' },
            total_impressions: { $sum: '$metrics.impressions' },
          },
        },
        { $sort: { '_id': 1 } },
        {
          $project: {
            _id: 1,
            total_engagement: 1,
            total_likes: 1,
            total_comments: 1,
            total_shares: 1,
            total_clicks: 1,
            total_impressions: 1,
          },
        },
      ], { allowDiskUse: true });

      // Calculate moving averages in JavaScript (fallback for MongoDB < 5.0)
      const window_size = granularity === 'weekly' ? 4 : 7;
      result.forEach((item, index) => {
        if (index >= window_size - 1) {
          const window = result.slice(index - window_size + 1, index + 1);
          const avg = window.reduce((sum, d) => sum + d.total_engagement, 0) / window.length;
          item.moving_avg = Math.round(avg * 100) / 100;
        }
      });

      return result;
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | get_engagement_trends_data_fallback | Error:', error);
      throw error;
    }
  }

  private async get_platform_performance_data(user_id: string, user_role?: string): Promise<any[]> {
    try {
      // For admins, get all users' data; for regular users, filter by user_id
      const match_stage: any = {};
      
      if (user_role !== 'admin') {
        match_stage.user_id = new mongoose.Types.ObjectId(user_id);
      }

      const result = await engagement_model.aggregate([
        {
          $match: match_stage,
        },
        {
          $group: {
            _id: '$platform',
            total_engagement: {
              $sum: {
                $add: ['$metrics.likes', '$metrics.comments', '$metrics.shares'],
              },
            },
            total_impressions: { $sum: '$metrics.impressions' },
            total_clicks: { $sum: '$metrics.clicks' },
            avg_engagement_rate: {
              $avg: {
                $cond: [
                  { $gt: ['$metrics.impressions', 0] },
                  {
                    $multiply: [
                      {
                        $divide: [
                          { $add: ['$metrics.likes', '$metrics.comments', '$metrics.shares'] },
                          '$metrics.impressions',
                        ],
                      },
                      100,
                    ],
                  },
                  0,
                ],
              },
            },
          },
        },
        {
          $sort: { total_engagement: -1 },
        },
      ], {
        allowDiskUse: true, // OPTIMIZATION: Allow disk use for large datasets
      });

      return result.map((item: any) => ({
        platform: item._id,
        total_engagement: item.total_engagement,
        total_impressions: item.total_impressions,
        total_clicks: item.total_clicks,
        avg_engagement_rate: item.avg_engagement_rate,
      }));
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | get_platform_performance_data | Error:', error);
      throw error;
    }
  }

  private async get_top_posts_by_engagement_data(
    user_id: string,
    limit: number = 10,
    user_role?: string
  ): Promise<any[]> {
    try {
      // For admins, get all users' data; for regular users, filter by user_id
      const match_stage: any = {};
      
      if (user_role !== 'admin') {
        match_stage.user_id = new mongoose.Types.ObjectId(user_id);
      }

      const result = await engagement_model.aggregate([
        {
          $match: match_stage,
        },
        {
          $group: {
            _id: '$post_id',
            total_engagement: {
              $sum: {
                $add: ['$metrics.likes', '$metrics.comments', '$metrics.shares'],
              },
            },
            total_impressions: { $sum: '$metrics.impressions' },
            total_clicks: { $sum: '$metrics.clicks' },
            total_shares: { $sum: '$metrics.shares' },
          },
        },
        {
          $addFields: {
            engagement_rate: {
              $cond: [
                { $gt: ['$total_impressions', 0] },
                { $multiply: [{ $divide: ['$total_engagement', '$total_impressions'] }, 100] },
                0,
              ],
            },
          },
        },
        {
          $sort: { engagement_rate: -1 },
        },
        {
          $limit: limit,
        },
      ], {
        allowDiskUse: true, // OPTIMIZATION: Allow disk use for large datasets
      });

      return result;
    } catch (error: any) {
      // console.error('FILE: analytics.service.ts | get_top_posts_by_engagement_data | Error:', error);
      throw error;
    }
  }
}

export default new analytics_service();

