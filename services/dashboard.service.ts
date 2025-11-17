import {IPost,post_model} from '../models/post.model';
import {IEngagement,engagement_model} from '../models/engagement.model';
import analytics_service from './analytics.service';
import cache_util from '../utils/cache.util';
import date_util from '../utils/date.util';
import mongoose from 'mongoose';

interface IDashboardOverview {
  total_posts: {
    published: number;
    scheduled: number;
    draft: number;
    total: number;
  };
  total_engagement: {
    all_time: number;
    last_30_days: number;
  };
  average_engagement_rate: number;
  best_performing_platform: string|null;
  engagement_chart: any[]; // Engagement chart data (last 30 days) - REQUIRED by docs
  top_5_posts: any[];
  optimal_posting_times: any[];
}

class dashboard_service {
  constructor() {
    // console.log('FILE: dashboard.service.ts | constructor | Service initialized');
  }

  async get_dashboard_overview(user_id: string,user_role: string): Promise<IDashboardOverview> {
    try {
      // console.log(`FILE: dashboard.service.ts | get_dashboard_overview | Getting dashboard overview for user: ${user_id}`);

      const cache_key=`dashboard_overview:user:${user_id}`;
      const ttl_seconds=300; // 5 minutes

      return await cache_util.get_or_compute(
        cache_key,
        user_id,
        async () => {
          return await this.calculate_dashboard_overview(user_id,user_role);
        },
        ttl_seconds
      );
    } catch(error: any) {
      // console.error('FILE: dashboard.service.ts | get_dashboard_overview | Error:',error);
      throw error;
    }
  }

  private async calculate_dashboard_overview(
    user_id: string,
    user_role: string
  ): Promise<IDashboardOverview> {
    try {
      const start_time=date_util.getCurrentPKTime().getTime();
      // console.log(`FILE: dashboard.service.ts | calculate_dashboard_overview | User ID: ${user_id}, Role: ${user_role}`);

      // Prepare date range for last 30 days using Pakistan time
      const {start_date,end_date}=date_util.getDateRangePKTime(30);

      // Build base match queries
      const post_match: any=user_role==='admin'? {}:{user_id: new mongoose.Types.ObjectId(user_id)};
      const engagement_match: any=user_role==='admin'? {}:{user_id: new mongoose.Types.ObjectId(user_id)};
      const engagement_30d_match: any={
        ...engagement_match,
        timestamp: {$gte: start_date,$lte: end_date},
      };

      // OPTIMIZATION: Run all independent queries in parallel using Promise.all
      // Add timing for each query to identify bottlenecks
      const query_timings: Record<string,number>={};

      const [
        post_counts_result,
        all_time_engagement_result,
        last_30d_engagement_result,
        engagement_chart_data,
        platform_performance,
        top_posts_data,
        optimal_posting_times,
      ]=await Promise.all([
        // 1. Get post counts using aggregation (much faster than fetching all posts)
        (async () => {
          const q_start=date_util.getCurrentPKTime().getTime();
          const result=await post_model.aggregate([
            {$match: post_match},
            {
              $group: {
                _id: '$status',
                count: {$sum: 1},
              }
            },
          ]);
          query_timings['post_counts']=date_util.getCurrentPKTime().getTime()-q_start;
          return result;
        })(),

        // 2. Get all-time engagement totals using aggregation
        (async () => {
          const q_start=date_util.getCurrentPKTime().getTime();
          const result=await engagement_model.aggregate([
            {$match: engagement_match},
            {
              $group: {
                _id: null,
                total_engagement: {
                  $sum: {
                    $add: ['$metrics.likes','$metrics.comments','$metrics.shares'],
                  },
                },
                total_impressions: {$sum: '$metrics.impressions'},
              }
            },
          ]);
          query_timings['all_time_engagement']=date_util.getCurrentPKTime().getTime()-q_start;
          return result;
        })(),

        // 3. Get last 30 days engagement totals using aggregation
        (async () => {
          const q_start=date_util.getCurrentPKTime().getTime();
          const result=await engagement_model.aggregate([
            {$match: engagement_30d_match},
            {
              $group: {
                _id: null,
                total_engagement: {
                  $sum: {
                    $add: ['$metrics.likes','$metrics.comments','$metrics.shares'],
                  },
                },
              }
            },
          ]);
          query_timings['last_30d_engagement']=date_util.getCurrentPKTime().getTime()-q_start;
          return result;
        })(),

        // 4. Get engagement chart data (already optimized with aggregation)
        (async () => {
          const q_start=date_util.getCurrentPKTime().getTime();
          const result=await analytics_service.get_engagement_trends(user_id,'30d','daily','engagement',user_role);
          // console.log('what is the result at this point',result)
          query_timings['engagement_chart']=date_util.getCurrentPKTime().getTime()-q_start;
          return result;
        })(),

        // 5. Get platform performance
        (async () => {
          const q_start=date_util.getCurrentPKTime().getTime();
          const result=await analytics_service.get_platform_performance(user_id,user_role);
          query_timings['platform_performance']=date_util.getCurrentPKTime().getTime()-q_start;
          return result;
        })(),

        // 6. Get top 5 posts
        (async () => {
          const q_start=date_util.getCurrentPKTime().getTime();
          const result=await analytics_service.get_top_posts(user_id,5,user_role);
          query_timings['top_posts']=date_util.getCurrentPKTime().getTime()-q_start;
          return result;
        })(),

        // 7. Get optimal posting times
        (async () => {
          const q_start=date_util.getCurrentPKTime().getTime();
          const result=await analytics_service.get_optimal_posting_times(user_id,user_role);
          query_timings['optimal_posting_times']=date_util.getCurrentPKTime().getTime()-q_start;
          return result;
        })(),
      ]);

      // Log individual query timings
      // console.log('FILE: dashboard.service.ts | calculate_dashboard_overview | Query timings:', query_timings);

      // Process post counts
      const post_counts_map=new Map(post_counts_result.map((item: any) => [item._id,item.count]));
      const published_count=post_counts_map.get('published')||0;
      const scheduled_count=post_counts_map.get('scheduled')||0;
      const draft_count=post_counts_map.get('draft')||0;
      const total_posts=published_count+scheduled_count+draft_count;

      // Process engagement totals
      const all_time_data=all_time_engagement_result[0]||{total_engagement: 0,total_impressions: 0};
      const all_time_engagement=all_time_data.total_engagement||0;
      const total_impressions=all_time_data.total_impressions||0;
      const last_30d_data=last_30d_engagement_result[0]||{total_engagement: 0};
      const chart_total_engagement=engagement_chart_data.summary?.total||0;
      const final_last_30_days_engagement=chart_total_engagement>0? chart_total_engagement:(last_30d_data.total_engagement||0);

      // Calculate average engagement rate
      const average_engagement_rate=total_impressions>0
        ? (all_time_engagement/total_impressions)*100
        :0;

      // Get best platform
      const best_platform=platform_performance.length>0? platform_performance[0].platform:null;

      // Process top posts - only fetch post details if we have top posts
      let top_5_posts: any[]=[];
      if(top_posts_data.length>0) {
        const top_post_ids=top_posts_data.map(p => p.post_id);
        const object_ids=top_post_ids.map(id => new mongoose.Types.ObjectId(id));
        const post_query: any={
          _id: {$in: object_ids},
        };
        if(user_role!=='admin') {
          post_query.user_id=new mongoose.Types.ObjectId(user_id);
        }

        const top_posts_details=await post_model.find(post_query)
          .select('_id content platform')
          .lean() as unknown as IPost[];

        const posts_map=new Map(top_posts_details.map((p: any) => [p._id.toString(),p]));

        top_5_posts=top_posts_data
          .map(top_post => {
            const post_detail=posts_map.get(top_post.post_id);
            if(!post_detail) return null;
            return {
              post_id: top_post.post_id,
              content: post_detail?.content?.substring(0,100)||'',
              platform: post_detail?.platform||'',
              engagement_rate: top_post.engagement_rate,
              total_engagement: top_post.total_engagement,
              total_impressions: top_post.total_impressions,
            };
          })
          .filter(post => post!==null);
      }

      const execution_time=date_util.getCurrentPKTime().getTime()-start_time;
      // console.log(`FILE: dashboard.service.ts | calculate_dashboard_overview | Completed in ${execution_time}ms`);

      return {
        total_posts: {
          published: published_count,
          scheduled: scheduled_count,
          draft: draft_count,
          total: total_posts,
        },
        total_engagement: {
          all_time: all_time_engagement,
          last_30_days: final_last_30_days_engagement,
        },
        average_engagement_rate: Math.round(average_engagement_rate*100)/100,
        best_performing_platform: best_platform,
        engagement_chart: engagement_chart_data.data||[],
        top_5_posts: top_5_posts,
        optimal_posting_times: optimal_posting_times.map(opt => ({
          day_of_week: opt.day_of_week,
          hour: opt.hour,
          day_name: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][opt.day_of_week],
          average_engagement: Math.round(opt.average_engagement*100)/100,
          confidence_score: Math.round(opt.confidence_score*100)/100,
        })),
      };
    } catch(error: any) {
      // console.error('FILE: dashboard.service.ts | calculate_dashboard_overview | Error:',error);
      throw error;
    }
  }
}

export default new dashboard_service();

