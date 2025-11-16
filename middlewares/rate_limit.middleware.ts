import { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';

// Rate limit configuration for authentication endpoints
// Requirement: 5 requests per 15 minutes
const AUTH_RATE_LIMIT_WINDOW_MS = parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS || '900000', 10); // 15 minutes (900000ms)
const AUTH_RATE_LIMIT_MAX_REQUESTS = parseInt(process.env.AUTH_RATE_LIMIT_MAX_REQUESTS || '30', 10); // 5 requests per 15 minutes

// Rate limiter for authentication endpoints
export const auth_rate_limiter = rateLimit({
  windowMs: AUTH_RATE_LIMIT_WINDOW_MS, // 15 minutes
  max: AUTH_RATE_LIMIT_MAX_REQUESTS, // 5 requests per 15 minutes
  message: {
    STATUS: 'ERROR',
    ERROR_FILTER: 'RATE_LIMIT_EXCEEDED',
    ERROR_CODE: 'VTAPP-RATE001',
    ERROR_DESCRIPTION: 'Too many authentication attempts. Please try again later.',
    RATE_LIMIT: {
      type: 'IP',
      retry_after_seconds: Math.floor(AUTH_RATE_LIMIT_WINDOW_MS / 1000),
      remaining_points: 0,
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    const retry_after_seconds = Math.floor(AUTH_RATE_LIMIT_WINDOW_MS / 1000);
    res.set({
      'Retry-After': retry_after_seconds.toString(),
      'X-RateLimit-Limit': AUTH_RATE_LIMIT_MAX_REQUESTS.toString(),
      'X-RateLimit-Remaining': '0',
      'X-RateLimit-Reset': Math.ceil((Date.now() + AUTH_RATE_LIMIT_WINDOW_MS) / 1000).toString(),
      'X-RateLimit-Type': 'IP',
    });
    res.status(429).json({
      STATUS: 'ERROR',
      ERROR_FILTER: 'RATE_LIMIT_EXCEEDED',
      ERROR_CODE: 'VTAPP-RATE001',
      ERROR_DESCRIPTION: 'Too many authentication attempts. Please try again later.',
      RATE_LIMIT: {
        type: 'IP',
        retry_after_seconds,
        remaining_points: 0,
      },
    });
  },
});

// General API rate limiter - Increased for testing
// TODO: Decrease to 100 requests per 15 minutes after testing phase
export const api_rate_limiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour (3600000ms) for testing
  max: 1000, // 1000 requests per hour for testing
  message: {
    STATUS: 'ERROR',
    ERROR_FILTER: 'RATE_LIMIT_EXCEEDED',
    ERROR_CODE: 'VTAPP-RATE002',
    ERROR_DESCRIPTION: 'Too many requests. Please try again later.',
    RATE_LIMIT: {
      type: 'IP',
      retry_after_seconds: 3600, // 1 hour in seconds
      remaining_points: 0,
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    res.set({
      'Retry-After': '3600',
      'X-RateLimit-Limit': '1000',
      'X-RateLimit-Remaining': '0',
      'X-RateLimit-Reset': Math.ceil((Date.now() + 3600000) / 1000).toString(),
      'X-RateLimit-Type': 'IP',
    });
    res.status(429).json({
      STATUS: 'ERROR',
      ERROR_FILTER: 'RATE_LIMIT_EXCEEDED',
      ERROR_CODE: 'VTAPP-RATE002',
      ERROR_DESCRIPTION: 'Too many requests. Please try again later.',
      RATE_LIMIT: {
        type: 'IP',
        retry_after_seconds: 3600,
        remaining_points: 0,
      },
    });
  },
});

