# Trainzy Backend API

A clean JavaScript backend built with Express.js, Supabase, and Clerk authentication.

## Features

- 🚀 Express.js REST API
- 🔐 Clerk Authentication
- 🗄️ Supabase Database
- 🛡️ Security middleware (Helmet, CORS, Rate Limiting)
- 📦 ES6 Modules
- 🔧 Environment-based configuration

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   - Copy `.env` and fill in your credentials:
     - Supabase URL and keys
     - Clerk publishable and secret keys

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Start production server:**
   ```bash
   npm start
   ```

## API Endpoints

### Health Check
- `GET /` - Basic server info
- `GET /health` - Health check with uptime

### Authentication (Protected)
- `GET /api/auth/profile` - Get current user profile
- `PUT /api/auth/profile` - Update user profile

### Users (Protected)
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID

## Environment Variables

```env
# Server Configuration
PORT=5001
NODE_ENV=development

# Supabase Configuration
SUPABASE_URL=your_supabase_url_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here

# Clerk Configuration
CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key_here
CLERK_SECRET_KEY=your_clerk_secret_key_here

# CORS Configuration
FRONTEND_URL=http://localhost:3000
```

## Project Structure

```
backend/
├── config/
│   └── supabase.js          # Supabase client configuration
├── controllers/
│   ├── authController.js    # Authentication logic
│   └── userController.js    # User management logic
├── middleware/
│   └── auth.js              # Clerk authentication middleware
├── routes/
│   ├── authRoutes.js        # Authentication routes
│   └── userRoutes.js        # User routes
├── index.js                 # Main server file
├── package.json
└── .env                     # Environment variables
```

## Authentication

This API uses Clerk for authentication. Include the Clerk JWT token in the Authorization header:

```
Authorization: Bearer <clerk_jwt_token>
```

## Database Schema

Expected Supabase table structure:

```sql
-- Users table
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  clerk_id TEXT UNIQUE NOT NULL,
  email TEXT,
  first_name TEXT,
  last_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```