# Productivity & Daily Life Tracker (Full-Stack)

A full-stack personal productivity and daily life tracker built with **React + TypeScript + Tailwind CSS**, **Node.js + Express.js**, and **MongoDB (Mongoose)** with JWT + HTTP-only refresh-cookie authentication and strict per-user data isolation.

---

## Project Structure

```text
productivity-tracker/
├── frontend/               # React + TypeScript + Tailwind CSS (Vite, port 5173)
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/        # AuthContext & MongoDB-backed AppContext
│   │   ├── hooks/
│   │   ├── layouts/        # ProtectedLayout
│   │   ├── pages/          # Login, Register, Today, Work, Calendar, Groceries, Diet, Self-care, Fitness, Notebook, Money, Rules, Analysis
│   │   ├── services/       # Centralized API client with cookie credentials & token refresh rotation
│   │   ├── types/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
│
├── backend/                # Node.js + Express + TypeScript + MongoDB (port 5000)
│   ├── src/
│   │   ├── config/         # env & database connection
│   │   ├── controllers/
│   │   ├── middleware/     # JWT auth & centralized error handling
│   │   ├── models/         # Mongoose schemas with userId isolation & indexes
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validators/     # Zod request validation
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   └── package.json
│
├── package.json            # Root scripts (runs frontend & backend together)
└── README.md
```

---

## 1. Prerequisites

- **Node.js** v18+ (recommended v20+) and **npm**
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas cluster)

---

## 2. Node.js Installation

Download and install the LTS version from [https://nodejs.org](https://nodejs.org) and verify:

```bash
node -v
npm -v
```

---

## 3. MongoDB Setup

### Option A: Local MongoDB
1. Install MongoDB Community Server (or extract the official MongoDB ZIP binary).
2. Ensure `mongod` is running on port `27017`:
   ```bash
   mongod --dbpath ./backend/.mongodb-data --port 27017
   ```
3. Use `MONGODB_URI=mongodb://127.0.0.1:27017/productivity_tracker` in `backend/.env`.

### Option B: MongoDB Atlas
1. Create a free cluster on [https://www.mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow your IP address in Network Access.
3. Copy your connection string into `backend/.env`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/productivity_tracker?retryWrites=true&w=majority
   ```

---

## 4. Environment Variable Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/productivity_tracker
FRONTEND_URL=http://localhost:5173
JWT_ACCESS_SECRET=replace_with_secure_random_secret
JWT_REFRESH_SECRET=replace_with_another_secure_random_secret
```

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 5. Installing Dependencies

Install root, backend, and frontend dependencies:

```bash
npm run install:all
```

Or install each separately:

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

---

## 6. Running the Application

### Run both frontend and backend together:
```bash
npm run dev
```

### Or run each server independently:
```bash
# Backend (http://localhost:5000)
npm run dev --prefix backend

# Frontend (http://localhost:5173)
npm run dev --prefix frontend
```

---

## 7. Registering the First User

1. Open [http://localhost:5173](http://localhost:5173) in your browser.
2. You will be redirected to `/login`. Click **Create account** (`/register`).
3. Enter your Full Name, Email, Password (8+ chars, letter + number), and Confirm Password.
4. Upon registration, your session is persisted with HTTP-only refresh cookies and you are taken directly to **Today**.
5. Any legacy `localStorage` data (`life_planner_state_v1`) from an earlier local session is safely migrated once to your MongoDB account and verified before clearing local storage.

---

## 8. Testing APIs

Verify backend health:
```bash
curl http://localhost:5000/api/health
```

Register & store session cookies:
```bash
curl -i -c cookies.txt -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Test User","email":"test@example.com","password":"Password1","confirmPassword":"Password1","rememberMe":true}'
```

Fetch authenticated user & create a work task:
```bash
curl -b cookies.txt http://localhost:5000/api/auth/me

curl -b cookies.txt -X POST http://localhost:5000/api/work \
  -H "Content-Type: application/json" \
  -d '{"title":"Review PRs","priority":"high","category":"Engineering","dueDate":"2026-12-17"}'
```

---

## 9. Deploying Frontend to Vercel

`frontend/vercel.json` is configured with SPA rewrites so direct access and page refreshes on routes like `/login`, `/today`, `/work`, `/analysis`, etc. serve `/index.html` without rewriting `/api/*` or static asset files.

Recommended Vercel project settings:
- **Root Directory**: `frontend`
- **Framework Preset**: `Vite`
- **Install Command**: `npm install`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**: `VITE_API_URL=https://<your-deployed-backend-url>/api` (do **not** use `localhost` in production)

On your deployed backend, set `FRONTEND_URL` to your Vercel URL (e.g. `https://your-app.vercel.app`) and `NODE_ENV=production` so CORS and `Secure; SameSite=None` HTTP-only cookies work across domains.
