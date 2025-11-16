/**
 * Redis Mock for Testing
 * 
 * Mocks Redis client for unit tests
 * Prevents actual Redis connections during testing
 */

export const mockRedisClient = {
  get: jest.fn(),
  set: jest.fn(),
  setex: jest.fn(),
  del: jest.fn(),
  keys: jest.fn(),
  expire: jest.fn(),
  zadd: jest.fn(),
  zrange: jest.fn(),
  zrangebyscore: jest.fn(),
  zrevrangebyscore: jest.fn(),
  on: jest.fn(),
  connect: jest.fn(),
  disconnect: jest.fn(),
  quit: jest.fn(),
};

// Reset all mocks
export const resetRedisMock = (): void => {
  Object.values(mockRedisClient).forEach((mockFn: any) => {
    if (jest.isMockFunction(mockFn)) {
      mockFn.mockReset();
    }
  });
};

