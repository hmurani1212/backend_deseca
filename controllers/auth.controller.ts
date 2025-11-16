import { Request, Response } from 'express';
import auth_service from '../services/auth.service';
import jwt_util from '../utils/jwt.util';
import eventEmitter from '../_core_app_connectivities/emitter';

class auth_controller {

  // controller functions to register the user 
  async register(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: auth.controller.ts | register | Registration request received');
      const {email,password,name,role}=req.body;
      const result=await auth_service.register_user({
        email,
        password,
        name,
        role,
      });

      // Emit event: successful registration
      eventEmitter.emit('security:auth:register', {
        action: 'register',
        status: 'success',
        user_id: result.user._id,
        user_info: {
          email: result.user.email,
          name: result.user.name,
          role: result.user.role,
        },
      }, req);

      res.status(201).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: result,
      });
    } catch(error: any) {
      // console.error('FILE: auth.controller.ts | register | Error:',error);

      // Emit event: failed registration
      eventEmitter.emit('security:auth:register', {
        action: 'register',
        status: 'failure',
        user_id: undefined,
        error_message: error.message,
        metadata: {email: req.body.email},
      }, req);

      if(error.message==='User with this email already exists') {
        res.status(409).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-AUTH008',
          ERROR_DESCRIPTION: error.message,
        });
        return;
      }

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-AUTH009',
        ERROR_DESCRIPTION: error.message||'Registration failed',
      });
    }
  }

  async login(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: auth.controller.ts | login | Login request received');

      const {email,password}=req.body;

      const result=await auth_service.login_user({
        email,
        password,
      });

      // Emit event: successful login
      eventEmitter.emit('security:auth:login', {
        action: 'login',
        status: 'success',
        user_id: result.user._id,
        user_info: {
          email: result.user.email,
          name: result.user.name,
          role: result.user.role,
        },
        metadata: {email},
      }, req);

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: result,
      });
    } catch(error: any) {
      // console.error('FILE: auth.controller.ts | login | Error:',error);

      // Emit event: failed login attempt
      eventEmitter.emit('security:auth:login', {
        action: 'login',
        status: 'failure',
        user_id: undefined,
        error_message: error.message,
        metadata: {email: req.body.email},
      }, req);

      if(error.message==='Invalid email or password') {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-AUTH010',
          ERROR_DESCRIPTION: error.message,
        });
        return;
      }

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-AUTH011',
        ERROR_DESCRIPTION: error.message||'Login failed',
      });
    }
  }

  async refresh(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: auth.controller.ts | refresh | Refresh token request received');

      const {user_id}=req.body;

      if (!user_id) {
        res.status(400).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-AUTH012',
          ERROR_DESCRIPTION: 'User ID is required',
        });
        return;
      }

      const result=await auth_service.refresh_access_token(user_id);

      // Emit event: successful token refresh
      eventEmitter.emit('security:auth:refresh_token', {
        action: 'refresh_token',
        status: 'success',
        user_id,
      }, req);

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: result,
      });
    } catch(error: any) {
      // console.error('FILE: auth.controller.ts | refresh | Error:',error);

      // Emit event: failed token refresh
      const user_id = req.body?.user_id;
      eventEmitter.emit('security:auth:refresh_token', {
        action: 'refresh_token',
        status: 'failure',
        user_id: user_id || undefined,
        error_message: error.message,
      }, req);

      res.status(401).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'USER_END_VIOLATION',
        ERROR_CODE: 'VTAPP-AUTH012',
        ERROR_DESCRIPTION: error.message||'Invalid refresh token',
      });
    }
  }

  async logout(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: auth.controller.ts | logout | Logout request received');

      if(!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-AUTH013',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      await auth_service.logout_user(req.user.user_id);

      // Emit event: successful logout
      eventEmitter.emit('security:auth:logout', {
        action: 'logout',
        status: 'success',
        user_id: req.user.user_id,
        user_info: {
          email: req.user.email,
          role: req.user.role,
        },
      }, req);

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: {message: 'Logged out successfully'},
      });
    } catch(error: any) {
      // console.error('FILE: auth.controller.ts | logout | Error:',error);

      // Emit event: failed logout
      eventEmitter.emit('security:auth:logout', {
        action: 'logout',
        status: 'failure',
        user_id: req.user?.user_id,
        error_message: error.message,
      }, req);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-AUTH014',
        ERROR_DESCRIPTION: error.message||'Logout failed',
      });
    }
  };


}

export default new auth_controller();

