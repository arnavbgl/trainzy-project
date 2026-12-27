# Deploy Trainzy (free)

## 1. MongoDB Atlas (free M0)
https://cloud.mongodb.com -> create free M0 cluster -> Database Access: create user -> Network Access: allow 0.0.0.0/0 (Render free has dynamic IP) -> Connect -> Drivers -> copy connection string (mongodb+srv://...). Keep it secret; paste only into Render env vars.

## 2. Clerk (free)
https://dashboard.clerk.com -> Trainzy app -> API Keys: Publishable key (pk_..., safe for frontend) + Secret key (sk_..., Render only). Add frontend domain in Clerk allowed origins after Vercel deploy.

## 3. Backend on Render (free, Socket.io works)
https://dashboard.render.com/blueprints -> New Blueprint -> connect GitHub repo arnavbgl/trainzy-project -> it reads render.yaml -> fill env vars: FRONTEND_URL (Vercel URL), MONGODB_URI, CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY, RAZORPAY keys (optional). Free instance sleeps after 15 min idle.

## 4. Frontend on Vercel (free)
https://vercel.com/new -> import arnavbgl/trainzy-project -> Root Directory: frontend -> env: REACT_APP_API_URL=https://trainzy-api.onrender.com, REACT_APP_CLERK_PUBLISHABLE_KEY=pk_... -> Deploy. Then set FRONTEND_URL on Render to the Vercel URL and redeploy backend.
