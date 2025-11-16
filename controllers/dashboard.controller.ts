import { Request, Response } from 'express';
import dashboard_service from '../services/dashboard.service';

class dashboard_controller {
  async get_overview(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: dashboard.controller.ts | get_overview | Get dashboard overview request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-DASH001',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      // Log user information for debugging
      // console.log(`FILE: dashboard.controller.ts | get_overview | User ID from token: ${req.user.user_id}, Role: ${req.user.role}, Email: ${req.user.email}`);

      const overview = await dashboard_service.get_dashboard_overview(
        req.user.user_id,
        req.user.role
      );
      
      // console.log(`FILE: dashboard.controller.ts | get_overview | Dashboard overview retrieved successfully for user ${req.user.user_id}`);

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: overview,
      });
    } catch (error: any) {
      // console.error('FILE: dashboard.controller.ts | get_overview | Error:', error);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-DASH002',
        ERROR_DESCRIPTION: error.message || 'Failed to get dashboard overview',
      });
    }
  }
}

export default new dashboard_controller();

