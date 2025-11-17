/***
 * SOCKET.IO CONNECTION HANDLING
 *
 * Configure Socket.IO for real-time communication.
 * Handles WebSocket connections for real-time updates.
 *
 * CONFIGURATION
 * ------------
 * This module provides:
 * - Socket.IO server instance
 * - Authentication middleware for Socket.IO connections
 * - Room management for user-specific updates
 *
 **********/

import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt_util from '../utils/jwt.util';
import auth_service from '../services/auth.service';

/**
 * Socket.IO Server Manager
 * 
 * This class manages Socket.IO server and handles real-time connections.
 */
class SocketIOServerManager {
  private io: SocketIOServer | null = null;
  private connected_users: Map<string, Set<string>> = new Map(); // user_id -> Set of socket_ids

  /**
   * Initialize Socket.IO server
   * 
   * @param http_server - HTTP server instance
   * @returns Socket.IO server instance
   */
  initialize(http_server: HTTPServer): SocketIOServer {
    if (this.io) {
      // console.log('FILE: socket.io.ts | initialize | Socket.IO server already initialized');
      return this.io;
    }

    // console.log('FILE: socket.io.ts | initialize | Initializing Socket.IO server');

    // CORS configuration for Socket.IO
    const cors_origins = process.env.CORS_ORIGIN 
      ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
      : [
          'http://localhost:3000', 
          'http://localhost:3001',
          'https://frontend-deseca-git-main-hmurani1212s-projects.vercel.app',
          'https://frontend-deseca.vercel.app'
        ];

    this.io = new SocketIOServer(http_server, {
      cors: {
        origin: (origin, callback) => {
          // Allow requests with no origin
          if (!origin) {
            return callback(null, true);
          }
          
          // Check if origin is in allowed list
          if (cors_origins.includes(origin) || cors_origins.includes('*')) {
            callback(null, true);
          } else {
            // Allow Vercel preview deployments (for development/testing)
            if (origin.includes('.vercel.app') && origin.includes('frontend-deseca')) {
              return callback(null, true);
            }
            callback(new Error('Not allowed by CORS'));
          }
        },
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    });

    // Authentication middleware
    this.io.use(async (socket: Socket, next: (err?: Error) => void) => {
      try {
        const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');
        
        if (!token) {
          // console.log('FILE: socket.io.ts | auth_middleware | No token provided');
          return next(new Error('Authentication token required'));
        }

        try {
          const decoded = jwt_util.verify_access_token(token);
          
          // Verify user still exists
          const user = await auth_service.get_user_by_id(decoded.user_id);
          if (!user) {
            // console.log('FILE: socket.io.ts | auth_middleware | User not found');
            return next(new Error('User not found'));
          }

          // Attach user info to socket
          (socket as any).user = {
            user_id: decoded.user_id,
            email: decoded.email,
            role: decoded.role,
          };

          next();
        } catch (error: any) {
          // console.error('FILE: socket.io.ts | auth_middleware | Token verification error:', error);
          return next(new Error('Invalid or expired token'));
        }
      } catch (error: any) {
        // console.error('FILE: socket.io.ts | auth_middleware | Error:', error);
        return next(new Error('Authentication error'));
      }
    });

    // Connection handler
    this.io.on('connection', (socket: Socket) => {
      const user = (socket as any).user;
      const user_id = user?.user_id;
      const socket_id = socket.id;

      // console.log(`FILE: socket.io.ts | connection | User ${user_id} connected with socket ${socket_id}`);

      // Track connected user
      if (user_id) {
        if (!this.connected_users.has(user_id)) {
          this.connected_users.set(user_id, new Set());
        }
        this.connected_users.get(user_id)!.add(socket_id);

        // Join user-specific room
        socket.join(`user:${user_id}`);
        
        // Join admin room if user is admin
        if (user.role === 'admin') {
          socket.join('admin');
        }
      }

      // Handle disconnection
      socket.on('disconnect', () => {
        // console.log(`FILE: socket.io.ts | disconnect | User ${user_id} disconnected (socket ${socket_id})`);
        
        if (user_id && this.connected_users.has(user_id)) {
          this.connected_users.get(user_id)!.delete(socket_id);
          
          // Remove user entry if no more sockets
          if (this.connected_users.get(user_id)!.size === 0) {
            this.connected_users.delete(user_id);
          }
        }
      });

      // Handle errors
      socket.on('error', (error: Error) => {
        // console.error(`FILE: socket.io.ts | error | Socket error for user ${user_id}:`, error);
      });
    });

    // console.log('FILE: socket.io.ts | initialize | Socket.IO server initialized successfully');
    return this.io;
  }

  /**
   * Get Socket.IO server instance
   * 
   * @returns Socket.IO server instance or null if not initialized
   */
  getIO(): SocketIOServer | null {
    return this.io;
  }

  /**
   * Emit event to specific user
   * 
   * @param user_id - User ID to emit to
   * @param event - Event name
   * @param data - Data to emit
   */
  emitToUser(user_id: string, event: string, data: any): void {
    if (!this.io) {
      // console.warn('FILE: socket.io.ts | emitToUser | Socket.IO server not initialized');
      return;
    }

    // console.log(`🔵 BACKEND SOCKET.IO: Emitting '${event}' to user ${user_id}`);
    // console.log(`🔵 BACKEND SOCKET.IO: Data being sent:`, JSON.stringify(data, null, 2));
    // console.log(`🔵 BACKEND SOCKET.IO: Room name: user:${user_id}`);
    
    // Check if user is connected
    const userSockets = this.connected_users.get(user_id);
    if (userSockets && userSockets.size > 0) {
      // console.log(`🔵 BACKEND SOCKET.IO: User ${user_id} has ${userSockets.size} active socket(s)`);
    } else {
      // console.warn(`🔵 BACKEND SOCKET.IO: User ${user_id} is NOT connected - event will not be delivered`);
    }
    
    this.io.to(`user:${user_id}`).emit(event, data);
    // console.log(`🔵 BACKEND SOCKET.IO: Event '${event}' emitted to room user:${user_id}`);
  }

  /**
   * Emit event to all users
   * 
   * @param event - Event name
   * @param data - Data to emit
   */
  emitToAll(event: string, data: any): void {
    if (!this.io) {
      // console.warn('FILE: socket.io.ts | emitToAll | Socket.IO server not initialized');
      return;
    }

    // console.log(`FILE: socket.io.ts | emitToAll | Emitting '${event}' to all users`);
    this.io.emit(event, data);
  }

  /**
   * Emit event to admin users only
   * 
   * @param event - Event name
   * @param data - Data to emit
   */
  emitToAdmins(event: string, data: any): void {
    if (!this.io) {
      // console.warn('FILE: socket.io.ts | emitToAdmins | Socket.IO server not initialized');
      return;
    }

    // console.log(`FILE: socket.io.ts | emitToAdmins | Emitting '${event}' to admin users`);
    this.io.to('admin').emit(event, data);
  }

  /**
   * Get connected users count
   * 
   * @returns Number of connected users
   */
  getConnectedUsersCount(): number {
    return this.connected_users.size;
  }
}

// Export singleton instance
const socket_io_manager = new SocketIOServerManager();

export default socket_io_manager;

