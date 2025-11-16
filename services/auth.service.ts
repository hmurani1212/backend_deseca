import { IUser, user_model } from '../models/user.model';
import password_util from '../utils/password.util';
import jwt_util from '../utils/jwt.util';
import mongoose from 'mongoose';

// Import ITokenPayload type from jwt.util (need to check if it's exported)
interface ITokenPayload {
  user_id: string;
  email: string;
  role: string;
}

interface IRegisterData {
  email: string;
  password: string;
  name: string;
  role?: 'admin' | 'user';
}

interface ILoginData {
  email: string;
  password: string;
}

interface IAuthResponse {
  user: {
    _id: string;
    email: string;
    name: string;
    role: string;
  };
  access_token: string;
  refresh_token: string;
}

class auth_service {
  constructor() {
    // console.log('FILE: auth.service.ts | constructor | Service initialized');
  }

  async register_user(register_data: IRegisterData): Promise<IAuthResponse> {
    try {
      // console.log('FILE: auth.service.ts | register_user | Registering new user');

      // Check if user already exists
      const existing_user = await user_model.findOne({ email: register_data.email.toLowerCase() }).lean();
      if (existing_user) {
        throw new Error('User with this email already exists');
      }

      // Hash password
      const hashed_password = await password_util.hash_password(register_data.password);

      // Create user
      const new_user = new user_model({
        email: register_data.email.toLowerCase(),
        password: hashed_password,
        name: register_data.name,
        role: register_data.role || 'user',
      });
      await new_user.save();

      // Generate tokens
      const access_token = jwt_util.generate_access_token({
        user_id: new_user._id.toString(),
        email: new_user.email,
        role: new_user.role,
      });

      const refresh_token = jwt_util.generate_refresh_token({
        user_id: new_user._id.toString(),
        email: new_user.email,
        role: new_user.role,
      });

      // Save refresh token
      await user_model.findByIdAndUpdate(new_user._id, {
        refresh_token: refresh_token,
        updated_at: new Date(),
      });
      return {
        user: {
          _id: new_user._id.toString(),
          email: new_user.email,
          name: new_user.name,
          role: new_user.role,
        },
        access_token,
        refresh_token,
      };
    } catch (error: any) {
      // console.error('FILE: auth.service.ts | register_user | Error:', error);
      throw error;
    }
  }

  async login_user(login_data: ILoginData): Promise<IAuthResponse> {
    try {
      // console.log('FILE: auth.service.ts | login_user | Logging in user');

      // Get user by email
      const user = await user_model.findOne({ email: login_data.email.toLowerCase() }).lean();
      if (!user) {
        throw new Error('Invalid email or password');
      }

      // Verify password
      const is_password_valid = await password_util.compare_password(login_data.password, user.password);
      if (!is_password_valid) {
        throw new Error('Invalid email or password');
      }

      // Generate tokens
      const access_token = jwt_util.generate_access_token({
        user_id: user._id.toString(),
        email: user.email,
        role: user.role,
      });

      const refresh_token = jwt_util.generate_refresh_token({
        user_id: user._id.toString(),
        email: user.email,
        role: user.role,
      });

      // Save refresh token
      await user_model.findByIdAndUpdate(user._id, {
        refresh_token: refresh_token,
        updated_at: new Date(),
      });

      return {
        user: {
          _id: user._id.toString(),
          email: user.email,
          name: user.name,
          role: user.role,
        },
        access_token,
        refresh_token,
      };
    } catch (error: any) {
      // console.error('FILE: auth.service.ts | login_user | Error:', error);
      throw error;
    }
  }

  async refresh_access_token(user_id: string): Promise<{ access_token: string }> {
    try {
      // console.log(`FILE: auth.service.ts | refresh_access_token | Refreshing access token for user: ${user_id}`);

      if (!user_id) {
        throw new Error('User ID is required');
      }

      // Step 1: Find user by user_id
      const user = await user_model.findById(user_id).lean();
      if (!user) {
        // console.error(`FILE: auth.service.ts | refresh_access_token | User not found with user_id: ${user_id}`);
        throw new Error('User not found');
      }

      // Step 2: Get refresh_token from database
      if (!user.refresh_token) {
        // console.error(`FILE: auth.service.ts | refresh_access_token | No refresh token stored for user: ${user_id}`);
        throw new Error('No refresh token found. Please login again.');
      }

      const refresh_token = user.refresh_token;

      // Step 3: Verify refresh token JWT signature and expiration
      let decoded: ITokenPayload;
      try {
        decoded = jwt_util.verify_refresh_token(refresh_token);
        // console.log(`FILE: auth.service.ts | refresh_access_token | Token verified for user: ${decoded.user_id}`);
      } catch (jwt_error: any) {
        // console.error('FILE: auth.service.ts | refresh_access_token | JWT verification failed:', jwt_error.message);
        // Provide more specific error messages
        if (jwt_error.name === 'TokenExpiredError') {
          throw new Error('Refresh token has expired. Please login again.');
        } else if (jwt_error.name === 'JsonWebTokenError') {
          throw new Error('Invalid refresh token signature');
        } else if (jwt_error.name === 'NotBeforeError') {
          throw new Error('Refresh token not yet active');
        } else {
          throw new Error(`Token verification failed: ${jwt_error.message}`);
        }
      }

      // Step 4: Verify the user_id in token matches the requested user_id
      if (decoded.user_id !== user_id) {
        // console.error(`FILE: auth.service.ts | refresh_access_token | User ID mismatch - token: ${decoded.user_id}, requested: ${user_id}`);
        throw new Error('Invalid refresh token - user ID mismatch');
      }

      // Step 5: Generate new access token (15 minutes expiration)
      const access_token = jwt_util.generate_access_token({
        user_id: user._id.toString(),
        email: user.email,
        role: user.role,
      });

      // console.log(`FILE: auth.service.ts | refresh_access_token | New access token generated for user: ${user._id.toString()}`);

      return { access_token };
    } catch (error: any) {
      // console.error('FILE: auth.service.ts | refresh_access_token | Error:', error);
      throw error;
    }
  }

  async logout_user(user_id: string): Promise<void> {
    try {
      // console.log(`FILE: auth.service.ts | logout_user | Logging out user: ${user_id}`);
      await user_model.findByIdAndUpdate(user_id, {
        refresh_token: null,
        updated_at: new Date(),
      });
    } catch (error: any) {
      // console.error('FILE: auth.service.ts | logout_user | Error:', error);
      throw error;
    }
  }

  async get_user_by_id(user_id: string): Promise<IUser | null> {
    try {
      // console.log(`FILE: auth.service.ts | get_user_by_id | Getting user: ${user_id}`);
      return await user_model.findById(user_id).lean() as IUser | null;
    } catch (error: any) {
      // console.error('FILE: auth.service.ts | get_user_by_id | Error:', error);
      throw error;
    }
  }
}

export default new auth_service();

