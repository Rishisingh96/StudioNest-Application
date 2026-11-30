# StudioNest — Production Deployment & Operations Guide

## 1. Prerequisites & Infrastructure Setup

### A. PostgreSQL 16+ Database
- Hosted PostgreSQL on AWS RDS, Supabase, Neon, GCP Cloud SQL, or DigitalOcean Managed DB.
- Connection pooling configured via PgBouncer or Supabase connection pooling (port 6543) if serverless.
- Set `max_connections` to at least 100 for production concurrency.

### B. Environment Variables (`.env`)
Configure the following in the production secret manager or `.env`:

```env
# Server
PORT=5000
NODE_ENV=production

# Database (PostgreSQL via Prisma)
DATABASE_URL="postgresql://studionest_user:STRONG_PASSWORD@db-host:5432/studionest?schema=public&sslmode=prefer"

# Security & Tokens
JWT_SECRET="SUPER_STRONG_PRODUCTION_JWT_SECRET_KEY"
JWT_EXPIRE="30d"

# Client CORS
CLIENT_URL="https://studionest.com"

# Cloudinary Storage
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"

# Nodemailer SMTP
EMAIL_HOST="smtp.sendgrid.net"
EMAIL_PORT=587
EMAIL_USER="apikey"
EMAIL_PASS="your-sendgrid-api-key"
EMAIL_FROM="orders@studionest.com"

# Payments (Razorpay)
RAZORPAY_KEY_ID="rzp_live_your_key_id"
RAZORPAY_KEY_SECRET="your_razorpay_secret"

# Google Gemini AI
GEMINI_API_KEY="your-gemini-api-key"
```

---

## 2. Production Deployment Steps

### Step 1: Deploy Database Migrations
On the deployment server or via CI/CD pipeline:
```bash
cd backend
npx prisma migrate deploy
```
*Note:* `prisma migrate deploy` executes pending SQL migrations in production without prompting or resetting data.

### Step 2: Build the Application
```bash
cd backend
npm ci --production=false
npx prisma generate
npm run build
```

### Step 3: Run Database Seed (Initial Provisioning Only)
If launching a new database instance:
```bash
npm run seed
```

### Step 4: Run the ETL Migration (If migrating existing MongoDB data)
If cutting over from an existing live MongoDB:
```bash
npx tsx scripts/migration/mongoToPostgres.ts
npx tsx scripts/migration/reconcile.ts
```

### Step 5: Start Server under Process Manager (PM2 / Systemd / Docker)
Using PM2:
```bash
pm2 start dist/server.js --name "studionest-backend" -i max
pm2 save
pm2 startup
```

Using Docker:
```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --only=production
COPY prisma ./prisma/
RUN npx prisma generate
COPY --from=builder /app/dist ./dist
EXPOSE 5000
CMD ["node", "dist/server.js"]
```

---

## 3. Monitoring & Operations

### Health Check Endpoint
- Route: `GET /`
- Expected: HTTP 200 with text `StudioNest API is running...`

### Database Connection Pool Monitoring
Prisma metrics can be exposed if needed:
```ts
const metrics = await prisma.$metrics.json();
```

### PostgreSQL Backups
Configure automated daily pg_dump snapshots:
```bash
pg_dump -U studionest_user -h db-host -F c -b -v -f "/backups/studionest_$(date +%Y%m%d).dump" studionest
```
