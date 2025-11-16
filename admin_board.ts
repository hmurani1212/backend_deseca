/***
 * BULL BOARD ADMIN DASHBOARD
 *
 * This file sets up the Bull Board dashboard for monitoring BullMQ queues.
 * Access the dashboard at: http://localhost:PORT/admin/queues
 *
 * CONFIGURATION
 * ------------
 * The dashboard displays:
 * - All active queues
 * - Job status (waiting, active, completed, failed, delayed, paused)
 * - Job details (data, options, logs, errors)
 * - Queue statistics
 *
 **********/

import express from 'express';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import bullmq_manager from './_core_app_connectivities/bullmq';
import { Queue } from 'bullmq';
import redis_client from './_core_app_connectivities/redis';

/**
 * Initialize Bull Board Dashboard
 * 
 * This function sets up the Bull Board UI for monitoring BullMQ queues.
 * It automatically discovers all queues from the bullmq_manager and displays them.
 */
export function initializeBullBoard(app: express.Application, basePath: string = '/admin/queues'): void {
  try {
    // console.log('FILE: admin_board.ts | initializeBullBoard | Initializing Bull Board dashboard');

    // Create Express adapter for Bull Board
    const serverAdapter = new ExpressAdapter();
    serverAdapter.setBasePath(basePath);

    // Known queues that should be displayed in the dashboard
    const knownQueues = ['engagement-simulation', 'scheduled-posts', 'cache-warming'];
    
    // Get all queue names from bullmq_manager (may be empty if queues haven't been created yet)
    const queueNames = bullmq_manager.getQueueNames();
    
    // Create BullMQ adapters for queues
    const queues: BullMQAdapter[] = [];
    const queueInstances: Map<string, Queue> = new Map();
    
    // Add queues that exist in bullmq_manager
    queueNames.forEach((queueName) => {
      try {
        const queue = bullmq_manager.getQueue(queueName);
        queueInstances.set(queueName, queue);
        queues.push(new BullMQAdapter(queue));
      } catch (error) {
        // console.error(`FILE: admin_board.ts | initializeBullBoard | Error getting queue '${queueName}':`, error);
      }
    });
    
    // Add known queues that might not exist yet (they will be created when accessed)
    knownQueues.forEach((queueName) => {
      if (!queueNames.includes(queueName) && !queueInstances.has(queueName)) {
        try {
          // Create a new queue instance for the dashboard
          // This queue will connect to Redis and show existing jobs even if the worker hasn't started
          const queue = new Queue(queueName, {
            connection: redis_client,
          });
          queueInstances.set(queueName, queue);
          queues.push(new BullMQAdapter(queue));
        } catch (error) {
          // console.error(`FILE: admin_board.ts | initializeBullBoard | Error creating queue '${queueName}':`, error);
        }
      }
    });

    // Create Bull Board with all queues
    const { addQueue, removeQueue, setQueues, replaceQueues } = createBullBoard({
      queues,
      serverAdapter: serverAdapter,
    });

    // Route to add a new queue dynamically
    app.post(`${basePath}/add/:queueName`, async (req, res) => {
      const queueName = req.params.queueName;
      // console.log(`FILE: admin_board.ts | POST ${basePath}/add/:queueName | Attempting to add new queue: ${queueName}`);

      try {
        // Check if queue already exists
        if (queueInstances.has(queueName)) {
          res.status(400).json({ message: `Queue '${queueName}' already exists.` });
          return;
        }

        // Create new queue instance
        const newQueue = new Queue(queueName, {
          connection: redis_client,
        });
        const newQueueAdapter = new BullMQAdapter(newQueue);

        queueInstances.set(queueName, newQueue);
        queues.push(newQueueAdapter);
        setQueues([...queues]); // Update the Bull Board dashboard

        res.status(200).json({ message: `Queue '${queueName}' added successfully.` });
        // console.log(`FILE: admin_board.ts | POST ${basePath}/add/:queueName | Queue '${queueName}' added dynamically.`);
      } catch (error: any) {
        // console.error(`FILE: admin_board.ts | POST ${basePath}/add/:queueName | Error adding queue:`, error);
        res.status(500).json({ message: `Error adding queue '${queueName}': ${error.message}` });
      }
    });

    // Route to remove a queue dynamically
    app.post(`${basePath}/remove/:queueName`, async (req, res) => {
      const queueName = req.params.queueName;
      // console.log(`FILE: admin_board.ts | POST ${basePath}/remove/:queueName | Attempting to remove queue: ${queueName}`);

      try {
        // Check if queue exists
        if (!queueInstances.has(queueName)) {
          res.status(400).json({ message: `Queue '${queueName}' does not exist.` });
          return;
        }

        const queueInstance = queueInstances.get(queueName)!;

        // Find and remove the adapter from queues array
        // We need to find the adapter that corresponds to this queue
        // Since we can't access the private queue property, we'll remove by index
        // by checking if the queue name matches known queues
        const queueIndex = knownQueues.indexOf(queueName);
        if (queueIndex !== -1) {
          // Find the adapter in the queues array
          const adapterIndex = queues.findIndex((adapter, idx) => {
            // We'll match by trying to get the queue from bullmq_manager
            try {
              const managerQueue = bullmq_manager.getQueue(queueName);
              return managerQueue === queueInstance;
            } catch {
              return false;
            }
          });

          if (adapterIndex !== -1) {
            queues.splice(adapterIndex, 1);
          }
        } else {
          // For dynamically added queues, find by trying to match
          const adapterIndex = queues.findIndex(() => {
            try {
              const managerQueue = bullmq_manager.getQueue(queueName);
              return managerQueue === queueInstance;
            } catch {
              return false;
            }
          });
          if (adapterIndex !== -1) {
            queues.splice(adapterIndex, 1);
          }
        }

        // Close the queue and remove it from instances
        await queueInstance.close(); // This stops the queue from processing further jobs
        queueInstances.delete(queueName);
        setQueues([...queues]); // Update the Bull Board dashboard

        res.status(200).json({ message: `Queue '${queueName}' removed successfully.` });
        // console.log(`FILE: admin_board.ts | POST ${basePath}/remove/:queueName | Queue '${queueName}' removed dynamically.`);
      } catch (error: any) {
        // console.error(`FILE: admin_board.ts | POST ${basePath}/remove/:queueName | Error removing queue:`, error);
        res.status(500).json({ message: `Error removing queue '${queueName}': ${error.message}` });
      }
    });

    // Serve Bull Board UI
    app.use(basePath, serverAdapter.getRouter());

    // console.log(`FILE: admin_board.ts | initializeBullBoard | Bull Board dashboard initialized at ${basePath}`);
    // console.log(`FILE: admin_board.ts | initializeBullBoard | Access the dashboard at: http://localhost:${process.env.PORT || 3000}${basePath}`);
  } catch (error: any) {
    // console.error('FILE: admin_board.ts | initializeBullBoard | Error initializing Bull Board:', error);
  }
}

