import Joi from 'joi';
import { Request, Response, NextFunction } from 'express';

class analytics_validation {
  validate_trends_query = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const schema = Joi.object({
        period: Joi.string().pattern(/^\d+d$/).optional().messages({
          'string.pattern.base': 'Period must be in format: 7d, 30d, 90d, etc.',
        }),
        granularity: Joi.string().valid('hourly', 'daily', 'weekly').optional(),
        metric: Joi.string().valid('engagement', 'impressions', 'clicks').optional(),
      });

      const { error } = schema.validate(req.query);
      if (error) {
        res.status(400).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-VAL013',
          ERROR_DESCRIPTION: error.details[0].message,
        });
        return;
      }

      next();
    } catch (error: any) {
      // console.error('FILE: analytics.validation.ts | validate_trends_query | Error:', error);
      res.status(500).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-VAL014',
        ERROR_DESCRIPTION: 'Validation error',
      });
      return;
    }
  };

  validate_performance_comparison_query = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const schema = Joi.object({
        start_date: Joi.date().iso().optional(),
        end_date: Joi.date().iso().optional(),
        limit: Joi.number().integer().min(1).max(50).optional(),
      });

      const { error } = schema.validate(req.query);
      if (error) {
        res.status(400).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-VAL015',
          ERROR_DESCRIPTION: error.details[0].message,
        });
        return;
      }

      next();
    } catch (error: any) {
      // console.error('FILE: analytics.validation.ts | validate_performance_comparison_query | Error:', error);
      res.status(500).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-VAL016',
        ERROR_DESCRIPTION: 'Validation error',
      });
      return;
    }
  };
}

export default new analytics_validation();

