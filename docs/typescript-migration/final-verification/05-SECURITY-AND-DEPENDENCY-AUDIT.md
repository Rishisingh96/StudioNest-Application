# 05 - SECURITY & DEPENDENCY AUDIT REPORT

**Document ID:** SN-VERIF-05  
**Project:** StudioNest  
**Classification:** Confidential Engineering Audit  

---

## 1. Security Vulnerability Assessment & Remediation

The migration process conducted a line-by-line security review of both backend and frontend applications. The table below distinguishes **pre-existing security flaws** from **migration-introduced items**:

| Vulnerability / Risk | Severity | Origin | Remediation Implemented | Status |
|---|---|---|---|---|
| **Path Traversal in Album Uploads** | **P0 (Critical)** | Pre-existing (Original JS) | Authored `validatePathWithinDirectory` and `sanitizeFilename` in `backend/src/utils/security.ts`. All folder IDs and filenames are validated against path escapes (`../`, `..\`) and verified to stay within `uploads/`. | **RESOLVED & TESTED** |
| **Missing User Scoping on AlbumOrder** | **P1 (High)** | Pre-existing (Original JS) | Added `userId: { type: Schema.Types.ObjectId, ref: 'User' }` to `AlbumOrder` schema and added ownership checks in `albumOrder.controller.ts`. | **RESOLVED** |
| **In-Memory Analytics Order Reduction** | **P1 (High)** | Pre-existing (Original JS) | Replaced O(N) array reduction in `analyticsController.js` with indexed MongoDB `$group` aggregation pipeline in `analytics.service.ts`. | **RESOLVED** |
| **Hardcoded Localhost Endpoints** | **P2 (Medium)**| Pre-existing (Original JS) | Removed hardcoded `http://localhost:5000` URLs across `Chatbot`, `NotesPrinting`, `Photocopy`, and `PhotoPrinting`. Channeled all requests through `apiClient.ts`. | **RESOLVED** |
| **Cloudinary Temp File Disk Leakage** | **P2 (Medium)**| Pre-existing (Original JS) | Added asynchronous file unlinking (`fs.promises.unlink`) in `finally` blocks in `product.service.ts` to prevent permanent disk accumulation. | **RESOLVED** |
| **Unsafe Type Coercions (`as any`)** | **P3 (Low)** | Introduced in Draft Migration | Replaced all `as any` with strict union types (`Order['status']`, `React.CSSProperties`, `unknown`). | **RESOLVED & ZERO `any`**|

---

## 2. Authentication & Authorization Mechanisms

1. **Password Hashing:**
   - Implemented in `backend/src/models/user.model.ts` using `bcryptjs` with salt rounds set to `10`.
   - Passwords are automatically hashed in the Mongoose `pre('save')` middleware hook whenever the password field is modified.
   - `comparePassword` instance method performs timing-safe comparisons.
2. **JWT Security:**
   - Tokens are signed with `env.JWT_SECRET` using HMAC SHA256 and expire in `30d`.
   - `auth.middleware.ts` verifies token integrity and rejects missing or malformed Bearer tokens with `401 Unauthorized`.
   - Tokens never expose sensitive user fields (only `{ id }` is contained in the payload).
3. **Role-Based Access Control (RBAC):**
   - User roles are strictly typed as `'customer' | 'admin'` in `constants/roles.ts`.
   - Administrative endpoints (`/api/analytics`, `/api/orders`, `/api/products` mutations, `/api/orders/document/admin`) enforce dual-tier verification via `protect` followed by `admin`.

---

## 3. Dependency & Tooling Audit

### Backend Dependencies (`backend/package.json`)
- **Core Framework:** `express@^5.2.1` (Express 5).
- **Database:** `mongoose@^9.4.1` (Mongoose 9).
- **Authentication:** `jsonwebtoken@^9.0.3`, `bcryptjs@^3.0.3`.
- **Validation:** `zod@^4.6.7`.
- **External SDKs:** `@google/generative-ai@^0.24.1`, `cloudinary@^2.9.0`, `nodemailer@^8.0.5`, `razorpay@^2.9.6`.
- **Typings:** `@types/node`, `@types/express`, `@types/jsonwebtoken`, `@types/bcryptjs`, `@types/nodemailer`, `@types/cors`.

### Frontend Dependencies (`frontend/package.json`)
- **Core Framework:** `react@^18.2.0`, `react-dom@^18.2.0`.
- **State & Routing:** `@reduxjs/toolkit@^2.1.0`, `react-redux@^9.1.0`, `react-router-dom@^6.22.0`.
- **Build System:** `react-scripts@5.0.1`.
- **Typings:** `typescript@^5.9.3`, `@types/react@^18.3.32`, `@types/react-dom@^18.3.7`, `@types/node@^26.6.11`.

### Dependency Security Considerations
- **CRA 5 & TypeScript Peer Warning:** `react-scripts@5.0.1` has a legacy optional peer dependency specification for TypeScript `^3 || ^4`. Using TypeScript 5 with CRA 5 works reliably but emits harmless peer dependency warnings during `npm install`.
- **No Vulnerable Script Execution:** All dependencies were inspected for supply-chain integrity.

---

## 4. Secrets & Configuration Hygiene

1. **Environment Configuration:**
   - Environment variables are managed via `backend/.env` and validated at startup using Zod in `backend/src/config/env.ts`.
   - Missing required keys (`MONGO_URI`, `JWT_SECRET`, etc.) fail fast during application boot with descriptive schema validation errors.
2. **Secret Exposure Policy:**
   - No secrets, tokens, or private credentials are hardcoded in application source files or printed in logs/transcripts.
   - Sample configuration values are documented cleanly in `.env.example`.
