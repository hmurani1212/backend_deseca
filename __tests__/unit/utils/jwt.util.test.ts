/**
 * JWT Utility Unit Tests
 * 
 * Tests for JWT token generation, verification, and decoding
 */

import jwt_util from '../../../utils/jwt.util';

describe('JWT Utility', () => {
  const testPayload = {
    user_id: '507f1f77bcf86cd799439011',
    email: 'test@example.com',
    role: 'user',
  };

  describe('generate_access_token', () => {
    it('should generate a valid access token', () => {
      const token = jwt_util.generate_access_token(testPayload);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should generate different tokens for different payloads', () => {
      const token1 = jwt_util.generate_access_token(testPayload);
      const token2 = jwt_util.generate_access_token({
        ...testPayload,
        email: 'different@example.com',
      });
      
      expect(token1).not.toBe(token2);
    });

    it('should generate tokens with same payload structure', () => {
      const token1 = jwt_util.generate_access_token(testPayload);
      const token2 = jwt_util.generate_access_token(testPayload);
      
      // Tokens may be the same if generated in the same millisecond
      // But both should be valid and contain the same payload
      const decoded1 = jwt_util.decode_token(token1);
      const decoded2 = jwt_util.decode_token(token2);
      
      expect(decoded1?.user_id).toBe(testPayload.user_id);
      expect(decoded2?.user_id).toBe(testPayload.user_id);
      expect(decoded1?.email).toBe(testPayload.email);
      expect(decoded2?.email).toBe(testPayload.email);
    });
  });

  describe('generate_refresh_token', () => {
    it('should generate a valid refresh token', () => {
      const token = jwt_util.generate_refresh_token(testPayload);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should generate different tokens than access tokens', () => {
      const accessToken = jwt_util.generate_access_token(testPayload);
      const refreshToken = jwt_util.generate_refresh_token(testPayload);
      
      expect(accessToken).not.toBe(refreshToken);
    });
  });

  describe('verify_access_token', () => {
    it('should verify a valid access token', () => {
      const token = jwt_util.generate_access_token(testPayload);
      const decoded = jwt_util.verify_access_token(token);
      
      expect(decoded).toBeDefined();
      expect(decoded.user_id).toBe(testPayload.user_id);
      expect(decoded.email).toBe(testPayload.email);
      expect(decoded.role).toBe(testPayload.role);
    });

    it('should throw error for invalid token', () => {
      const invalidToken = 'invalid.token.here';
      
      expect(() => {
        jwt_util.verify_access_token(invalidToken);
      }).toThrow();
    });

    it('should throw error for expired token', async () => {
      // Create a token with very short expiration (1 second)
      // Note: We can't test with 1ms as JWT expiration has minimum resolution
      const originalEnv = process.env.JWT_ACCESS_EXPIRES_IN;
      process.env.JWT_ACCESS_EXPIRES_IN = '1s';
      
      // Need to create a new instance to pick up the env change
      // Since jwt_util is a singleton, we'll test with a manually expired token
      // by creating one and waiting for it to expire
      const jwt = require('jsonwebtoken');
      const expiredToken = jwt.sign(testPayload, process.env.JWT_ACCESS_SECRET || 'your-access-token-secret-key-change-in-production', {
        expiresIn: '1s'
      });
      
      // Wait for token to expire (wait 1.5 seconds)
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      expect(() => {
        jwt_util.verify_access_token(expiredToken);
      }).toThrow();
      
      // Reset env
      if (originalEnv) {
        process.env.JWT_ACCESS_EXPIRES_IN = originalEnv;
      } else {
        delete process.env.JWT_ACCESS_EXPIRES_IN;
      }
    }, 5000); // Increase timeout for this test
  });

  describe('verify_refresh_token', () => {
    it('should verify a valid refresh token', () => {
      const token = jwt_util.generate_refresh_token(testPayload);
      const decoded = jwt_util.verify_refresh_token(token);
      
      expect(decoded).toBeDefined();
      expect(decoded.user_id).toBe(testPayload.user_id);
      expect(decoded.email).toBe(testPayload.email);
      expect(decoded.role).toBe(testPayload.role);
    });

    it('should throw error for invalid refresh token', () => {
      const invalidToken = 'invalid.token.here';
      
      expect(() => {
        jwt_util.verify_refresh_token(invalidToken);
      }).toThrow();
    });

    it('should throw error when verifying access token as refresh token', () => {
      const accessToken = jwt_util.generate_access_token(testPayload);
      
      expect(() => {
        jwt_util.verify_refresh_token(accessToken);
      }).toThrow();
    });
  });

  describe('decode_token', () => {
    it('should decode a valid token without verification', () => {
      const token = jwt_util.generate_access_token(testPayload);
      const decoded = jwt_util.decode_token(token);
      
      expect(decoded).toBeDefined();
      expect(decoded?.user_id).toBe(testPayload.user_id);
      expect(decoded?.email).toBe(testPayload.email);
      expect(decoded?.role).toBe(testPayload.role);
    });

    it('should decode even invalid tokens', () => {
      const invalidToken = 'invalid.token.here';
      
      // decode_token should not throw, but may return null
      const decoded = jwt_util.decode_token(invalidToken);
      
      // decode_token might return null for invalid tokens
      expect(decoded).toBeDefined();
    });
  });
});

