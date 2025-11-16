/**
 * BullMQ Mock for Testing
 * 
 * Mocks BullMQ queues and workers for unit tests
 */

export const mockQueue = {
  add: jest.fn(),
  addBulk: jest.fn(),
  getJobs: jest.fn(),
  getJob: jest.fn(),
  remove: jest.fn(),
  clean: jest.fn(),
  pause: jest.fn(),
  resume: jest.fn(),
  close: jest.fn(),
  on: jest.fn(),
  off: jest.fn(),
};

export const mockWorker = {
  on: jest.fn(),
  off: jest.fn(),
  close: jest.fn(),
};

// Reset all mocks
export const resetBullMQMock = (): void => {
  Object.values(mockQueue).forEach((mockFn: any) => {
    if (jest.isMockFunction(mockFn)) {
      mockFn.mockReset();
    }
  });
  
  Object.values(mockWorker).forEach((mockFn: any) => {
    if (jest.isMockFunction(mockFn)) {
      mockFn.mockReset();
    }
  });
};

