import { Request } from 'express';

/**
 * Extend Express Request to include user information
 * This is attached by the authentication middleware
 */
declare global {
  namespace Express {
    interface Request {
      user?: {
        user_id: string;
        email: string;
        role: string;
      };
      newAccessToken?: string; // New access token if refreshed
    }
  }
}

export {};

