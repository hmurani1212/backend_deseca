/**
 * Test Database Setup Utilities
 * 
 * Provides functions to set up and tear down test database
 * Uses mongodb-memory-server for isolated testing
 */

import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer: MongoMemoryServer;

/**
 * Connect to in-memory MongoDB instance
 */
export const connectTestDB = async (): Promise<void> => {
  try {
    // Close existing connection if any
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    
    await mongoose.connect(mongoUri);
    // console.log('Test database connected');
  } catch (error) {
    // console.error('Test database connection error:', error);
    throw error;
  }
};

/**
 * Disconnect from test database and stop server
 */
export const disconnectTestDB = async (): Promise<void> => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    
    if (mongoServer) {
      await mongoServer.stop();
    }
    
    // console.log('Test database disconnected');
  } catch (error) {
    // console.error('Test database disconnection error:', error);
    throw error;
  }
};

/**
 * Clear all collections in test database
 */
export const clearTestDB = async (): Promise<void> => {
  try {
    if (mongoose.connection.readyState === 0) {
      return; // Not connected, nothing to clear
    }
    
    // Get the database name from environment or use default
    const dbName = process.env.MONGO_DB_NAME || 'social_media_analytics_test';
    
    // Use the same database connection that models use
    const db = mongoose.connection.useDb(dbName);
    
    // Get all collections from the database
    if (db.db) {
      const collections = await db.db.listCollections().toArray();
      
      // Delete all documents from each collection
      for (const collectionInfo of collections) {
        try {
          const collection = db.db.collection(collectionInfo.name);
          await collection.deleteMany({});
        } catch (error) {
          // Ignore errors for non-existent collections
          // console.warn(`Warning: Could not clear collection ${collectionInfo.name}:`, error);
        }
      }
    }
    
    // Also delete using models directly as a backup
    const modelNames = mongoose.modelNames();
    for (const modelName of modelNames) {
      try {
        const model = mongoose.model(modelName);
        await model.deleteMany({});
      } catch (error) {
        // Ignore errors
      }
    }
    
    // Ensure all indexes are synced after clearing
    for (const modelName of modelNames) {
      try {
        const model = mongoose.model(modelName);
        await model.syncIndexes();
      } catch (error) {
        // Ignore errors
      }
    }
    
    // console.log('Test database cleared');
  } catch (error) {
    // console.error('Error clearing test database:', error);
    throw error;
  }
};

/**
 * Drop all collections in test database
 */
export const dropTestDB = async (): Promise<void> => {
  try {
    const collections = mongoose.connection.collections;
    
    for (const key in collections) {
      await collections[key].drop();
    }
    
    // console.log('Test database dropped');
  } catch (error) {
    // console.error('Error dropping test database:', error);
    throw error;
  }
};

