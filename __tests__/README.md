# Testing Documentation

This directory contains all test files for the Social Media Analytics Platform.

## Test Structure

```
__tests__/
├── unit/                    # Unit tests (pure functions, utilities)
│   └── utils/
│       ├── jwt.util.test.ts
│       └── password.util.test.ts
├── integration/             # Integration tests (API endpoints)
│   └── api/
│       └── auth.test.ts
└── helpers/                 # Test utilities and helpers
    ├── test-db.setup.ts     # Database setup/teardown
    ├── test-app.setup.ts    # Express app setup
    ├── mocks/               # Mock implementations
    │   ├── redis.mock.ts
    │   └── bullmq.mock.ts
    └── fixtures/            # Test data fixtures
        └── test-data.ts
```

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm test -- --watch
```

### Run specific test file
```bash
npm test -- jwt.util.test.ts
```

### Run tests with coverage
```bash
npm test -- --coverage
```

### Run tests in verbose mode
```bash
npm test -- --verbose
```

## Test Types

### Unit Tests
- Test individual functions and utilities in isolation
- Located in `__tests__/unit/`
- Examples: JWT utilities, password hashing, cache utilities

### Integration Tests
- Test API endpoints end-to-end
- Located in `__tests__/integration/`
- Examples: Authentication endpoints, Post endpoints

## Test Database

Tests use `mongodb-memory-server` for isolated testing:
- In-memory MongoDB instance
- No need for external database
- Automatically cleaned between tests

## Writing New Tests

### Unit Test Example
```typescript
import myUtil from '../../utils/my.util';

describe('My Utility', () => {
  it('should do something', () => {
    const result = myUtil.doSomething();
    expect(result).toBe(expected);
  });
});
```

### Integration Test Example
```typescript
import request from 'supertest';
import { createTestApp } from '../../helpers/test-app.setup';
import { connectTestDB, disconnectTestDB, clearTestDB } from '../../helpers/test-db.setup';

const app = createTestApp();

describe('My API', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  it('should handle request', async () => {
    const response = await request(app)
      .get('/api/endpoint')
      .expect(200);
    
    expect(response.body.STATUS).toBe('SUCCESSFUL');
  });
});
```

## Coverage Goals

- **Target**: >50% code coverage
- **Utils**: 90%+
- **Services**: 70%+
- **Controllers**: 60%+
- **Middlewares**: 80%+

## Notes

- Tests run in isolated environment
- No external dependencies required
- All mocks are provided in `helpers/mocks/`
- Test data fixtures in `helpers/fixtures/`

