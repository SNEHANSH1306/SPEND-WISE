# SpendWise - Personal Finance & Expense Management System

A full-stack **MERN** application to record income and expenses, set monthly budgets and understand spending patterns through charts and reports.

## Features

**Core (from the guidelines)**
- User registration, login and logout (JWT + bcrypt password hashing)
- Add, edit and delete transactions (full CRUD)
- Income and expense categories
- Monthly budget management (overall + per-category)
- Analytics and charts (pie, daily bar chart, 6-month trend)
- Transaction history with search, filters, pagination and yearly reports

**Extra features (beyond the minimum)**
- Budget alerts (80% warning, over-budget alert, per-category overruns)
- Month-over-month expense comparison and savings rate
- CSV export of transactions (respects filters) and printable yearly report
- Copy last month's budget, multi-currency (₹ $ € £), dark mode
- Responsive: sidebar on desktop, bottom navigation on phones

## Tech stack
React 18 + Vite, React Router, Recharts, Axios | Node.js, Express | MongoDB + Mongoose |
JWT, bcryptjs, express-validator, helmet, express-rate-limit

## Project structure
```
expense-tracker/
├── package.json          # backend + scripts (npm run dev runs both servers)
├── .env.example
├── server/
│   ├── server.js         # app entry
│   ├── seed.js           # demo data
│   ├── config/           # db connection, category lists
│   ├── models/           # User, Transaction, Budget
│   ├── middleware/       # auth (JWT), validate, error handler
│   ├── routes/           # auth, transactions, budgets, analytics
│   └── utils/
└── client/               # React app (Vite)
    └── src/ (pages, components, context, api.js, utils.js, index.css)
```

## Setup on your PC

### 1. Install
- [Node.js 18+](https://nodejs.org) (LTS)
- MongoDB: **either** [MongoDB Community Server](https://www.mongodb.com/try/download/community) (local) **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 2. MongoDB
**Option A: Local.** Install MongoDB Community Server (tick "Install as a Service" on Windows). It then runs on `mongodb://127.0.0.1:27017`. Optional: install MongoDB Compass to browse data.

**Option B: Atlas (cloud, needed for deployment anyway).**
1. Create a free account and a free M0 cluster.
2. Database Access > Add user (username + password).
3. Network Access > Add IP > `0.0.0.0/0` (allow from anywhere).
4. Connect > Drivers > copy the connection string and put your DB name in it, e.g.
   `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/expense_tracker?retryWrites=true&w=majority`

### 3. Configure and run
```bash
cd expense-tracker
npm run install-all          # installs backend + frontend packages

# create your .env file
copy .env.example .env       # Windows   (Mac/Linux: cp .env.example .env)
# open .env, set MONGO_URI and a long random JWT_SECRET

npm run seed                 # optional: demo user demo@example.com / demo123 with sample data
npm run dev                  # starts API (5000) + React app (5173)
```
Open **http://localhost:5173**.

## Deployment (free): Render + MongoDB Atlas
The Express server serves the built React app in production, so you deploy **one** service.

1. Push the project to GitHub (`.env` is git-ignored).
2. Use a MongoDB Atlas database (see above).
3. On [render.com](https://render.com): New > **Web Service** > connect your repo.
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
   - Environment variables: `NODE_ENV=production`, `MONGO_URI=<atlas string>`, `JWT_SECRET=<long random string>`
4. Deploy. Your live link is `https://<name>.onrender.com` (the free tier sleeps when idle, so the first load can take ~50 s).

## REST API (all except auth require `Authorization: Bearer <token>`)

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/signup` | Register |
| POST | `/api/auth/login` | Login, returns JWT |
| GET / PUT | `/api/auth/me` | Get / update profile (name, currency) |
| GET | `/api/transactions?search&type&category&month&page&limit` | List with filters |
| POST | `/api/transactions` | Create |
| PUT / DELETE | `/api/transactions/:id` | Update / delete |
| GET | `/api/transactions/export` | CSV export |
| GET / PUT | `/api/budgets/:month` | Get / save budget (`YYYY-MM`) |
| GET | `/api/analytics/summary?month=YYYY-MM` | Dashboard totals, category split, daily and trend data |
| GET | `/api/analytics/yearly?year=YYYY` | Yearly report |

## Database schema
- **User**: name, email (unique), password (hashed), currency
- **Transaction**: user (ref), type (income/expense), amount, category, description, date, note
- **Budget**: user (ref), month ("YYYY-MM", unique per user), overall, categories[{category, limit}]

## Authentication flow
Signup/login returns a JWT (7 days) which the React app stores in `localStorage` and sends as a Bearer token. The `auth` middleware verifies it and sets `req.user`; every query is filtered by `user`, so users can only see their own data. Passwords are hashed with bcrypt.

## Validation
Frontend: form checks before submit. Backend: express-validator rules (types, amount > 0, category must match type, valid dates/months, ObjectId checks) plus Mongoose schema validation and a central error handler.
