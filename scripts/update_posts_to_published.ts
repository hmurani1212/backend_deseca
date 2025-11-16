/**
 * Update Posts to Published Script
 * 
 * This script updates all scheduled posts to published status
 * and sets published_at to their scheduled_at time (which is in the future).
 * Usage: ts-node scripts/update_posts_to_published.ts
 */

import mongoose from 'mongoose';
import mongoose_connection from '../_core_app_connectivities/db_mongo_mongoose';
import { post_model } from '../models/post.model';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function updatePostsToPublished() {
  try {
    // console.log('Checking MongoDB connection...');
    // console.log(`Current connection state: ${mongoose_connection.readyState} (0=disconnected, 1=connected, 2=connecting, 3=disconnecting)`);
    
    // Wait for connection if not already connected
    if (mongoose_connection.readyState !== 1) {
      // console.log('Waiting for MongoDB connection...');
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Connection timeout after 15 seconds'));
        }, 15000);
        
        if (mongoose_connection.readyState === 1) {
          clearTimeout(timeout);
          resolve(true);
          return;
        }
        
        const onConnected = () => {
          clearTimeout(timeout);
          mongoose_connection.removeListener('error', onError);
          resolve(true);
        };
        
        const onError = (err: Error) => {
          clearTimeout(timeout);
          mongoose_connection.removeListener('connected', onConnected);
          reject(err);
        };
        
        mongoose_connection.once('connected', onConnected);
        mongoose_connection.once('error', onError);
      });
    }
    
    if (mongoose_connection.readyState === 1) {
      // console.log('MongoDB is connected and ready!');
    } else {
      throw new Error(`MongoDB connection state: ${mongoose_connection.readyState} (expected 1 for connected)`);
    }

    // console.log('Updating scheduled posts to published...');

    // Update all scheduled posts to published
    // Set published_at to scheduled_at (which is already in the future)
    const result = await post_model.updateMany(
      { status: 'scheduled' },
      [
        {
          $set: {
            status: 'published',
            published_at: '$scheduled_at'
          }
        }
      ]
    );

    // console.log(`Successfully updated ${result.modifiedCount} posts!`);
    // console.log(`Matched ${result.matchedCount} posts`);

    // Verify the update
    const publishedCount = await post_model.countDocuments({ status: 'published' });
    const scheduledCount = await post_model.countDocuments({ status: 'scheduled' });

    // console.log('\nPost status summary:');
    // console.log(`  Published: ${publishedCount}`);
    // console.log(`  Scheduled: ${scheduledCount}`);

    // Show sample of updated posts
    const samplePosts = await post_model.find({ status: 'published' })
      .select('content platform status scheduled_at published_at')
      .limit(5)
      .lean();

    // console.log('\nSample of updated posts:');
    samplePosts.forEach((post: any, index: number) => {
      // console.log(`\n${index + 1}. ${post.platform}`);
      // console.log(`   Status: ${post.status}`);
      // console.log(`   Scheduled at: ${post.scheduled_at}`);
      // console.log(`   Published at: ${post.published_at}`);
    });

    // console.log('\nUpdate completed successfully!');
  } catch (error: any) {
    // console.error('Error updating posts:', error);
    throw error;
  } finally {
    // console.log('Update completed. MongoDB connection remains active.');
  }
}

// Run the update function
updatePostsToPublished()
  .then(() => {
    // console.log('Script completed');
    process.exit(0);
  })
  .catch((error) => {
    // console.error('Script failed:', error);
    process.exit(1);
  });

