/**
 * Seed Posts Script
 * 
 * This script inserts test posts from JSON file into the database.
 * Usage: ts-node scripts/seed_posts.ts
 */

import mongoose from 'mongoose';
import mongoose_connection from '../_core_app_connectivities/db_mongo_mongoose';
import { post_model } from '../models/post.model';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

// Read JSON file
const postsDataPath = path.join(__dirname, '../test_data/posts_seed.json');
const postsData = JSON.parse(fs.readFileSync(postsDataPath, 'utf-8'));

// Load environment variables
dotenv.config();

async function seedPosts() {
  try {
    // console.log('Checking MongoDB connection...');
    // console.log(`Current connection state: ${mongoose_connection.readyState} (0=disconnected, 1=connected, 2=connecting, 3=disconnecting)`);
    
    // Wait for connection if not already connected
    // readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    if (mongoose_connection.readyState !== 1) {
      // console.log('Waiting for MongoDB connection...');
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Connection timeout after 15 seconds'));
        }, 15000);
        
        // If already connected, resolve immediately
        if (mongoose_connection.readyState === 1) {
          clearTimeout(timeout);
          resolve(true);
          return;
        }
        
        // Wait for connected event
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

    // console.log(`Inserting ${postsData.length} posts...`);

    // Transform JSON data to match post model structure
    const postsToInsert = postsData.map((post: any) => ({
      user_id: new mongoose.Types.ObjectId(post.user_id),
      content: post.content,
      platform: post.platform,
      scheduled_at: new Date(post.scheduled_at),
      status: post.status,
      // If status is published, set published_at
      ...(post.status === 'published' && {
        published_at: new Date(post.scheduled_at),
      }),
    }));

    // Insert posts using insertMany
    const result = await post_model.insertMany(postsToInsert, { ordered: false });

    // console.log(`Successfully inserted ${result.length} posts!`);

    // Summary
    const statusCounts = postsToInsert.reduce((acc: any, post: any) => {
      acc[post.status] = (acc[post.status] || 0) + 1;
      return acc;
    }, {});

    // console.log('\nPosts by status:');
    Object.entries(statusCounts).forEach(([status, count]) => {
      // console.log(`  ${status}: ${count}`);
    });

    const platformCounts = postsToInsert.reduce((acc: any, post: any) => {
      acc[post.platform] = (acc[post.platform] || 0) + 1;
      return acc;
    }, {});

    // console.log('\nPosts by platform:');
    Object.entries(platformCounts).forEach(([platform, count]) => {
      // console.log(`  ${platform}: ${count}`);
    });

    // console.log('\nSeeding completed successfully!');
  } catch (error: any) {
    // console.error('Error seeding posts:', error);
    
    // Handle duplicate key errors gracefully
    if (error.code === 11000) {
      // console.log('Some posts may already exist. Continuing...');
    } else {
      throw error;
    }
  } finally {
    // Don't disconnect - let the existing connection stay alive
    // The connection is managed by db_mongo_mongoose.ts
    // console.log('Seeding completed. MongoDB connection remains active.');
  }
}

// Run the seed function
seedPosts()
  .then(() => {
    // console.log('Script completed');
    process.exit(0);
  })
  .catch((error) => {
    // console.error('Script failed:', error);
    process.exit(1);
  });


