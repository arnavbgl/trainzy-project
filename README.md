# Trainzy — Trainer Booking Platform

Built by **Arnav Baghel** · GitHub: https://github.com/arnavbgl

Trainzy is a web platform where trainees discover and book fitness trainers
for specific days, get matched by location, and chat with their trainer after
a successful booking.

## Features
- Trainer discovery and profiles with services, pricing and availability
- Booking flow with day/session selection and online payment (Razorpay)
- Geolocation-based trainer matching
- Real-time chat between trainee and trainer after booking (Socket.io)
- Trainer dashboard: schedule, sessions, earnings, clients, KYC
- City landing pages and SEO metadata

## Tech stack
- Frontend: React, Tailwind CSS, React Router (`frontend/`)
- Backend: Node.js, Express, Socket.io (`app-server/`)
- Database: MongoDB (Mongoose)
- Auth: Clerk · Payments: Razorpay · Uploads: AWS S3

## Run locally
Prerequisites: Node.js 18+, a MongoDB database (local or Atlas), and Clerk keys.

```bash
# backend (terminal 1)
cd app-server
cp .env.example .env   # fill in your own values
npm install
npm start              # http://localhost:5001

# frontend (terminal 2)
cd frontend
cp .env.example .env   # fill in your own values
npm install
npm start              # http://localhost:3000
```

Never commit real `.env` files or API keys — only the `.env.example`
placeholders belong in git.

## Author
**Arnav Baghel** — https://github.com/arnavbgl
