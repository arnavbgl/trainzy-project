# Database Setup Guide

## Quick Setup

1. **Configure Environment Variables**
```bash
cp .env.example .env
# Edit .env with your actual Supabase and Clerk credentials
```

2. **Setup Database Tables & Sample Data**
```bash
npm run db:setup
```

This will create all necessary tables and populate them with sample trainer data.

## Individual Commands

```bash
# Create tables only
npm run db:create

# Seed sample data only
npm run db:seed
```

## Sample Data Included

The seeding script creates **8 sample trainers** with:

### Trainers Available:
1. **Rajesh Kumar** - Weight Training Specialist (₹1,200/hr)
2. **Priya Singh** - Yoga & Pilates Expert (₹1,500/hr) 
3. **Amit Sharma** - CrossFit Level 2 Trainer (₹1,400/hr)
4. **Neha Patel** - Cardio & HIIT Specialist (₹1,100/hr)
5. **Vikram Mehta** - Strength & Conditioning Coach (₹1,600/hr)
6. **Kavita Joshi** - Dance Fitness Instructor (₹1,000/hr)
7. **Rohit Gupta** - Professional Bodybuilder (₹1,800/hr)
8. **Anjali Rao** - Functional Training Expert (₹1,300/hr)

### Each trainer includes:
- ✅ Complete user profile with realistic data
- ✅ Professional certifications
- ✅ Experience levels (3-9 years)
- ✅ Specializations and bio
- ✅ Availability schedules
- ✅ Ratings and review counts
- ✅ Profile images from randomuser.me

## Database Schema

### Tables Created:
- `users` - User profiles (both clients and trainers)
- `trainers` - Trainer-specific data and profiles
- `bookings` - Session bookings between clients and trainers
- `reviews` - Client reviews and ratings for trainers

### Security Features:
- 🔒 Row Level Security (RLS) enabled
- 🛡️ Secure policies for data access
- ⚡ Optimized indexes for performance
- 🔄 Auto-updating timestamps

## API Endpoints

After seeding, these endpoints will return data:

```
GET /api/trainers/nearby - List all active trainers
GET /api/trainers/:id - Get specific trainer details
```

## Authentication Flow

1. User signs in via **Clerk**
2. Frontend gets **JWT token** 
3. API calls include token in `Authorization: Bearer <token>`
4. Backend verifies token with **Clerk SDK**
5. Queries **Supabase** with service role permissions
6. Returns secure data to frontend

## Troubleshooting

If automatic setup fails:
1. Check your `.env` file has correct Supabase credentials
2. Ensure Supabase service role key has admin permissions  
3. Run SQL manually in Supabase dashboard (see console output)

## Manual SQL Setup

If scripts fail, copy the SQL from `scripts/createTables.js` and run it manually in your Supabase SQL editor.