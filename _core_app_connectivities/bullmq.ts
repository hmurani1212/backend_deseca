/***
 * BULLMQ CONNECTION HANDLING
 *
 * Configure BullMQ for background job processing.
 * Uses Redis connection for job queue management.
 *
 * CONFIGURATION
 * ------------
 * This module provides:
 * - Queue management (get or create queues)
 * - Worker management (process jobs from queues)
 * - Job enqueueing with support for recurring jobs
 * - Job processing with retry logic
 *
 **********/

import { Queue, Worker, Job } from 'bullmq';
import redis_client from './redis';

/**
 * BullMQ Queue and Worker Manager
 * 
 * This class manages BullMQ queues and workers for background job processing.
 * It provides methods to create queues, enqueue jobs, and process jobs.
 */
class BullMQManager {
  private queues: Map<string, Queue> = new Map();
  private workers: Map<string, Worker> = new Map();
  private connection = redis_client;

  constructor() {
    // console.log('FILE: bullmq.ts | constructor | BullMQ Manager initialized');
  }

  /**
   * Get or create a queue
   * 
   * @param queueName - The name of the queue
   * @returns The BullMQ Queue instance
   */
  getQueue(queueName: string): Queue {
    if (!this.queues.has(queueName)) {
      // console.log(`FILE: bullmq.ts | getQueue | Creating new queue '${queueName}'`);
      
      const queue = new Queue(queueName, {
        connection: this.connection,
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          removeOnComplete: {
            age: 24 * 3600, // Keep completed jobs for 24 hours
            count: 1000, // Keep last 1000 completed jobs
          },
          removeOnFail: {
            age: 7 * 24 * 3600, // Keep failed jobs for 7 days
          },
        },
      });

      this.queues.set(queueName, queue);
      // console.log(`FILE: bullmq.ts | getQueue | Queue '${queueName}' created successfully`);
    } else {
      // console.log(`FILE: bullmq.ts | getQueue | Queue '${queueName}' already exists`);
    }

    return this.queues.get(queueName)!;
  }

  /**
   * Create a worker for a queue
   * 
   * @param queueName - The name of the queue
   * @param processor - The job processor function
   * @param options - Worker options (concurrency, etc.)
   */
  createWorker(
    queueName: string,
    processor: (job: Job) => Promise<any>,
    options?: {
      concurrency?: number;
      limiter?: {
        max: number;
        duration: number;
      };
    }
  ): Worker {
    if (this.workers.has(queueName)) {
      // console.log(`FILE: bullmq.ts | createWorker | Worker for queue '${queueName}' already exists`);
      return this.workers.get(queueName)!;
    }

    // console.log(`FILE: bullmq.ts | createWorker | Creating worker for queue '${queueName}'`);

    const worker = new Worker(
      queueName,
      async (job: Job) => {
        // console.log(`FILE: bullmq.ts | Worker | Processing job '${job.id}' from queue '${queueName}'`);
        try {
      if (!job) {
        throw new Error('Job is undefined');
      }
      const result = await processor(job);
      // console.log(`FILE: bullmq.ts | Worker | Completed job '${job.id}' from queue '${queueName}'`);
      return result;
        } catch (error: any) {
          // console.error(`FILE: bullmq.ts | Worker | Error processing job '${job.id}' from queue '${queueName}':`, error);
          throw error;
        }
      },
      {
        connection: this.connection,
        concurrency: options?.concurrency || 1,
        limiter: options?.limiter,
      }
    );

    // Worker event listeners
    worker.on('active', (job) => {
      // console.log(`FILE: bullmq.ts | Worker | Job '${job.id}' (${job.name}) started processing in queue '${queueName}'`);
      if (job.data && Object.keys(job.data).length > 0) {
        // console.log(`FILE: bullmq.ts | Worker | Job '${job.id}' data:`, JSON.stringify(job.data));
      }
    });

    worker.on('completed', (job, result) => {
      // console.log(`FILE: bullmq.ts | Worker | Job '${job.id}' (${job.name}) completed successfully in queue '${queueName}'`);
      if (result) {
        // console.log(`FILE: bullmq.ts | Worker | Job '${job.id}' result:`, JSON.stringify(result));
      }
    });

    worker.on('failed', (job, err) => {
      const jobId = job?.id || 'unknown';
      const jobName = job?.name || 'unknown';
      // console.error(`FILE: bullmq.ts | Worker | Job '${jobId}' (${jobName}) failed in queue '${queueName}':`, err);
      if (job?.data) {
        // console.error(`FILE: bullmq.ts | Worker | Failed job '${jobId}' data:`, JSON.stringify(job.data));
      }
    });

    worker.on('error', (err) => {
      // console.error(`FILE: bullmq.ts | Worker | Worker error in queue '${queueName}':`, err);
    });

    worker.on('stalled', (jobId) => {
      // console.warn(`FILE: bullmq.ts | Worker | Job '${jobId}' stalled in queue '${queueName}'`);
    });

    this.workers.set(queueName, worker);
    // console.log(`FILE: bullmq.ts | createWorker | Worker for queue '${queueName}' created successfully`);

    return worker;
  }

  /**
   * Enqueue a job to a queue
   * 
   * @param queueName - The name of the queue
   * @param jobName - The name of the job
   * @param data - Job data
   * @param options - Job options (delay, repeat, priority, etc.)
   * @returns The enqueued job
   */
  async enqueueJob(
    queueName: string,
    jobName: string,
    data: any = {},
    options?: {
      delay?: number;
      priority?: number;
      attempts?: number;
      repeat?: {
        pattern?: string; // Cron pattern (e.g., '*/30 * * * * *' for every 30 seconds)
        every?: number; // Repeat every X milliseconds
        limit?: number; // Maximum number of repetitions
      };
      jobId?: string;
    }
  ): Promise<Job> {
    const queue = this.getQueue(queueName);

    const jobOptions: any = {
      jobId: options?.jobId,
      delay: options?.delay,
      priority: options?.priority,
      attempts: options?.attempts,
    };

    // Handle repeat options
    if (options?.repeat) {
      if (options.repeat.pattern) {
        // Cron pattern
        jobOptions.repeat = {
          pattern: options.repeat.pattern,
          tz: 'UTC',
        };
        if (options.repeat.limit) {
          jobOptions.repeat.limit = options.repeat.limit;
        }
      } else if (options.repeat.every) {
        // Repeat every X milliseconds
        jobOptions.repeat = {
          every: options.repeat.every,
        };
        if (options.repeat.limit) {
          jobOptions.repeat.limit = options.repeat.limit;
        }
      }
    }

    // console.log(`FILE: bullmq.ts | enqueueJob | Enqueuing job '${jobName}' to queue '${queueName}'`);
    if (data && Object.keys(data).length > 0) {
      // console.log(`FILE: bullmq.ts | enqueueJob | Job data:`, JSON.stringify(data));
    }
    const job = await queue.add(jobName, data, jobOptions);
    // console.log(`FILE: bullmq.ts | enqueueJob | Job '${job.id}' (${jobName}) enqueued successfully`);
    if (jobOptions.repeat) {
      // console.log(`FILE: bullmq.ts | enqueueJob | Job '${job.id}' is a recurring job`);
    }

    return job;
  }

  /**
   * Get job by ID
   * 
   * @param queueName - The name of the queue
   * @param jobId - The job ID
   * @returns The job or null if not found
   */
  async getJob(queueName: string, jobId: string): Promise<Job | undefined> {
    const queue = this.getQueue(queueName);
    return await queue.getJob(jobId);
  }

  /**
   * Remove a job from a queue
   * 
   * @param queueName - The name of the queue
   * @param jobId - The job ID
   */
  async removeJob(queueName: string, jobId: string): Promise<void> {
    const queue = this.getQueue(queueName);
    const job = await queue.getJob(jobId);
    if (job) {
      await job.remove();
      // console.log(`FILE: bullmq.ts | removeJob | Job '${jobId}' removed from queue '${queueName}'`);
    } else {
      // console.log(`FILE: bullmq.ts | removeJob | Job '${jobId}' not found in queue '${queueName}'`);
    }
  }

  /**
   * Get queue statistics
   * 
   * @param queueName - The name of the queue
   * @returns Queue statistics
   */
  async getQueueStats(queueName: string): Promise<any> {
    const queue = this.getQueue(queueName);
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
      queue.getDelayedCount(),
    ]);

    return {
      waiting,
      active,
      completed,
      failed,
      delayed,
    };
  }

  /**
   * Close all queues and workers
   * Used for graceful shutdown
   */
  async close(): Promise<void> {
    // console.log('FILE: bullmq.ts | close | Closing all queues and workers');

    // Close all workers
    for (const [queueName, worker] of this.workers.entries()) {
      // console.log(`FILE: bullmq.ts | close | Closing worker for queue '${queueName}'`);
      await worker.close();
    }
    this.workers.clear();

    // Close all queues
    for (const [queueName, queue] of this.queues.entries()) {
      // console.log(`FILE: bullmq.ts | close | Closing queue '${queueName}'`);
      await queue.close();
    }
    this.queues.clear();

    // console.log('FILE: bullmq.ts | close | All queues and workers closed');
  }

  /**
   * Get all queue names
   * 
   * @returns Array of queue names
   */
  getQueueNames(): string[] {
    return Array.from(this.queues.keys());
  }
}

// Export singleton instance
const bullmq_manager = new BullMQManager();

export default bullmq_manager;

