import swaggerJsdoc from 'swagger-jsdoc';

const swagger_options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Social Media Analytics Platform API',
      version: '1.0.0',
      description: 'API documentation for Social Media Analytics Platform - Senior Level Technical Assessment',
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: `https://backenddeseca-production.up.railway.app/`,
        description: 'Production server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter JWT token',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            STATUS: {
              type: 'string',
              example: 'ERROR',
            },
            ERROR_CODE: {
              type: 'string',
              example: 'VTAPP-400001',
            },
            ERROR_FILTER: {
              type: 'string',
              example: 'VALIDATION_ERROR',
            },
            ERROR_DESCRIPTION: {
              type: 'string',
              example: 'Invalid input data',
            },
          },
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            STATUS: {
              type: 'string',
              example: 'SUCCESSFUL',
            },
            ERROR_CODE: {
              type: 'string',
              example: '',
            },
            ERROR_FILTER: {
              type: 'string',
              example: '',
            },
            ERROR_DESCRIPTION: {
              type: 'string',
              example: '',
            },
            DB_DATA: {
              type: 'object',
            },
          },
        },
        RegisterRequest: {
          type: 'object',
          required: ['email', 'password', 'name'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com',
            },
            password: {
              type: 'string',
              minLength: 6,
              example: 'password123',
            },
            name: {
              type: 'string',
              example: 'John Doe',
            },
            role: {
              type: 'string',
              enum: ['admin', 'user'],
              default: 'user',
              example: 'user',
            },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com',
            },
            password: {
              type: 'string',
              example: 'password123',
            },
          },
        },
        RefreshTokenRequest: {
          type: 'object',
          required: ['refresh_token'],
          properties: {
            refresh_token: {
              type: 'string',
              example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
            },
          },
        },
        Post: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '507f1f77bcf86cd799439011',
            },
            user_id: {
              type: 'string',
              example: '507f1f77bcf86cd799439011',
            },
            content: {
              type: 'string',
              maxLength: 1000,
              example: 'This is a sample post content #hashtag',
            },
            platform: {
              type: 'string',
              enum: ['twitter', 'facebook', 'instagram', 'linkedin'],
              example: 'twitter',
            },
            scheduled_at: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-01T10:00:00Z',
            },
            published_at: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-01T10:00:00Z',
            },
            status: {
              type: 'string',
              enum: ['draft', 'scheduled', 'published', 'failed'],
              example: 'published',
            },
            metadata: {
              type: 'object',
              properties: {
                hashtags: {
                  type: 'array',
                  items: {
                    type: 'string',
                  },
                  example: ['#hashtag', '#example'],
                },
                word_count: {
                  type: 'number',
                  example: 10,
                },
              },
            },
            created_at: {
              type: 'string',
              format: 'date-time',
            },
            updated_at: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        CreatePostRequest: {
          type: 'object',
          required: ['content', 'platform', 'scheduled_at'],
          properties: {
            content: {
              type: 'string',
              maxLength: 1000,
              example: 'This is a sample post content #hashtag',
            },
            platform: {
              type: 'string',
              enum: ['twitter', 'facebook', 'instagram', 'linkedin'],
              example: 'twitter',
            },
            scheduled_at: {
              type: 'string',
              format: 'date-time',
              example: '2024-01-01T10:00:00Z',
            },
            status: {
              type: 'string',
              enum: ['draft', 'scheduled', 'published'],
              default: 'draft',
              example: 'draft',
            },
          },
        },
        UpdatePostRequest: {
          type: 'object',
          properties: {
            content: {
              type: 'string',
              maxLength: 1000,
              example: 'Updated post content',
            },
            platform: {
              type: 'string',
              enum: ['twitter', 'facebook', 'instagram', 'linkedin'],
            },
            scheduled_at: {
              type: 'string',
              format: 'date-time',
            },
            status: {
              type: 'string',
              enum: ['draft', 'scheduled', 'published', 'failed'],
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: [
    './routes/*.ts',
    './routes/*.js',
    './app.ts',
    './app.js',
  ],
};

const swagger_spec = swaggerJsdoc(swagger_options);

export default swagger_spec;

