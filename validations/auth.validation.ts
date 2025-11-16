import Joi from 'joi';
import { Request, Response, NextFunction } from 'express';

class auth_validation {
  validate_register = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const schema = Joi.object({
        email: Joi.string().email().required().messages({
          'string.email': 'Invalid email format',
          'any.required': 'Email is required',
        }),
        password: Joi.string().min(6).required().messages({
          'string.min': 'Password must be at least 6 characters',
          'any.required': 'Password is required',
        }),
        name: Joi.string().min(2).max(100).required().messages({
          'string.min': 'Name must be at least 2 characters',
          'string.max': 'Name must not exceed 100 characters',
          'any.required': 'Name is required',
        }),
        role: Joi.string().valid('admin', 'user').optional(),
      });

      const { error } = schema.validate(req.body);
      if (error) {
        res.status(400).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-VAL001',
          ERROR_DESCRIPTION: error.details[0].message,
        });
        return;
      }

      next();
    } catch (error: any) {
      // console.error('FILE: auth.validation.ts | validate_register | Error:', error);
      res.status(500).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-VAL002',
        ERROR_DESCRIPTION: 'Validation error',
      });
      return;
    }
  };

  validate_login = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const schema = Joi.object({
        email: Joi.string().email().required().messages({
          'string.email': 'Invalid email format',
          'any.required': 'Email is required',
        }),
        password: Joi.string().required().messages({
          'any.required': 'Password is required',
        }),
      });

      const { error } = schema.validate(req.body);
      if (error) {
        res.status(400).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-VAL003',
          ERROR_DESCRIPTION: error.details[0].message,
        });
        return;
      }

      next();
    } catch (error: any) {
      // console.error('FILE: auth.validation.ts | validate_login | Error:', error);
      res.status(500).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-VAL004',
        ERROR_DESCRIPTION: 'Validation error',
      });
      return;
    }
  };

  validate_refresh = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const schema = Joi.object({
        user_id: Joi.string().required().messages({
          'any.required': 'User ID is required',
        }),
      });

      const { error } = schema.validate(req.body);
      if (error) {
        res.status(400).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-VAL005',
          ERROR_DESCRIPTION: error.details[0].message,
        });
        return;
      }

      next();
    } catch (error: any) {
      // console.error('FILE: auth.validation.ts | validate_refresh | Error:', error);
      res.status(500).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-VAL006',
        ERROR_DESCRIPTION: 'Validation error',
      });
      return;
    }
  };
}

export default new auth_validation();

