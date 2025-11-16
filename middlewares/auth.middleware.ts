import { Request, Response, NextFunction } from 'express';
import jwt_util from '../utils/jwt.util';
import auth_service from '../services/auth.service';

class auth_middleware {
  authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // console.log('FILE: auth.middleware.ts | authenticate | Authenticating request');

      const auth_header = req.headers.authorization;
      if (!auth_header || !auth_header.startsWith('Bearer ')) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-AUTH001',
          ERROR_DESCRIPTION: 'Authentication token is required',
        });
        return;
      }

      const token = auth_header.substring(7); // Remove 'Bearer ' prefix

      try {
        const decoded = jwt_util.verify_access_token(token);
        
        // Verify user still exists
        const user = await auth_service.get_user_by_id(decoded.user_id);
        if (!user) {
          res.status(401).json({
            STATUS: 'ERROR',
            ERROR_FILTER: 'USER_END_VIOLATION',
            ERROR_CODE: 'VTAPP-AUTH002',
            ERROR_DESCRIPTION: 'User not found',
          });
          return;
        }

        // Attach user info to request
        req.user = {
          user_id: decoded.user_id,
          email: decoded.email,
          role: decoded.role,
        };

        next();
      } catch (error: any) {
        // console.error('FILE: auth.middleware.ts | authenticate | Token verification error:', error);
        
        // If token is expired, try to refresh it automatically
        if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
          try {
            // Get refresh token from request body or header
            const refresh_token = req.body?.refresh_token || req.headers['x-refresh-token'] as string;
            
            if (refresh_token) {
              // console.log('FILE: auth.middleware.ts | authenticate | Attempting automatic token refresh');
              
              // Try to refresh the token
              const refresh_result = await auth_service.refresh_access_token(refresh_token);
              
              if (refresh_result && refresh_result.access_token) {
                // Decode the new token to get user info
                const new_decoded = jwt_util.verify_access_token(refresh_result.access_token);
                
                // Verify user still exists
                const user = await auth_service.get_user_by_id(new_decoded.user_id);
                if (!user) {
                  res.status(401).json({
                    STATUS: 'ERROR',
                    ERROR_FILTER: 'USER_END_VIOLATION',
                    ERROR_CODE: 'VTAPP-AUTH002',
                    ERROR_DESCRIPTION: 'User not found',
                  });
                  return;
                }

                // Attach user info and new token to request
                req.user = {
                  user_id: new_decoded.user_id,
                  email: new_decoded.email,
                  role: new_decoded.role,
                };
                req.newAccessToken = refresh_result.access_token;

                // Set new access token in response header
                res.setHeader('X-New-Access-Token', refresh_result.access_token);
                
                // console.log('FILE: auth.middleware.ts | authenticate | Token refreshed successfully');
                next();
                return;
              }
            }
          } catch (refresh_error: any) {
            // console.error('FILE: auth.middleware.ts | authenticate | Token refresh failed:', refresh_error);
            // Continue to return 401 error below
          }
        }
        
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-AUTH003',
          ERROR_DESCRIPTION: 'Invalid or expired token',
        });
        return;
      }
    } catch (error: any) {
      // console.error('FILE: auth.middleware.ts | authenticate | Error:', error);
      res.status(500).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-AUTH004',
        ERROR_DESCRIPTION: 'Authentication error',
      });
      return;
    }
  };

  authorize_admin = (req: Request, res: Response, next: NextFunction): void => {
    try {
      // console.log('FILE: auth.middleware.ts | authorize_admin | Checking admin authorization');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-AUTH005',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      if (req.user.role !== 'admin') {
        res.status(403).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-AUTH006',
          ERROR_DESCRIPTION: 'Admin access required',
        });
        return;
      }

      next();
    } catch (error: any) {
      // console.error('FILE: auth.middleware.ts | authorize_admin | Error:', error);
      res.status(500).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-AUTH007',
        ERROR_DESCRIPTION: 'Authorization error',
      });
      return;
    }
  };
}

export default new auth_middleware();

