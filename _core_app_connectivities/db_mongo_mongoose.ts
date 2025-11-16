/***
* DB CONNECTION HANDLING - MONGODB (MONGOOSE)
*
* Use this to establish connection with your MongoDB database.
* The extra parameters help ensure that the connection is re-established in case of a failure.
*
* CONFIGURATION
* ------------
* Configure your MongoDB connection settings below:
* - MONGO_HOST: MongoDB host (default: localhost)
* - MONGO_PORT: MongoDB port (default: 27017)
* - MONGO_DB_NAME: Database name (default: social_media_analytics)
* - MAX_POOL_SIZE: Maximum number of connections in pool
* - SERVER_SELECTION_TIMEOUT: Server selection timeout in milliseconds
* - SOCKET_TIMEOUT: Socket timeout in milliseconds
* - MAX_LISTENERS: Maximum event listeners
*
* Connection String Format: mongodb://localhost:27017/social_media_analytics
*
* USAGE:
* Simply import this file in your app.ts file with below line:
*
* import mongoose_connection from './_core_app_connectivities/db_mongo_mongoose';
*
* You can then use mongoose_connection to perform your database operations.
*
**********/

import mongoose from 'mongoose';

/**
 * MONGODB CONFIGURATION
 */
// const MONGO_HOST = process.env.MONGO_HOST || "localhost";
// const MONGO_PORT = process.env.MONGO_PORT || "27017";
// const MONGO_DB_NAME = process.env.MONGO_DB_NAME || "social_media_analytics";

/**
 * CONNECTION POOL AND TIMEOUT CONFIGURATION
 */
const MAX_POOL_SIZE = 250; // Adjust this based on your server capabilities
const SERVER_SELECTION_TIMEOUT = 30000; // Server selection timeout in milliseconds
const SOCKET_TIMEOUT = 45000; // Socket timeout in milliseconds
const MAX_LISTENERS = 20; // Maximum event listeners

// Adjust the number of event listeners based on your application's needs
mongoose.connection.setMaxListeners(MAX_LISTENERS);

// Construct MongoDB connection string from environment variable
const MONGO_CONNECTION_STRING = process.env.MONGO_CONNECTION_STRING || `mongodb+srv://Project:A6pyWYW5Hbu7QE9T@cluster0.obxjkz6.mongodb.net/social_media`;

// Only auto-connect if not in test environment
// Tests will manage their own database connections
if (process.env.NODE_ENV !== 'test') {
// Connect to MongoDB
mongoose.connect(MONGO_CONNECTION_STRING, 
    { 
        maxPoolSize: MAX_POOL_SIZE,
        serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT,
        socketTimeoutMS: SOCKET_TIMEOUT
    }
).then(() => {
    // console.log("FILE: db_mongo_mongoose.ts | mongoose.connect | Successfully connected to MongoDB");
}).catch((error: any) => {
    // console.error("FILE: db_mongo_mongoose.ts | mongoose.connect | MongoDB Connection Failure:", error);
});
}

// Connection event listeners for monitoring
mongoose.connection.on('connected', () => {
    // console.log('FILE: db_mongo_mongoose.ts | connection.on.connected | Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err: Error) => {
    // console.error('FILE: db_mongo_mongoose.ts | connection.on.error | Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
    // console.log('FILE: db_mongo_mongoose.ts | connection.on.disconnected | Mongoose disconnected from MongoDB');
});

mongoose.connection.on('reconnected', () => {
    // console.log('FILE: db_mongo_mongoose.ts | connection.on.reconnected | Mongoose reconnected to MongoDB');
});

export default mongoose.connection;

