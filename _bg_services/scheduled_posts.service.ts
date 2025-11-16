import { IPost, post_model } from '../models/post.model';
import bullmq_manager from '../_core_app_connectivities/bullmq';
import { Job } from 'bullmq';

const QUEUE_NAME = 'scheduled-posts';

interface ISchedulePostPayload {
  post_id: string;
}

class scheduled_posts_service {
  private is_initialized: boolean = false;

  constructor() {
    // console.log('FILE: scheduled_posts.service.ts | constructor | Service initialized');
  }

  /**
   * Initialize BullMQ worker to process scheduled post jobs
   * Worker will process jobs when they are triggered at their scheduled time
   */
  async initialize(): Promise<void> {
    if (this.is_initialized) {
      // console.log('FILE: scheduled_posts.service.ts | initialize | Service already initialized');
      return;
    }

    // console.log('FILE: scheduled_posts.service.ts | initialize | Initializing scheduled posts service with BullMQ');

    // Create worker to process jobs
    bullmq_manager.createWorker(
      QUEUE_NAME,
      async (job: Job<ISchedulePostPayload>) => {
        await this.publish_post(job.data.post_id);
      },
      {
        concurrency: 5, // Process up to 5 posts concurrently
      }
    );

    this.is_initialized = true;
    // console.log('FILE: scheduled_posts.service.ts | initialize | Scheduled posts service initialized with BullMQ');
  }

  /**
   * Schedule a post to be published at a specific time
   * 
   * @param post_id - The MongoDB ObjectId of the post to schedule
   * @param scheduled_at - The Date when the post should be published
   * @returns The BullMQ job ID
   */
  async schedule_post_publication(post_id: string, scheduled_at: Date): Promise<string> {
    try {
      // console.log(`FILE: scheduled_posts.service.ts | schedule_post_publication | Scheduling post ${post_id} for ${scheduled_at}`);

      const current_time = new Date();
      const scheduled_time = new Date(scheduled_at);

      // If scheduled time is in the past, publish immediately
      if (scheduled_time <= current_time) {
        // console.log(`FILE: scheduled_posts.service.ts | schedule_post_publication | Scheduled time is in the past, publishing immediately`);
        await this.publish_post(post_id);
        return 'published-immediately';
      }

      // Calculate delay in milliseconds
      const delay_ms = scheduled_time.getTime() - current_time.getTime();

      // Create unique job ID using post_id
      const job_id = `publish-post-${post_id}`;

      // Enqueue job with delay
      const job = await bullmq_manager.enqueueJob(
        QUEUE_NAME,
        'publish-scheduled-post',
        { post_id } as ISchedulePostPayload,
        {
          jobId: job_id,
          delay: delay_ms, // Delay in milliseconds
        }
      );

      // console.log(`FILE: scheduled_posts.service.ts | schedule_post_publication | Post ${post_id} scheduled for ${scheduled_at} (${delay_ms}ms delay), Job ID: ${job.id}`);
      return job.id!;
    } catch (error: any) {
      // console.error(`FILE: scheduled_posts.service.ts | schedule_post_publication | Error scheduling post ${post_id}:`, error);
      throw error;
    }
  }

  /**
   * Cancel a scheduled post publication
   * 
   * @param post_id - The MongoDB ObjectId of the post to cancel
   */
  async cancel_scheduled_publication(post_id: string): Promise<void> {
    try {
      const job_id = `publish-post-${post_id}`;
      await bullmq_manager.removeJob(QUEUE_NAME, job_id);
      // console.log(`FILE: scheduled_posts.service.ts | cancel_scheduled_publication | Cancelled scheduled publication for post ${post_id}`);
    } catch (error: any) {
      // console.error(`FILE: scheduled_posts.service.ts | cancel_scheduled_publication | Error cancelling post ${post_id}:`, error);
      // Don't throw - job might not exist if already processed
    }
  }

  /**
   * Publish a post (called by BullMQ worker when scheduled time arrives)
   * 
   * @param post_id - The MongoDB ObjectId of the post to publish
   */
  private async publish_post(post_id: string): Promise<void> {
    try {
      // console.log(`FILE: scheduled_posts.service.ts | publish_post | Publishing post: ${post_id}`);

      const post = await post_model.findById(post_id);

      if (!post) {
        // console.error(`FILE: scheduled_posts.service.ts | publish_post | Post ${post_id} not found`);
        return;
      }

      // Check if post is still in scheduled status
      if (post.status !== 'scheduled') {
        // console.log(`FILE: scheduled_posts.service.ts | publish_post | Post ${post_id} is not in scheduled status (current: ${post.status}), skipping`);
        return;
      }

      const current_time = new Date();

      // Update post to published status
      await post_model.findByIdAndUpdate(post_id, {
        status: 'published',
        published_at: current_time,
        updated_at: current_time,
      }, { new: true, runValidators: true });

      // console.log(`FILE: scheduled_posts.service.ts | publish_post | Successfully published post: ${post_id}`);
    } catch (error: any) {
      // console.error(`FILE: scheduled_posts.service.ts | publish_post | Error publishing post ${post_id}:`, error);
      
      // Mark as failed if update fails
      try {
        await post_model.findByIdAndUpdate(post_id, {
          status: 'failed',
          updated_at: new Date(),
        }, { new: true, runValidators: true });
      } catch (updateError: any) {
        // console.error(`FILE: scheduled_posts.service.ts | publish_post | Error marking post ${post_id} as failed:`, updateError);
      }
    }
  }

  /**
   * Stop the service (for graceful shutdown)
   */
  async stop(): Promise<void> {
    // console.log('FILE: scheduled_posts.service.ts | stop | Stopping scheduled posts service');
    this.is_initialized = false;
  }
}

export default new scheduled_posts_service();
