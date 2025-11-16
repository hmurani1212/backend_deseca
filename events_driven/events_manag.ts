import eventEmitter from '../_core_app_connectivities/emitter';
import cache_util from '../utils/cache.util';
import { Request } from 'express';

/**
 * Central Event Manager
 * 
 * Handles all emitted events throughout the application.
 * This is a centralized event handler that routes events to appropriate services.
 * 
 * Event-driven architecture pattern:
 * - Controllers emit events
 * - This manager listens and routes to appropriate handlers
 * - Services process the events
 * 
 * Security Events Handled:
 * - security:auth:register
 * - security:auth:login
 * - security:auth:logout
 * - security:auth:refresh_token
 * - security:post:create
 * - security:post:update
 * - security:post:delete
 * - security:authorization:failure
 */

/**
 * Extract request information from Express request object
 */
function extract_request_info(req: Request): any {
  return {
    ip_address: get_client_ip(req),
    user_agent: req.headers['user-agent'],
    method: req.method,
    url: req.url,
    path: req.path,
    query: req.query,
    headers: {
      'content-type': req.headers['content-type'],
      'accept': req.headers['accept'],
      'referer': req.headers['referer'],
      'origin': req.headers['origin'],
    },
    body: req.body,
  };
}

/**
 * Get client IP address from request
 */
function get_client_ip(req: Request): string | undefined {
  return (
    req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
    req.headers['x-real-ip']?.toString() ||
    req.connection?.remoteAddress ||
    req.socket?.remoteAddress ||
    req.ip
  );
}

/**
 * Save security log to Redis cache (7 days TTL, auto-delete)
 * @param eventData - Event data from controller
 * @param req - Express request object
 */
async function save_security_log(eventData: any, req: Request): Promise<void> {
  try {
    const request_info = extract_request_info(req);

    const log_data = {
      ...eventData,
      request_info,
      timestamp: new Date().toISOString(),
    };

    // Extract user_id from eventData if available
    // Try multiple sources: eventData.user_id, eventData.user_info, request body, or req.user
    let user_id = eventData?.user_id;
    if (!user_id && eventData?.user_info) {
      // If user_id not directly available, try to extract from user_info or other fields
      user_id = eventData.user_info._id || eventData.user_info.id;
    }
    if (!user_id && req.user) {
      user_id = (req as any).user?.user_id;
    }
    if (!user_id && request_info?.body?.user_id) {
      user_id = request_info.body.user_id;
    }
    // Fallback to 'unknown' if no user_id found
    if (!user_id) {
      user_id = 'unknown';
    }

    // Save to Redis cache with 7-day TTL
    await cache_util.save_security_log(user_id, log_data);
  } catch (error: any) {
    // Don't throw errors from audit logging - it should not break the main flow
    // console.error('FILE: events_driven/events_manag.ts | save_security_log | Error logging security event:', error);
  }
}

// ============================================================================
// SECURITY EVENT LISTENERS
// ============================================================================

// Listen to all security events
eventEmitter.on('security:auth:register', (eventData: any, req: Request) => {
  save_security_log(eventData, req);
});

eventEmitter.on('security:auth:login', (eventData: any, req: Request) => {
  save_security_log(eventData, req);
});

eventEmitter.on('security:auth:logout', (eventData: any, req: Request) => {
  save_security_log(eventData, req);
});

eventEmitter.on('security:auth:refresh_token', (eventData: any, req: Request) => {
  save_security_log(eventData, req);
});

eventEmitter.on('security:post:create', (eventData: any, req: Request) => {
  // console.log('This is data', eventData);
  save_security_log(eventData, req);
});

eventEmitter.on('security:post:update', (eventData: any, req: Request) => {
  save_security_log(eventData, req);
});

eventEmitter.on('security:post:delete', (eventData: any, req: Request) => {
  save_security_log(eventData, req);
});

eventEmitter.on('security:authorization:failure', (eventData: any, req: Request) => {
  save_security_log(eventData, req);
});

// ============================================================================
// GENERAL EVENT MANAGER (for future use)
// ============================================================================

/**
 * General event manager for application events
 * 
 * @param eventType - Type of event to be handled
 * @param eventData - Data associated with the event
 * @param callback - Optional callback function to return results or errors
 */
eventEmitter.on('app_events_manager', async (eventType: string, eventData: any, callback?: (error?: Error | null, result?: any) => void): Promise<any> => {
  const currentUnix = Math.floor(Date.now() / 1000);
  // console.log(`[${currentUnix}] Handling event: ${eventType}`);

  // Validate event data
  if (!eventData) {
    const error = new Error('Event data is required');
    // console.error(`[${currentUnix}] Error: ${error.message}`);
    if (callback) {
      callback!(error);
    }
    return;
  }

  try {
    let result;

    switch (eventType) {
      // Add your event handlers here
      // Example:
      // case 'handle_some_action': {
      //   result = await some_service.some_method(eventData);
      //   break;
      // }

      default: {
        const unknownError = new Error(`No handler defined for event type111: ${eventType}`);
        // console.warn(unknownError.message);
        if (callback) {
          callback!(unknownError);
        }
        return;
      }
    }

    // console.log(`[${currentUnix}] Successfully processed event: ${eventType}`);
    if (callback) {
      callback!(null, result);
    }
    return result;

  } catch (error: any) {
    // console.error(
    //   `[${currentUnix}] Error handling event type: '${eventType}':`,
    //   error.message,
    //   error.stack
    // );
    if (callback) {
      callback!(error);
    }
    return;
  }
});

// Handle uncaught errors in the event emitter
eventEmitter.on('error', (error: Error) => {
  // console.error('Event emitter error:', error);
  // Optionally send error to monitoring service
});

// console.log('FILE: events_driven/events_manag.ts | Event manager initialized successfully');
