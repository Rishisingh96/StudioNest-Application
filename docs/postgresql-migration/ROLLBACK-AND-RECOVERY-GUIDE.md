# StudioNest — Rollback & Disaster Recovery Guide

## 1. Overview & Rollback Principles

In the event of an unforeseen production incident during cutover:
- **Baseline Git Branch:** `feature/typescript-migration` retains the complete, audited Mongoose code.
- **PostgreSQL Branch:** `feature/postgresql-prisma-migration` contains the Prisma implementation.
- **Database Snapshots:** Dual-write or MongoDB replica backups ensure zero data loss during cutover.

---

## 2. Emergency Trigger Conditions

Initiate immediate rollback if any of the following occur during deployment:
1. Database connectivity failure exceeding 60 seconds after application startup.
2. Data migration reconciliation discrepancy where $\Delta \text{Revenue} > 0$ or row count parity fails.
3. Order placement error rates exceeding 1.0% in post-cutover smoke tests.
4. Unrecoverable deadlock conditions on database connection pools.

---

## 3. Step-by-Step Rollback Procedure

### Step 1: Redirect Traffic / Maintenance Window
If using a reverse proxy or load balancer (Nginx / Cloudflare):
```bash
# Enable maintenance page
cp /etc/nginx/maintenance.html /var/www/html/index.html
systemctl reload nginx
```

### Step 2: Stop Prisma Backend Service
```bash
pm2 stop studionest-backend
# or if using docker:
docker stop studionest-api
```

### Step 3: Switch Git Branch / Revert Code
```bash
# Checkout the stable TypeScript-Mongoose baseline
git checkout feature/typescript-migration

# Rebuild baseline distribution
cd backend
npm install
npm run build
```

### Step 4: Restore MongoDB Source of Truth
If any writes occurred to PostgreSQL during the partial cutover:
1. Run reverse synchronization script or extract diff logs:
   ```bash
   npx ts-node scripts/migration/reverseSync.ts
   ```
2. Restore MongoDB Atlas / replica set snapshot if required:
   ```bash
   mongorestore --uri="$MONGO_URI" --drop /backups/pre-migration-dump
   ```

### Step 5: Restart Baseline Service
```bash
cd backend
pm2 start dist/server.js --name "studionest-backend"
```

### Step 6: Verify Baseline Health
```bash
curl -I http://localhost:5000/
curl -I http://localhost:5000/api/products
```

### Step 7: Disable Maintenance Mode
```bash
rm /var/www/html/index.html
systemctl reload nginx
```

---

## 4. Disaster Recovery (DR) RPO & RTO

| Metric | Target SLA | Implementation Guarantee |
|---|---|---|
| **RPO (Recovery Point Objective)** | 0 seconds | Continuous write-ahead logging (WAL) in PostgreSQL; MongoDB oplog streaming during cutover. |
| **RTO (Recovery Time Objective)** | < 10 minutes | Pre-built container images and automated rollback script. |
