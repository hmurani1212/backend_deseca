/***
* REDIS CONNECTION HANDLING
*
* Configure Redis Connection with automatic failover support.
* The retry strategy helps ensure that the connection is re-established in case of a failure.
*
* CONFIGURATION
* ------------
* Configure your Redis connection settings below:
* - REDIS_URL: Redis connection URL (takes precedence if provided)
*   Format: redis://[username]:[password]@[host]:[port]
* - REDIS_SERVERS: Array of Redis server IPs (primary and failover) - used if REDIS_URL is not provided
* - REDIS_PORT: Redis server port - used if REDIS_URL is not provided
* - REDIS_PASSWORD: Redis password - used if REDIS_URL is not provided
* - MAX_RETRIES_BEFORE_FAILOVER: Number of retries before switching to failover server
* - RETRY_INTERVAL: Maximum retry interval in milliseconds
*
**********/

import Redis, { RedisOptions } from 'ioredis';

/**
 * REDIS CONFIGURATION
 * Priority: REDIS_URL > Individual settings (REDIS_SERVERS, REDIS_PORT, REDIS_PASSWORD)
 */
const REDIS_URL = process.env.REDIS_URL || 'redis://default:ozjBKNk9cWTz1sJ8YP8Uppp27PL2eR0X@redis-10509.c99.us-east-1-4.ec2.cloud.redislabs.com:10509';
const REDIS_SERVERS: string[] = process.env.REDIS_SERVERS 
    ? process.env.REDIS_SERVERS.split(',') 
    : ['172.18.0.86']; // Add more servers as needed for failover
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || 'openx';

/**
 * RETRY AND FAILOVER CONFIGURATION
 */
const MAX_RETRIES_BEFORE_FAILOVER = 5; // Retries before switching to failover server
const RETRY_INTERVAL = 10000; // Maximum retry interval in milliseconds (10 seconds)

let currentServerIndex = 0;

// Function removed to prevent console warnings in production
// BullMQ eviction policy check has been disabled

// Function to create ioredis client
function createRedisClient(serverIndex?: number): Redis {
  let redisOptions: RedisOptions;
  
  // If REDIS_URL is provided, use it directly
  if (REDIS_URL) {
    // console.log(`FILE: redis.ts | createRedisClient | Creating Redis client using REDIS_URL`);
    
    redisOptions = {
      // ioredis can parse the URL automatically, but we'll set it explicitly
      // Parse URL to extract components for better error handling
      ...(REDIS_URL.startsWith('rediss://') ? { 
        tls: {
          rejectUnauthorized: false // For Redis Labs SSL connections
        }
      } : {}),
      retryStrategy: (retries: number): number | null => {
        // console.log(`FILE: redis.ts | retryStrategy | Retry attempt ${retries}`);
        
        if (retries > MAX_RETRIES_BEFORE_FAILOVER) {
          // console.log(`FILE: redis.ts | retryStrategy | Max retries reached`);
          return 15000; // Wait 15 seconds before retrying
        }
        // Reconnect after increasing intervals
        return Math.min(retries * 3000, RETRY_INTERVAL); // Wait up to configured interval
      },
      // Important: maxRetriesPerRequest should be set to null for BullMQ compatibility
      maxRetriesPerRequest: null,
    };
    
    // Create client with URL
    const client = new Redis(REDIS_URL, redisOptions);
    
    // Event listeners
    client.on('connect', () => {
      // console.log(`FILE: redis.ts | client.on.connect | Redis client connected via URL`);
    });
    
    client.on('ready', async () => {   
      // console.log(`FILE: redis.ts | client.on.ready | Redis client ready to use`);
      // Check and set eviction policy for BullMQ compatibility
      // await checkAndSetEvictionPolicy(client); // Disabled to prevent console warnings
    });
    
    client.on('error', (err: Error) => {
      // console.error(`FILE: redis.ts | client.on.error | Redis Client Error:`, err);
    });
    
    client.on('end', () => {
      // console.log(`FILE: redis.ts | client.on.end | Redis client disconnected`);
    });
    
    return client;
  }
  
  // Fallback to individual server configuration
  const server = REDIS_SERVERS[serverIndex || 0];
  
  // console.log(`FILE: redis.ts | createRedisClient | Creating Redis client for server: ${server}`);
  
  redisOptions = {
    host: server,
    port: REDIS_PORT,
    password: REDIS_PASSWORD,
    // If you're using TLS/SSL, uncomment and configure the following:
    // tls: {
    //   // Your TLS configuration
    // },
    retryStrategy: (retries: number): number | null => {
      // console.log(`FILE: redis.ts | retryStrategy | Retry attempt ${retries} for server: ${server}`);
      
      if (retries > MAX_RETRIES_BEFORE_FAILOVER) {
        // After max retries, switch to the failover server
        currentServerIndex = (currentServerIndex + 1) % REDIS_SERVERS.length;
        const nextServer = REDIS_SERVERS[currentServerIndex];
        
        // console.log(`FILE: redis.ts | retryStrategy | Switching to failover server: ${nextServer}`);
        
        return 15000; // Wait 15 seconds before retrying
      }
      // Reconnect after increasing intervals
      return Math.min(retries * 3000, RETRY_INTERVAL); // Wait up to configured interval
    },
    // Important: maxRetriesPerRequest should be set to null for BullMQ compatibility
    maxRetriesPerRequest: null,
  };
  
  const client = new Redis(redisOptions);
  
  // Event listeners
  client.on('connect', () => {
    // console.log(`FILE: redis.ts | client.on.connect | Redis client connected to server ${server}`);
  });
  
  client.on('ready', async () => {   
    // console.log(`FILE: redis.ts | client.on.ready | Redis client ready to use on server ${server}`);
    // Check and set eviction policy for BullMQ compatibility
    // await checkAndSetEvictionPolicy(client); // Disabled to prevent console warnings
  });
  
  client.on('error', (err: Error) => {
    // console.error(`FILE: redis.ts | client.on.error | Redis Client Error on server ${server}:`, err);
  });
  
  client.on('end', () => {
    // console.log(`FILE: redis.ts | client.on.end | Redis client disconnected from server ${server}`);
  });
  
  return client;
}

// Initialize the Redis client
const redisClient = createRedisClient();

export default redisClient;

