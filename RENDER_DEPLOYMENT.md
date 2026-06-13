# Render Deployment Guide

This guide provides step-by-step instructions to deploy the Next.js frontend (`buyer2`) and Express backend (`server2`) on Render.

---

## Architecture Overview

```mermaid
graph TD
    A[User Browser] -->|HTTPS Requests| B(Next.js Frontend: buyer2)
    A -->|WebSocket & HTTP APIs| C(Express Backend: server2)
    B -->|Server-Side Fetch / SSR| C
    C -->|Prisma ORM| D[(Managed PostgreSQL)]
    C -->|Mongoose ODM| E[(MongoDB Atlas / Custom Mongo)]
```

---

## Step 1: Deploy a PostgreSQL Database on Render

Render provides a fully managed PostgreSQL database that connects natively to the backend.

1. Go to your **Render Dashboard** and click **New** > **PostgreSQL**.
2. Fill in the details:
   - **Name**: `openatrade-db`
   - **Database Name**: `neondb` (or any name you prefer)
   - **User**: `neondb_owner` (or any user you prefer)
   - **Region**: Select the same region where you plan to host your frontend/backend (for lower latency).
3. Select the **Free** tier (or another plan depending on your needs) and click **Create Database**.
4. Once created, copy the **Internal Database URL** (if deploying backend as a native Render web service) or the **External Database URL** (to connect from local machine or other clouds).

---

## Step 2: Deploy the Express Backend (`server2`)

We will deploy the backend as a Render **Web Service**.

1. In your Render Dashboard, click **New** > **Web Service**.
2. Connect your GitHub repository containing the codebase.
3. In the Web Service configuration, set the following:
   - **Name**: `openatrade-backend`
   - **Root Directory**: `server2`
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npx prisma generate && npm run build`
   - **Start Command**: `npm start`
4. Under **Advanced**, add the following **Environment Variables**:

| Variable | Value | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Enables production optimizations. |
| `DATABASE_URL` | *(Paste your Render PostgreSQL URL)* | Connection URL to the PostgreSQL database created in Step 1. |
| `MONGO_DATABASE_URL` | *(Paste your MongoDB Atlas Connection String)* | Connection URL for MongoDB (used for messaging APIs). |
| `MONGO_DATABASE_NAME` | `messages` | Database name for MongoDB. |
| `JWT_SECRET` | *(Enter a secure random 32-character string)* | Secret for signing JWT authentication tokens. |
| `JWT_REFRESH_SECRET` | *(Enter another secure random 32-character string)* | Secret for signing JWT refresh tokens. |
| `CORS_ORIGIN` | *(Your Frontend URL, e.g. `https://openatrade-frontend.onrender.com`)* | Specifies which domain is allowed to connect. |

5. Click **Create Web Service**. Render will build the service, automatically sync your Prisma schema to your PostgreSQL database, and start the app on port `5002` (or the dynamic port Render allocates).
6. Copy the generated Web Service URL (e.g. `https://openatrade-backend.onrender.com`).

---

## Step 3: Deploy the Next.js Frontend (`buyer2`)

We will deploy the frontend as another Render **Web Service** (or Static Site if not using Next.js SSR, but since SSR/routing features are present, a Web Service is recommended).

1. In your Render Dashboard, click **New** > **Web Service**.
2. Connect the same GitHub repository.
3. In the Web Service configuration, set the following:
   - **Name**: `openatrade-frontend`
   - **Root Directory**: `buyer2`
   - **Runtime**: `Node`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
4. Under **Advanced**, add the following **Environment Variables**:

| Variable | Value | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port for the Next.js server to run on. |
| `NEXT_PUBLIC_API_BASE_URL` | `https://openatrade-backend.onrender.com/api` | The backend API URL (use your backend URL from Step 2). |
| `NEXT_PUBLIC_API_ORIGIN` | `https://openatrade-backend.onrender.com` | The backend origin (no `/api` suffix) for socket connection. |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | *(Your Cloudinary Cloud Name)* | Cloudinary cloud name for media uploads. |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | *(Your Cloudinary Upload Preset)* | Upload preset for uploading photos/videos. |

5. Click **Create Web Service**. Next.js will build your production client bundles and start the service.
6. Once deployed, open your frontend URL to test the app!

---

## Local Development vs. Production Execution Flow

### Local Development:
- Frontend runs via `npm run dev` in `buyer2/`.
- Backend runs via `npm run dev` in `server2/`.
- Local `.env` / `.env.local` files specify localhost ports. No manual compilation is required.

### Production (Render):
- Render builds backend with `npm install && npx prisma generate && npm run build`.
- Prisma client generation runs at build time so the TypeScript compiler (`tsc`) has valid typings.
- Render starts the backend with `npm start`, which automatically executes `npx prisma db push` (to ensure DB tables exist) and launches the compiled JS file `dist/server.js` using node.
- Next.js builds pages using backend API URLs injected at build time via Render environment variables.
