import jwt, { SignOptions } from 'jsonwebtoken';

interface ITokenPayload {
  user_id: string;
  email: string;
  role: string;
}

class jwt_util {
  private readonly ACCESS_TOKEN_SECRET: string;
  private readonly REFRESH_TOKEN_SECRET: string;
  private readonly ACCESS_TOKEN_EXPIRES_IN: string;
  private readonly REFRESH_TOKEN_EXPIRES_IN: string;

  constructor() {
    this.ACCESS_TOKEN_SECRET = process.env.JWT_ACCESS_SECRET || 'social_media_analytics';
    this.REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET || 'social_media_analytics';
    this.ACCESS_TOKEN_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
    this.REFRESH_TOKEN_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
  }

  generate_access_token(payload: ITokenPayload): string {
    try {
      // console.log('FILE: jwt.util.ts | generate_access_token | Generating access token');
      return jwt.sign(payload, this.ACCESS_TOKEN_SECRET, {
        expiresIn: this.ACCESS_TOKEN_EXPIRES_IN,
      } as SignOptions);
    } catch (error: any) {
      // console.error('FILE: jwt.util.ts | generate_access_token | Error:', error);
      throw error;
    }
  }

  generate_refresh_token(payload: ITokenPayload): string {
    try {
      // console.log('FILE: jwt.util.ts | generate_refresh_token | Generating refresh token');
      return jwt.sign(payload, this.REFRESH_TOKEN_SECRET, {
        expiresIn: this.REFRESH_TOKEN_EXPIRES_IN,
      } as SignOptions);
    } catch (error: any) {
      // console.error('FILE: jwt.util.ts | generate_refresh_token | Error:', error);
      throw error;
    }
  }

  verify_access_token(token: string): ITokenPayload {
    try {
      // console.log('FILE: jwt.util.ts | verify_access_token | Verifying access token');
      return jwt.verify(token, this.ACCESS_TOKEN_SECRET) as ITokenPayload;
    } catch (error: any) {
      // console.error('FILE: jwt.util.ts | verify_access_token | Error:', error);
      throw error;
    }
  }

  verify_refresh_token(token: string): ITokenPayload {
    try {
      // console.log('FILE: jwt.util.ts | verify_refresh_token | Verifying refresh token');
      return jwt.verify(token, this.REFRESH_TOKEN_SECRET) as ITokenPayload;
    } catch (error: any) {
      // console.error('FILE: jwt.util.ts | verify_refresh_token | Error:', error);
      throw error;
    }
  }

  decode_token(token: string): ITokenPayload | null {
    try {
      // console.log('FILE: jwt.util.ts | decode_token | Decoding token');
      return jwt.decode(token) as ITokenPayload;
    } catch (error: any) {
      // console.error('FILE: jwt.util.ts | decode_token | Error:', error);
      return null;
    }
  }
}

export default new jwt_util();

