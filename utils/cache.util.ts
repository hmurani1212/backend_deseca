import redis_client from '../_core_app_connectivities/redis';
import { IAnalyticsCache, analytics_cache_model } from '../models/analytics_cache.model';
import mongoose from 'mongoose';

class cache_util {
  private readonly CACHE_PREFIX = 'social_media_analytics:';
  private readonly SECURITY_LOG_PREFIX = 'security_log:';
  private readonly SECURITY_LOG_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days in seconds (604800)

  private get_cache_key(key: string): string {
    return `${this.CACHE_PREFIX}${key}`;
  }

  private get_security_log_key(user_id: string, timestamp: number): string {
    return `${this.SECURITY_LOG_PREFIX}${user_id}:${timestamp}`;
  }

  private get_user_security_logs_key(user_id: string): string {
    return `${this.SECURITY_LOG_PREFIX}user:${user_id}`;
  }

  async get_from_redis(key: string, user_id?: string): Promise<any | null> {
    try {
      // console.log(`FILE: cache.util.ts | get_from_redis | Getting cache from Redis: ${key}`);
      const cache_key = this.get_cache_key(key);
      const cached_data = await redis_client.get(cache_key);
      
      if (cached_data) {
        return JSON.parse(cached_data);
      }
      return null;
    } catch (error: any) {
      // console.error('FILE: cache.util.ts | get_from_redis | Error:', error);
      // If Redis fails, return null (graceful degradation)
      return null;
    }
  }

  async set_in_redis(key: string, data: any, ttl_seconds: number, user_id?: string): Promise<void> {
    try {
      // console.log(`FILE: cache.util.ts | set_in_redis | Setting cache in Redis: ${key}`);
      const cache_key = this.get_cache_key(key);
      await redis_client.setex(cache_key, ttl_seconds, JSON.stringify(data));
    } catch (error: any) {
      // console.error('FILE: cache.util.ts | set_in_redis | Error:', error);
      // If Redis fails, continue without caching (graceful degradation)
    }
  }

  async delete_from_redis(key: string): Promise<void> {
    try {
      // console.log(`FILE: cache.util.ts | delete_from_redis | Deleting cache from Redis: ${key}`);
      const cache_key = this.get_cache_key(key);
      await redis_client.del(cache_key);
    } catch (error: any) {
      // console.error('FILE: cache.util.ts | delete_from_redis | Error:', error);
    }
  }

  async get_from_mongodb(cache_key: string, user_id?: string): Promise<any | null> {
    try {
      // console.log(`FILE: cache.util.ts | get_from_mongodb | Getting cache from MongoDB: ${cache_key}`);
      const cache = await analytics_cache_model.findOne({
        cache_key: cache_key,
        expires_at: { $gt: new Date() },
      }).lean();
      
      if (cache) {
        return (cache as any).data;
      }
      return null;
    } catch (error: any) {
      // console.error('FILE: cache.util.ts | get_from_mongodb | Error:', error);
      return null;
    }
  }

  async set_in_mongodb(
    cache_key: string,
    user_id: string,
    data: any,
    ttl_seconds: number
  ): Promise<void> {
    try {
      // console.log(`FILE: cache.util.ts | set_in_mongodb | Setting cache in MongoDB: ${cache_key}`);
      
      const expires_at = new Date();
      expires_at.setSeconds(expires_at.getSeconds() + ttl_seconds);

      const cache_data = {
        cache_key,
        user_id: new mongoose.Types.ObjectId(user_id),
        data,
        expires_at,
      };

      await analytics_cache_model.findOneAndUpdate(
        { cache_key },
        cache_data,
        { upsert: true, new: true, runValidators: true }
      );
    } catch (error: any) {
      // console.error('FILE: cache.util.ts | set_in_mongodb | Error:', error);
    }
  }

  // Cache-aside pattern: Try Redis first, then MongoDB, then compute
  async get_or_compute<T>(
    cache_key: string,
    user_id: string,
    compute_fn: () => Promise<T>,
    ttl_seconds: number,
    use_mongodb_fallback: boolean = true
  ): Promise<T> {
    try {
      // Try Redis first
      let cached_data = await this.get_from_redis(cache_key, user_id);
      if (cached_data) {
        // console.log(`FILE: cache.util.ts | get_or_compute | Cache hit in Redis: ${cache_key}`);
        return cached_data as T;
      }

      // Try MongoDB if enabled
      if (use_mongodb_fallback) {
        cached_data = await this.get_from_mongodb(cache_key, user_id);
        if (cached_data) {
          // console.log(`FILE: cache.util.ts | get_or_compute | Cache hit in MongoDB: ${cache_key}`);
          // Also set in Redis for faster access next time
          await this.set_in_redis(cache_key, cached_data, ttl_seconds, user_id);
          return cached_data as T;
        }
      }

      // Cache miss - compute the value
      // console.log(`FILE: cache.util.ts | get_or_compute | Cache miss, computing: ${cache_key}`);
      const computed_data = await compute_fn();

      // OPTIMIZATION: Store in cache asynchronously (non-blocking) to avoid delaying response
      // Fire and forget - don't wait for cache writes to complete
      Promise.all([
        this.set_in_redis(cache_key, computed_data, ttl_seconds, user_id),
        use_mongodb_fallback ? this.set_in_mongodb(cache_key, user_id, computed_data, ttl_seconds) : Promise.resolve(),
      ]).catch((error) => {
        // Silently handle cache write errors - don't fail the request
        // console.error('FILE: cache.util.ts | get_or_compute | Cache write error (non-blocking):', error);
      });

      return computed_data;
    } catch (error: any) {
      // console.error('FILE: cache.util.ts | get_or_compute | Error:', error);
      // If caching fails, still return computed data
      return await compute_fn();
    }
  }

  /**
   * Save security log to Redis cache
   * Stores security logs in Redis with 7-day TTL for automatic deletion
   * @param user_id - The user ID associated with the security event
   * @param log_data - The security log data to store
   */
  async save_security_log(user_id: string, log_data: any): Promise<void> {
    try {
      const timestamp = Date.now();
      
      // Store individual log entry with 7-day TTL
      const log_key = this.get_security_log_key(user_id, timestamp);
      await redis_client.setex(log_key, this.SECURITY_LOG_TTL_SECONDS, JSON.stringify(log_data));

      // Also add to user's sorted set for easy retrieval (score = timestamp for sorting)
      // ioredis zadd syntax: zadd(key, score1, member1, score2, member2, ...)
      const user_logs_key = this.get_user_security_logs_key(user_id);
      await redis_client.zadd(user_logs_key, timestamp, log_key);
      
      // Set TTL on the sorted set as well (7 days)
      await redis_client.expire(user_logs_key, this.SECURITY_LOG_TTL_SECONDS);
    } catch (error: any) {
      // Silently fail - don't break the application if logging fails
      // Only log to console for debugging
      // console.error('FILE: cache.util.ts | save_security_log | Error saving security log:', error);
    }
  }

  /**
   * Get security logs for a user from Redis
   * Returns logs from the last 7 days
   * @param user_id - The user ID to get logs for
   * @returns Array of security logs
   */
  async get_security_logs(user_id: string): Promise<any[]> {
    try {
      const user_logs_key = this.get_user_security_logs_key(user_id);
      
      // Calculate timestamp for 7 days ago
      const days_ago_timestamp = Date.now() - (7 * 24 * 60 * 60 * 1000);
      
      // Get all log keys from sorted set within the time range (sorted by timestamp, newest first)
      // ioredis zrevrangebyscore: zrevrangebyscore(key, max, min)
      const log_keys = await redis_client.zrevrangebyscore(
        user_logs_key,
        '+inf',
        days_ago_timestamp
      );

      if (!log_keys || log_keys.length === 0) {
        return [];
      }

      // Fetch all log entries
      const logs: any[] = [];
      for (const log_key of log_keys) {
        try {
          const log_data = await redis_client.get(log_key);
          if (log_data) {
            logs.push(JSON.parse(log_data));
          }
        } catch (err) {
          // Skip invalid entries
          // console.error(`FILE: cache.util.ts | get_security_logs | Error parsing log ${log_key}:`, err);
        }
      }

      return logs;
    } catch (error: any) {
      // console.error('FILE: cache.util.ts | get_security_logs | Error:', error);
      throw error;
    }
  }

  async invalidate_cache(pattern: string): Promise<void> {
    try {
      // console.log(`FILE: cache.util.ts | invalidate_cache | Invalidating cache pattern: ${pattern}`);
      const cache_key_pattern = this.get_cache_key(pattern);
      
      // Delete from Redis
      const keys = await redis_client.keys(cache_key_pattern);
      if (keys.length > 0) {
        await redis_client.del(...keys);
      }

      // Delete from MongoDB
      const regex = new RegExp(pattern, 'i');
      await analytics_cache_model.deleteMany({
        cache_key: { $regex: regex },
      });
    } catch (error: any) {
      // console.error('FILE: cache.util.ts | invalidate_cache | Error:', error);
    }
  }

  async invalidate_user_cache(user_id: string): Promise<void> {
    try {
      // console.log(`FILE: cache.util.ts | invalidate_user_cache | Invalidating cache for user: ${user_id}`);
      const pattern = `user:${user_id}:*`;
      await this.invalidate_cache(pattern);
      await analytics_cache_model.deleteMany({
        user_id: new mongoose.Types.ObjectId(user_id),
      });
    } catch (error: any) {
      // console.error('FILE: cache.util.ts | invalidate_user_cache | Error:', error);
    }
  }
}

export default new cache_util();

