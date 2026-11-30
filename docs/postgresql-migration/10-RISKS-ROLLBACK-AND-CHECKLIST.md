# 10 - RISKS, ROLLBACK PLAN & COMPREHENSIVE MIGRATION CHECKLIST

**Document ID:** SN-PG-10  
**Project:** StudioNest  
**Classification:** Operational Risk Management & Readiness Checklist  

---

## 1. Risk Register & Mitigation Controls

| Risk ID | Identified Risk | Impact | Probability | Mitigation Strategy & Safeguard |
|---|---|---|---|---|
| **RSK-01** | **Customer Password Invalidation** | Critical | Low | Preserve exact bcrypt hash strings without re-hashing or altering salt. Bcrypt hashes are engine-agnostic and verify identically. |
| **RSK-02** | **Foreign Key Violations During ETL** | High | Medium | Execute ETL in strict topological dependency order (Users ➔ Products ➔ Orders ➔ Items). Filter or flag orphaned MongoDB documents. |
| **RSK-03** | **Financial Rounding Inconsistencies** | High | Low | Map all currency fields to PostgreSQL `DECIMAL(10, 2)`. Execute before/after sum reconciliation. |
| **RSK-04** | **Connection Pool Exhaustion** | Medium | Medium | Use singleton `PrismaClient` pattern across Express routes. Tune connection limit parameters (`?connection_limit=20`). |
| **RSK-05** | **API Contract Mismatches** | High | Low | Ensure controllers transform Prisma model instances into exact JSON DTO structures expected by the frontend. |
| **RSK-06** | **Cloudinary File URL Breakage** | Medium | Low | File URLs and public IDs are copied verbatim during ETL into `studio_order_files` and `products`. |

---

## 2. Emergency Rollback Strategy

If critical failures arise post-cutover:

```
[Trigger Anomaly] ➔ [Stop Node.js Service] ➔ [Switch DATABASE_URL back to MONGO_URI] ➔ [Restart Node.js Service]
```

### Fast Rollback Procedure (Zero Data Loss)
1. **Source MongoDB Preservation:** The MongoDB database is maintained in read-only / standby mode for 14 days following the migration. It is NEVER dropped or wiped during cutover.
2. **Configuration Reversion:** Revert the backend environment configuration to point to Mongoose and restart:
   ```bash
   # Revert commit or toggle DB driver flag
   git checkout main-mongodb-release
   npm start
   ```
3. **Recovery Time Objective (RTO):** < 5 minutes.
4. **Recovery Point Objective (RPO):** Zero seconds (if dual-write is enabled during the transition window).

---

## 3. Step-by-Step Migration Execution Checklist

### Phase 1: Environment & Tooling Preparation
- [ ] Provision PostgreSQL 15+ database instance (Local, Supabase, Neon, or AWS RDS).
- [ ] Configure `DATABASE_URL` in `backend/.env`.
- [ ] Install Prisma dependencies: `npm install @prisma/client` and `npm install --save-dev prisma`.
- [ ] Initialize Prisma directory: `backend/prisma/schema.prisma`.

### Phase 2: Schema Creation & Migration Baseline
- [ ] Populate `backend/prisma/schema.prisma` with the approved relational schema.
- [ ] Execute initial migration: `npx prisma migrate dev --name init_studionest_postgres`.
- [ ] Generate typed Prisma Client: `npx prisma generate`.
- [ ] Implement Prisma singleton client: `backend/src/database/prisma.ts`.

### Phase 3: Data Migration (ETL Execution)
- [ ] Create pre-migration MongoDB dump archive: `mongodump --uri="$MONGO_URI"`.
- [ ] Execute migration script: `npx ts-node scripts/migration/mongoToPostgres.ts`.
- [ ] Run record count reconciliation report across all 9 tables.
- [ ] Run financial sum reconciliation check (`Order.totalAmount`).

### Phase 4: Backend Refactoring & Verification
- [ ] Refactor `auth.service.ts` to Prisma Client.
- [ ] Refactor `product.service.ts` to Prisma Client.
- [ ] Refactor `order.service.ts` to Prisma Client.
- [ ] Refactor `studio.service.ts` to Prisma Client.
- [ ] Refactor `album.service.ts` & `albumOrder.service.ts` to Prisma Client.
- [ ] Refactor `analytics.service.ts` to Prisma Client.
- [ ] Update seed script (`backend/src/scripts/seed.ts`) to use Prisma.
- [ ] Execute `npx tsc --noEmit` -> verify 0 errors.
- [ ] Run backend automated QA test suite against PostgreSQL.

### Phase 5: Production Cutover & Final Sign-Off
- [ ] Verify frontend login and checkout flows against live PostgreSQL backend.
- [ ] Verify admin dashboard metrics.
- [ ] Remove `mongoose` dependency from `backend/package.json`.
- [ ] Archive MongoDB database snapshot to secure cold storage.

---

## 4. Architectural Decisions Requiring User Approval

Before proceeding to Prompt 4B (Implementation), the following decisions are submitted for approval:

1. **Primary Key Format:**
   - *Proposal:* Keep `String @id @default(uuid())` so all existing MongoDB IDs remain 100% identical and bookmarks/frontend storage do not break.
   - *Alternative:* Switch to native auto-incrementing integers (`Int @id @default(autoincrement())`), which would require rewriting all IDs and updating stored cart/order references.
   - *Recommendation:* **Approve String UUID (Recommended)**.

2. **Shipping Address Architecture:**
   - *Proposal:* Flatten shipping address fields directly onto `orders` (`shipping_full_name`, `shipping_street`, `shipping_city`, `shipping_postal_code`, `shipping_country`).
   - *Alternative:* Create a separate `addresses` table.
   - *Recommendation:* **Approve Flattened Columns (Recommended)** because historical orders require immutable snapshots.

3. **Product Category Architecture:**
   - *Proposal:* Introduce a normalized `categories` table with slug and description, while preserving the existing `category` string column on `products` for 100% backward compatibility with current frontend filters.
   - *Recommendation:* **Approve Hybrid Approach (Recommended)**.
