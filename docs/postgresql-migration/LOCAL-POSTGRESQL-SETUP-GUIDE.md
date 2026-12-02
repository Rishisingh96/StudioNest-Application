# StudioNest — Local PostgreSQL Database Setup & Configuration Guide

Haan bhai, **aapko apne PostgreSQL 18 (pgAdmin 4) me ek naya database create karna hoga**. Aapke screenshot me abhi `hrms_db`, `partnerfinder`, aur `postgres` dikh rahe hain — lekin `studionest` database abhi create nahi hua hai.

---

## 1. Database Ka Name & Connection Details

| Setting | Value |
|---|---|
| **Database Name** | `studionest` |
| **PostgreSQL Version** | PostgreSQL 16+ / 18 (Aapke system me PostgreSQL 18 installed hai) |
| **Host** | `localhost` |
| **Port** | `5432` |
| **Default User (in config)** | `postgres` |
| **Default Password (in config)** | `postgres` *(Apne local PostgreSQL password ke hisaab se update karein)* |
| **Schema** | `public` |

**Connection String (`DATABASE_URL`):**
```env
DATABASE_URL="postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/studionest?schema=public"
```
*(Abhi `backend/.env` me password placeholder `postgres` likha hai — agar aapne pgAdmin/PostgreSQL install karte waqt koi aur password set kiya tha, toh `backend/.env` me `postgres:postgres` ki jagah `postgres:AAPKA_PASSWORD` daal dein. Agar password me `@`, `#`, `$` jaise special characters hain toh URL-encode karein, jaise `@` ke liye `%40`.)*

---

## 2. Aapke Project Me PostgreSQL Configuration Kahaan-Kahaan Hai?

| File Path | Role / Kya Config Hai |
|---|---|
| `backend/.env` | **Main Active Config:** Yahaan `DATABASE_URL` set hai jisse Prisma aur backend server PostgreSQL se connect hote hain. (Git me commit nahi hota) |
| `backend/.env.example` | **Template File:** Reference ke liye sanitized environment variables aur `DATABASE_URL` format. |
| `backend/src/config/env.ts` | **Env Validator (Zod):** Startup par `.env` load aur validate karta hai; `DATABASE_URL` ka fallback default bhi yahi hai. |
| `backend/prisma/schema.prisma` | **Prisma Schema:** Yahaan `datasource db { provider = "postgresql", url = env("DATABASE_URL") }` aur saare **11 tables (models)** & **6 enums** defined hain. |
| `backend/src/database/prisma.ts` | **Prisma Client Singleton:** Database connection (`connectPrisma`), graceful disconnect (`disconnectPrisma`), aur query logging configure karta hai. |
| `backend/src/scripts/seed.ts` | **Database Seeder:** Admin user, sample products, categories, aur albums ko PostgreSQL me insert karta hai. |
| `backend/scripts/migration/mongoToPostgres.ts` | **MongoDB → PostgreSQL ETL Script:** Purane MongoDB data ko PostgreSQL tables me copy karne ke liye. |
| `backend/scripts/migration/reconcile.ts` | **Verification Script:** MongoDB aur PostgreSQL ke row counts aur revenue totals match karta hai. |

---

## 3. pgAdmin 4 Me Database Kaise Create Karein?

### Method A: pgAdmin GUI Se (Sabse Aasaan)
1. pgAdmin 4 me left sidebar (**Object Explorer**) me **PostgreSQL 18** ke andar **Databases** par **Right-Click** karein.
2. **Create** → **Database...** par click karein.
3. **Database** field me exact name likhein: `studionest`
4. **Owner** me `postgres` (ya aapka superuser) select rehne dein.
5. **Save** button par click karein.

### Method B: pgAdmin Query Tool Se
`postgres` database par right-click karke **Query Tool** kholein aur yeh SQL chalayein:
```sql
CREATE DATABASE studionest;
```

---

## 4. Database Create Hone Ke Baad Tables Aur Data Kaise Daalein?

Terminal open karein aur `backend` folder me jaakar niche diye steps run karein:

### Step 1: `backend/.env` Verify Karein
Check karein ki `backend/.env` me `DATABASE_URL` sahi password ke saath hai:
```env
DATABASE_URL="postgresql://postgres:AAPKA_PASSWORD@localhost:5432/studionest?schema=public"
```

### Step 2: Saari Tables PostgreSQL Me Create Karein (Prisma Migration)
```bash
cd backend
npx prisma migrate dev --name init
```
*(Ya agar sirf bina migration history ke schema push karna ho toh `npx prisma db push` bhi chala sakte hain, lekin `prisma migrate dev --name init` recommended hai.)*

Iske chalte hi aapke `studionest` database ke `public` schema me yeh **11 tables** automatically ban jayengi:
- `users`
- `categories`
- `products`
- `orders`
- `order_items`
- `studio_orders`
- `studio_order_files`
- `studio_order_photos`
- `albums`
- `album_orders`
- `reviews`

### Step 3: Initial Data Seed Karein (Admin + Products + Albums)
```bash
npm run seed
```
*(Optional)* Agar aapko apne purane MongoDB se saara existing data PostgreSQL me laana hai:
```bash
npx tsx scripts/migration/mongoToPostgres.ts
npx tsx scripts/migration/reconcile.ts
```

### Step 4: Tables Verify Karein
Aap **pgAdmin 4** me `studionest` → `Schemas` → `public` → `Tables` refresh karke dekh sakte hain, ya Prisma ka visual viewer khol sakte hain:
```bash
npx prisma studio
```

---

## 5. Backend & Frontend Run Karne Ke Commands

**Terminal 1 (Backend):**
```bash
cd backend
npm run dev
```
*(Console me dikhna chahiye: `[Database] PostgreSQL Connected successfully via Prisma ORM` aur `StudioNest Server running in development mode on port 5000`)*

**Terminal 2 (Frontend):**
```bash
cd frontend
npm start
```
*(Browser me `http://localhost:3000` open ho jayega)*
