import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
          title: 'Trainzy API',
    version: '1.0.0',
    description: 'API documentation for Trainzy - Personal Trainer Booking Platform',
    contact: {
      name: 'Trainzy Team',
      email: 'support@trainzy.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:5001',
        description: 'Development server'
      },
      {
        url: 'https://api.trainzy.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT authorization header using the Bearer scheme'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'MongoDB ObjectId'
            },
            clerkId: {
              type: 'string',
              description: 'Clerk user ID'
            },
            firstName: {
              type: 'string',
              description: 'User first name'
            },
            lastName: {
              type: 'string',
              description: 'User last name'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address'
            },
            role: {
              type: 'string',
              enum: ['user', 'trainer', 'admin'],
              description: 'User role'
            },
            isActive: {
              type: 'boolean',
              description: 'User account status'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        Trainer: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'MongoDB ObjectId'
            },
            userId: {
              type: 'string',
              description: 'Reference to User ObjectId'
            },
            specialization: {
              type: 'array',
              items: {
                type: 'string'
              },
              description: 'Trainer specializations'
            },
            experienceYears: {
              type: 'number',
              minimum: 0,
              description: 'Years of experience'
            },
            hourlyRate: {
              type: 'number',
              minimum: 0,
              description: 'Hourly rate in currency'
            },
            bio: {
              type: 'string',
              maxLength: 1000,
              description: 'Trainer biography'
            },
            certifications: {
              type: 'array',
              items: {
                type: 'string'
              },
              description: 'Trainer certifications'
            },
            availability: {
              type: 'object',
              description: 'Trainer availability schedule'
            },
            rating: {
              type: 'number',
              minimum: 0,
              maximum: 5,
              description: 'Average rating'
            },
            totalReviews: {
              type: 'number',
              minimum: 0,
              description: 'Total number of reviews'
            },
            isActive: {
              type: 'boolean',
              description: 'Trainer account status'
            },
            location: {
              type: 'object',
              properties: {
                type: {
                  type: 'string',
                  enum: ['Point']
                },
                coordinates: {
                  type: 'array',
                  items: {
                    type: 'number'
                  },
                  description: '[longitude, latitude]'
                }
              }
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        Booking: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'MongoDB ObjectId'
            },
            userId: {
              type: 'string',
              description: 'Reference to User ObjectId'
            },
            trainerId: {
              type: 'string',
              description: 'Reference to Trainer ObjectId'
            },
            sessionDate: {
              type: 'string',
              format: 'date-time',
              description: 'Scheduled session date and time'
            },
            duration: {
              type: 'number',
              description: 'Session duration in minutes'
            },
            sessionType: {
              type: 'string',
              enum: ['one-on-one', 'group', 'online'],
              description: 'Type of training session'
            },
            status: {
              type: 'string',
              enum: ['pending', 'confirmed', 'completed', 'cancelled'],
              description: 'Booking status'
            },
            totalAmount: {
              type: 'number',
              description: 'Total booking amount'
            },
            paymentStatus: {
              type: 'string',
              enum: ['pending', 'paid', 'failed', 'refunded'],
              description: 'Payment status'
            },
            rating: {
              type: 'number',
              minimum: 1,
              maximum: 5,
              description: 'Session rating by user'
            },
            review: {
              type: 'string',
              description: 'Session review by user'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        TrainerKYC: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'MongoDB ObjectId'
            },
            userId: {
              type: 'string',
              description: 'Clerk user ID'
            },
            aadhaarNumber: {
              type: 'string',
              description: '12-digit Aadhaar number'
            },
            aadhaarName: {
              type: 'string',
              description: 'Name on Aadhaar card'
            },
            aadhaarFrontImage: {
              type: 'string',
              description: 'URL to Aadhaar front image'
            },
            aadhaarBackImage: {
              type: 'string',
              description: 'URL to Aadhaar back image'
            },
            aadhaarVerified: {
              type: 'boolean',
              description: 'Aadhaar verification status'
            },
            panNumber: {
              type: 'string',
              description: 'PAN number'
            },
            panName: {
              type: 'string',
              description: 'Name on PAN card'
            },
            panImage: {
              type: 'string',
              description: 'URL to PAN card image'
            },
            panVerified: {
              type: 'boolean',
              description: 'PAN verification status'
            },
            upiId: {
              type: 'string',
              description: 'UPI ID for payments'
            },
            bankAccountName: {
              type: 'string',
              description: 'Bank account holder name'
            },
            bankAccountNumber: {
              type: 'string',
              description: 'Bank account number'
            },
            bankIFSC: {
              type: 'string',
              description: 'Bank IFSC code'
            },
            bankName: {
              type: 'string',
              description: 'Bank name'
            },
            bankBranch: {
              type: 'string',
              description: 'Bank branch'
            },
            kycStatus: {
              type: 'string',
              enum: ['pending', 'partial', 'completed', 'rejected'],
              description: 'KYC verification status'
            },
            kycSubmissionDate: {
              type: 'string',
              format: 'date-time'
            },
            kycApprovalDate: {
              type: 'string',
              format: 'date-time'
            },
            kycRejectionReason: {
              type: 'string',
              description: 'Reason for KYC rejection'
            },
            isVerified: {
              type: 'boolean',
              description: 'Overall verification status'
            },
            canReceivePayments: {
              type: 'boolean',
              description: 'Payment eligibility status'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        ApiResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              description: 'Success status'
            },
            message: {
              type: 'string',
              description: 'Response message'
            },
            data: {
              type: 'object',
              description: 'Response data'
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            message: {
              type: 'string',
              description: 'Error message'
            },
            error: {
              type: 'string',
              description: 'Error details'
            }
          }
        }
      },
      responses: {
        Unauthorized: {
          description: 'Authentication required',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false
                  },
                  message: {
                    type: 'string',
                    example: 'Authentication required'
                  }
                }
              }
            }
          }
        },
        Forbidden: {
          description: 'Access denied',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false
                  },
                  message: {
                    type: 'string',
                    example: 'Access denied. User is not a trainer.'
                  }
                }
              }
            }
          }
        },
        BadRequest: {
          description: 'Bad request',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false
                  },
                  message: {
                    type: 'string',
                    example: 'Validation failed'
                  }
                }
              }
            }
          }
        },
        NotFound: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false
                  },
                  message: {
                    type: 'string',
                    example: 'Resource not found'
                  }
                }
              }
            }
          }
        },
        InternalServerError: {
          description: 'Internal server error',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: false
                  },
                  message: {
                    type: 'string',
                    example: 'Internal server error'
                  }
                }
              }
            }
          }
        }
      }
    },
    security: [
      {
        BearerAuth: []
      }
    ]
  },
  apis: [
    './routes/*.js',
    './controllers/*.js',
    './middleware/*.js'
  ]
};

const specs = swaggerJSDoc(options);

export { specs, swaggerUi };