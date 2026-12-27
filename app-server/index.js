import express from 'express';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import connectDB from './config/database.js';
import { specs, swaggerUi } from './docs/swagger.js';
import { initializeSocket } from './services/socketService.js';
import socketManager from './services/socketManager.js';

// Import routes
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import trainerRoutes from './routes/trainerRoutes.js';
import trainerDashboardRoutes from './routes/trainerDashboardRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import aiChatRoutes from './routes/aiChatRoutes.js';
import configRoutes from './routes/configRoutes.js';
import emailRoutes from './routes/emailRoutes.js';

// Import admin routes
import adminAuthRoutes from './routes/adminAuthRoutes.js';
import adminDashboardRoutes from './routes/adminDashboardRoutes.js';
import adminKYCRoutes from './routes/adminKYCRoutes.js';
import adminTrainerRoutes from './routes/adminTrainerRoutes.js';
import adminBookingRoutes from './routes/adminBookingRoutes.js';

dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 5001;

// Initialize Socket.IO
const io = new SocketServer(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? ['https://trainzy.fit', 'https://www.trainzy.fit']
      : [process.env.FRONTEND_URL || 'http://localhost:3000', 'http://localhost:3001'],
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

// Set the io instance in socket manager
socketManager.setIO(io);

// Initialize socket service
const socketService = initializeSocket(io);

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://trainzy.com', 'https://www.trainzy.com','https://admin.trainzy.fit', 'http://localhost:3000']
    : [
        process.env.FRONTEND_URL || 'http://localhost:3000',
        'http://localhost:3001',  // Admin portal
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001'
      ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100000000,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Compression
app.use(compression());
app.options('*', cors());

// Health check endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Trainzy Backend API is running',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Swagger API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'Trainzy API Documentation'
}));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api', userRoutes);
app.use('/api', trainerRoutes);
app.use('/api/trainer', trainerDashboardRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api', uploadRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/ai-chat', aiChatRoutes);
app.use('/api/config', configRoutes);
app.use('/api/email', emailRoutes);

// Admin routes
app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/admin/dashboard', adminDashboardRoutes);
app.use('/api/admin/kyc', adminKYCRoutes);
app.use('/api/admin/trainers', adminTrainerRoutes);
app.use('/api/admin/bookings', adminBookingRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Global error handler:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`
🚀 Trainzy Backend Server Started Successfully!
📍 Environment: ${process.env.NODE_ENV || 'development'}
🌐 Server URL: http://localhost:${PORT}
🔧 Health Check: http://localhost:${PORT}/health
📚 API Documentation: http://localhost:${PORT}/api-docs
💬 WebSocket Server: Active
  `);
});

// Graceful shutdown handlers
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});