/**
 * Password Utility Unit Tests
 * 
 * Tests for password hashing and comparison
 */

import password_util from '../../../utils/password.util';

describe('Password Utility', () => {
  const testPassword = 'TestPassword123!';
  const differentPassword = 'DifferentPassword456!';

  describe('hash_password', () => {
    it('should hash a password', async () => {
      const hashed = await password_util.hash_password(testPassword);
      
      expect(hashed).toBeDefined();
      expect(typeof hashed).toBe('string');
      expect(hashed).not.toBe(testPassword);
      expect(hashed.length).toBeGreaterThan(0);
    });

    it('should generate different hashes for the same password', async () => {
      const hash1 = await password_util.hash_password(testPassword);
      const hash2 = await password_util.hash_password(testPassword);
      
      // Bcrypt should generate different hashes due to salt
      expect(hash1).not.toBe(hash2);
    });

    it('should hash different passwords differently', async () => {
      const hash1 = await password_util.hash_password(testPassword);
      const hash2 = await password_util.hash_password(differentPassword);
      
      expect(hash1).not.toBe(hash2);
    });

    it('should handle empty password', async () => {
      const hashed = await password_util.hash_password('');
      
      expect(hashed).toBeDefined();
      expect(typeof hashed).toBe('string');
    });
  });

  describe('compare_password', () => {
    it('should return true for matching password and hash', async () => {
      const hashed = await password_util.hash_password(testPassword);
      const isMatch = await password_util.compare_password(testPassword, hashed);
      
      expect(isMatch).toBe(true);
    });

    it('should return false for non-matching password and hash', async () => {
      const hashed = await password_util.hash_password(testPassword);
      const isMatch = await password_util.compare_password(differentPassword, hashed);
      
      expect(isMatch).toBe(false);
    });

    it('should return false for incorrect hash format', async () => {
      const invalidHash = 'not-a-valid-bcrypt-hash';
      const isMatch = await password_util.compare_password(testPassword, invalidHash);
      
      expect(isMatch).toBe(false);
    });

    it('should handle empty password comparison', async () => {
      const hashed = await password_util.hash_password('');
      const isMatch = await password_util.compare_password('', hashed);
      
      expect(isMatch).toBe(true);
    });

    it('should be case sensitive', async () => {
      const hashed = await password_util.hash_password(testPassword);
      const isMatch = await password_util.compare_password(testPassword.toLowerCase(), hashed);
      
      expect(isMatch).toBe(false);
    });
  });

  describe('Password Security', () => {
    it('should use bcrypt with appropriate rounds', async () => {
      const hashed = await password_util.hash_password(testPassword);
      
      // Bcrypt hashes start with $2a$, $2b$, or $2y$
      expect(hashed).toMatch(/^\$2[aby]\$/);
    });

    it('should produce hashes that are not reversible', async () => {
      const hashed = await password_util.hash_password(testPassword);
      
      // Hash should not contain the original password
      expect(hashed).not.toContain(testPassword);
      expect(hashed.length).toBeGreaterThan(testPassword.length);
    });
  });
});

