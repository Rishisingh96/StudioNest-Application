# StudioNest — E-Commerce, Custom Printing & Photo Studio Platform

<p align="center">
  <a href="https://studionest-application.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-Vercel-000?style=for-the-badge&logo=vercel" /></a>
  <a href="https://studionest-api.onrender.com/api/products"><img src="https://img.shields.io/badge/API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black" /></a>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white" />
</p>

**Live demo:** https://studionest-application.vercel.app (the free Render API may take ~50 seconds to wake up on first request).

StudioNest is a full-stack **TypeScript** e-commerce and multi-service printing/photo studio platform built with **React 18**, **Redux Toolkit**, **Express 5**, **PostgreSQL**, and **Prisma ORM**.

---

## Key Features

### 1. Secure Authentication & Verification (Amazon / Flipkart Pattern)
- **Registration + One-Time OTP Verification:** Registration never auto-logs in or issues a JWT immediately. Users verify via a 6-digit OTP sent to Email (Nodemailer) and/or Mobile Phone (SMS adapter: `console` / `twilio` / `msg91`).
- **Cryptographic Security:** `crypto.randomInt` OTP generation, scoped HMAC-SHA256 hash storage in `verification_codes`, 10-minute TTL, max 5 wrong attempts lockout, 60-second resend cooldown, and single-use consumption.
- **Unified Login & Password Recovery:** Login with **Email or Mobile Number**, unverified accounts blocked (`403 Forbidden`), plus OTP-based Forgot / Reset Password flow.
- **Hardening:** `helmet` HTTP security headers, `express-rate-limit` on auth/OTP routes, and frontend `ProtectedRoute` / `AdminRoute` guards.

### 2. E-Commerce Store & Checkout
- Product catalog, category browsing, product details, and **Product Reviews & Ratings** (`POST /api/products/:id/reviews`).
- Redux Toolkit persistent shopping cart.
- **Transactional Integrity:** Atomic inventory validation & stock deduction (`stock: { gte: qty }`) and authoritative server-side pricing inside `prisma.$transaction`.
- **Razorpay Payment Verification:** Server-side Razorpay order creation (`POST /api/payment/order`) and cryptographic HMAC-SHA256 `razorpay_signature` verification (`POST /api/payment/verify`) with replay-attack prevention.

### 3. Photo, Album & Document Printing Studio
- **Document Services:** Notes Printing (with automatic PDF page counting via `pdf-parse`), Photocopy, Photo Printing (`passport` / standard sizes).
- **Custom Album Creation:** Album style previews, sheet/price calculator, Cloudinary multi-image upload, persisted `AlbumOrder` records, and IDOR ownership protection.
- **Custom Event, Gift & Restoration Services:** Digital Photo Restoration, Banners & Posters, Event Materials, Invitation Cards, Custom Ceramic Mugs, and Custom T-Shirt Printing — all connected to `StudioOrder` with `specifications` JSONB and Cloudinary reference uploads.

### 4. Admin Dashboard & AI Chatbot
- Admin analytics (`totalOrders`, `totalProducts`, `totalUsers`, `totalRevenue`), Product CRUD (with Cloudinary), User management, and Order status management for **Shop Orders**, **Studio/Document Orders**, and **Album Orders**.
- Integrated Google Gemini (`gemini-1.5-flash`) AI Studio Assistant.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, React Router 6, Redux Toolkit, React Context API, CRA 5 (`react-scripts`)
- **Backend:** Node.js, Express 5, TypeScript, Prisma ORM `5.22.0`, PostgreSQL
- **Integrations:** Razorpay, Cloudinary, Nodemailer, Google Gemini AI, Multer, `pdf-parse`
- **Security:** `bcryptjs`, `jsonwebtoken`, `helmet`, `express-rate-limit`, `zod`
- **Deployment Config:** Render (`render.yaml`) + Vercel (`frontend/vercel.json`)

---

## Project Structure

```text
StudioNest Application/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma              # 12 models, 8 enums (PostgreSQL + Prisma)
│   │   └── migrations/                # SQL migrations
│   ├── scripts/migration/             # MongoDB -> PostgreSQL ETL & reconciliation tools
│   ├── src/
│   │   ├── config/                    # Zod env validation, Cloudinary, Gemini
│   │   ├── constants/                 # Roles & order statuses
│   │   ├── database/prisma.ts         # Singleton Prisma Client
│   │   ├── middleware/                # Auth/Admin JWT, Rate Limit, Multer, Error handler
│   │   ├── modules/                   # auth, products, orders, payments, studio, albums, analytics, chat
│   │   ├── scripts/seed.ts            # Env-driven Admin, Category, Product & Album seeder
│   │   ├── types/                     # Express & API TypeScript definitions
│   │   └── utils/                     # OTP HMAC, SMS adapter, Email, Cloudinary, Security, Errors
│   ├── test/backend.test.ts           # Unit, Security & PostgreSQL E2E Integration suite
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── admin/                     # AdminDashboard, AdminProducts, Add/EditProduct, AdminOrders, AdminUsers
│   │   ├── components/                # Navbar, Footer, ProductCard, Chatbot, RouteGuards, CustomStudioOrderForm
│   │   ├── context/                   # AuthContext
│   │   ├── hooks/                     # Typed Redux hooks
│   │   ├── pages/                     # Home, Shop, ProductDetail, Cart, Checkout, Auth/OTP, Profile, Studio
│   │   ├── redux/                     # Redux store & cartSlice
│   │   └── types/                     # Domain & API TypeScript interfaces
│   ├── vercel.json
│   └── package.json
├── docs/                              # Architecture, TypeScript & PostgreSQL migration docs
├── render.yaml
└── Today_Report.md
```

---

## Local Setup & Run Instructions

### 1. Prerequisites
- **Node.js** 18+ (tested on Node 24)
- **PostgreSQL** 16+ / 18 running locally with a database named `studionest`

### 2. Backend Setup
```bash
cd backend
npm install
```
Create `backend/.env` based on [backend/.env.example](backend/.env.example):
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/studionest?schema=public"
JWT_SECRET=your_strong_jwt_secret
OTP_SECRET=your_strong_otp_hmac_secret
FRONTEND_URL=http://localhost:3000

# Optional / Production Services
ADMIN_EMAIL=admin@rishi.com
ADMIN_PASSWORD=your_admin_password
GMAIL_USER=your_email@gmail.com
GMAIL_PASS=your_gmail_app_password
SMS_PROVIDER=console
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
GEMINI_API_KEY=your_gemini_api_key
```
*(Note: If your PostgreSQL password contains `@`, URL-encode it as `%40` in `DATABASE_URL`.)*

Run migrations, generate Prisma Client, and seed data:
```bash
npx prisma migrate deploy
npx prisma generate
npm run seed
```

Start the backend dev server:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install --legacy-peer-deps
npm start
```
Frontend runs on `http://localhost:3000` (with proxy to `http://localhost:5000`).

---

## Verification & Testing Commands

```bash
# Backend Typecheck, Build & Automated E2E Suite (16 tests)
cd backend
npx tsc --noEmit
npm run build
npm test

# Frontend Typecheck & Production Build
cd frontend
npx tsc --noEmit
npm run build
```

---

## Documentation
- Current Project Completion Report: [Today_Report.md](Today_Report.md)
- Local PostgreSQL Setup Guide: [docs/postgresql-migration/LOCAL-POSTGRESQL-SETUP-GUIDE.md](docs/postgresql-migration/LOCAL-POSTGRESQL-SETUP-GUIDE.md)
- TypeScript Migration Docs: [docs/typescript-migration/](docs/typescript-migration/)
- PostgreSQL Migration Docs: [docs/postgresql-migration/](docs/postgresql-migration/)
