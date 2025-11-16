import Joi from 'joi';
import { Request, Response, NextFunction } from 'express';

class post_validation {
  validate_create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const schema = Joi.object({
        content: Joi.string().max(1000).required().messages({
          'string.max': 'Content must not exceed 1000 characters',
          'any.required': 'Content is required',
        }),
        platform: Joi.string().valid('twitter', 'facebook', 'instagram', 'linkedin').required().messages({
          'any.only': 'Platform must be one of: twitter, facebook, instagram, linkedin',
          'any.required': 'Platform is required',
        }),
        scheduled_at: Joi.date().iso().required().messages({
          'date.base': 'Scheduled date must be a valid date',
          'any.required': 'Scheduled date is required',
        }),
        status: Joi.string().valid('draft', 'scheduled', 'published', 'failed').optional(),
      });

      const { error } = schema.validate(req.body);
      if (error) {
        res.status(400).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-VAL007',
          ERROR_DESCRIPTION: error.details[0].message,
        });
        return;
      }

      next();
    } catch (error: any) {
      // console.error('FILE: post.validation.ts | validate_create | Error:', error);
      res.status(500).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-VAL008',
        ERROR_DESCRIPTION: 'Validation error',
      });
      return;
    }
  };

  validate_update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const schema = Joi.object({
        content: Joi.string().max(1000).optional().messages({
          'string.max': 'Content must not exceed 1000 characters',
        }),
        platform: Joi.string().valid('twitter', 'facebook', 'instagram', 'linkedin').optional().messages({
          'any.only': 'Platform must be one of: twitter, facebook, instagram, linkedin',
        }),
        scheduled_at: Joi.date().iso().optional().messages({
          'date.base': 'Scheduled date must be a valid date',
        }),
        status: Joi.string().valid('draft', 'scheduled', 'published', 'failed').optional(),
      }).min(1).messages({
        'object.min': 'At least one field must be provided for update',
      });

      const { error } = schema.validate(req.body);
      if (error) {
        res.status(400).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-VAL009',
          ERROR_DESCRIPTION: error.details[0].message,
        });
        return;
      }

      next();
    } catch (error: any) {
      // console.error('FILE: post.validation.ts | validate_update | Error:', error);
      res.status(500).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-VAL010',
        ERROR_DESCRIPTION: 'Validation error',
      });
      return;
    }
  };

  validate_query_params = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const schema = Joi.object({
        page: Joi.number().integer().min(1).optional(),
        limit: Joi.number().integer().min(1).max(100).optional(),
        cursor: Joi.string().optional().messages({
          'string.base': 'Cursor must be a valid string',
        }),
        pagination_type: Joi.string().valid('offset', 'cursor').optional().messages({
          'any.only': 'Pagination type must be either "offset" or "cursor"',
        }),
        status: Joi.string().valid('draft', 'scheduled', 'published', 'failed').optional(),
        platform: Joi.string().valid('twitter', 'facebook', 'instagram', 'linkedin').optional(),
        start_date: Joi.date().iso().optional(),
        end_date: Joi.date().iso().optional(),
        search: Joi.string().max(200).optional(),
        sort: Joi.string().pattern(/^-?[a-zA-Z_]+$/).optional().messages({
          'string.pattern.base': 'Sort must be in format: field_name or -field_name',
        }),
      });

      const { error } = schema.validate(req.query);
      if (error) {
        res.status(400).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-VAL011',
          ERROR_DESCRIPTION: error.details[0].message,
        });
        return;
      }

      next();
    } catch (error: any) {
      // console.error('FILE: post.validation.ts | validate_query_params | Error:', error);
      res.status(500).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-VAL012',
        ERROR_DESCRIPTION: 'Validation error',
      });
      return;
    }
  };
}

export default new post_validation();

