const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Review Moderation Platform API (FSD-04)',
    version: '1.0.0',
    description:
      'REST API for the MERN Review Moderation Platform featuring JWT authentication, role-based access control (USER / MODERATOR), and database-enforced duplicate-review prevention.',
  },
  servers: [
    {
      url: 'https://review-moderation-backend-85pr.onrender.com',
      description: 'Live Render Production Server',
    },
    {
      url: 'http://localhost:5000',
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['USER', 'MODERATOR'] },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Review: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          user: { type: 'string' },
          itemName: { type: 'string' },
          itemKey: { type: 'string' },
          rating: { type: 'integer', minimum: 1, maximum: 5 },
          comment: { type: 'string' },
          status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED'] },
          moderatedBy: { type: 'string', nullable: true },
          moderationNote: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string' },
        },
      },
    },
  },
  paths: {
    '/': {
      get: {
        tags: ['Health'],
        summary: 'API service metadata',
        responses: {
          200: { description: 'Service status metadata' },
        },
      },
    },
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Check API and MongoDB connection status',
        responses: {
          200: { description: 'MongoDB connected' },
          503: { description: 'MongoDB disconnected' },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new USER account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Alice Tester' },
                  email: { type: 'string', format: 'email', example: 'alice@example.com' },
                  password: { type: 'string', minLength: 6, example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'User registered and JWT issued' },
          400: { description: 'Validation error' },
          409: { description: 'Email already exists' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate USER or MODERATOR and receive JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login successful' },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get currently authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Authenticated user profile' },
          401: { description: 'Missing or invalid JWT' },
        },
      },
    },
    '/api/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request a single-use password reset token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email'],
                properties: {
                  email: { type: 'string', format: 'email' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Reset instructions generated' },
          400: { description: 'Email required' },
        },
      },
    },
    '/api/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Reset password using a valid single-use reset token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['token', 'newPassword'],
                properties: {
                  token: { type: 'string' },
                  newPassword: { type: 'string', minLength: 6 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Password reset successful' },
          400: { description: 'Invalid, expired, or short password' },
        },
      },
    },
    '/api/reviews': {
      post: {
        tags: ['Reviews (USER)'],
        summary: 'Submit a new item review (duplicate item blocked)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['itemName', 'rating', 'comment'],
                properties: {
                  itemName: { type: 'string', example: 'Sony WH-1000XM5' },
                  rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
                  comment: { type: 'string', example: 'Outstanding noise cancellation.' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Review created with PENDING status' },
          400: { description: 'Validation error' },
          401: { description: 'Missing or invalid JWT' },
          403: { description: 'USER role required' },
          409: { description: 'Duplicate review for same item' },
        },
      },
    },
    '/api/reviews/my': {
      get: {
        tags: ['Reviews (USER)'],
        summary: 'List reviews submitted by the logged-in user',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Array of user reviews from MongoDB' },
          401: { description: 'Missing or invalid JWT' },
          403: { description: 'USER role required' },
        },
      },
    },
    '/api/moderator/reviews': {
      get: {
        tags: ['Moderation (MODERATOR)'],
        summary: 'List all submitted reviews across users',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'status',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED'] },
          },
        ],
        responses: {
          200: { description: 'List of all matching reviews' },
          401: { description: 'Missing or invalid JWT' },
          403: { description: 'MODERATOR role required' },
        },
      },
    },
    '/api/moderator/reviews/{id}': {
      patch: {
        tags: ['Moderation (MODERATOR)'],
        summary: 'Approve or reject a submitted review',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['APPROVED', 'REJECTED'] },
                  moderationNote: { type: 'string', example: 'Verified purchase review.' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Moderation decision persisted' },
          400: { description: 'Invalid ID or status' },
          401: { description: 'Missing or invalid JWT' },
          403: { description: 'MODERATOR role required' },
          404: { description: 'Review not found' },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
