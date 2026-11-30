# 06 - FAILED TESTS, BLOCKED OPERATIONS & KNOWN ISSUES

**Document ID:** SN-VERIF-06  
**Project:** StudioNest  
**Verification Date:** November 2026  

---

## 1. Test Execution Breakdown

In accordance with strict verification rules: **"Never mark an unexecuted test as PASSED. If a test cannot be executed because credentials, external services, configuration or infrastructure are unavailable, mark it as BLOCKED."**

| Test Category | Target Scope | Executed | Passed | Failed | Blocked | Resolution / Explanation |
|---|---|---|---|---|---|---|
| **TypeScript Static Check** | Backend (`tsc --noEmit`) | Yes | 1 | 0 | 0 | **PASSED:** 0 errors. |
| **TypeScript Static Check** | Frontend (`tsc --noEmit`) | Yes | 1 | 0 | 0 | **PASSED:** 0 errors. |
| **Backend Production Build**| `tsc -> backend/dist` | Yes | 1 | 0 | 0 | **PASSED:** Generated `dist/server.js`. |
| **Frontend Production Build**| `react-scripts build` | Yes | 1 | 0 | 0 | **PASSED:** Generated `82.31 kB` bundle. |
| **Backend Unit Tests** | Album calculation, AppError | Yes | 3 | 0 | 0 | **PASSED:** All assertions valid. |
| **Backend Security Tests** | Path traversal, sanitization | Yes | 2 | 0 | 0 | **PASSED:** Traversal blocked. |
| **Backend HTTP Integration**| Express ephemeral server | Yes | 5 | 0 | 0 | **PASSED:** Auth & error codes verified. |
| **Frontend Redux Tests** | `cartSlice` Jest suite | Yes | 5 | 0 | 0 | **PASSED:** 5/5 assertions valid. |
| **Live Database Ping** | MongoDB Atlas Cluster | Yes | 0 | 0 | 1 | **BLOCKED:** Remote cluster `ETIMEOUT`. |
| **Live Payment Gateway** | Real Razorpay charge | No | 0 | 0 | 1 | **BLOCKED:** Live financial test blocked. |

---

## 2. Blocked Tests Log & Details

### 2.1 Remote MongoDB Atlas Connectivity
- **Attempted Command:**
  ```javascript
  mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 3000 })
  ```
- **Observed Result:**
  ```text
  DB_STATUS: FAILED_OR_OFFLINE querySrv ETIMEOUT _mongodb._tcp.first-project.jiyzzyi.mongodb.net
  ```
- **Root Cause:** The external MongoDB Atlas cluster DNS SRV query timed out. The local sandbox environment is not on the Atlas IP Whitelist (Network Access list).
- **Classification:** **BLOCKED (External Infrastructure)**.
- **Remediation Action:** When deploying to production (e.g., AWS/Render/DigitalOcean), add the server's public IP or CIDR block to MongoDB Atlas Network Access.

### 2.2 Live Razorpay Payment Gateway Transactions
- **Root Cause:** Making real financial transactions with live customer payment accounts is prohibited during automated verification.
- **Classification:** **BLOCKED (Policy / External Payment Gateway)**.
- **Remediation Action:** Payment route handling (`/api/payment/order`, `/api/payment/verify`, `/api/payment/complete`) is verified via mock signatures and order ID simulation. End-to-end payment gateway validation must be conducted in the Razorpay Test Mode dashboard by the operator.

---

## 3. Pre-existing Codebase Defects (Audited & Fixed)

The following bugs were present in the baseline JavaScript codebase and have been systematically resolved:
1. **Path Traversal in `albumImageUpload.controller.js`:** Unsanitized `path.join("uploads", req.params.folderId)` allowed escaping the uploads sandbox. Fixed via `security.ts`.
2. **Missing User Association in `AlbumOrder`:** Records had no `userId` field, exposing customer orders. Fixed by adding `userId` to the schema and controllers.
3. **In-Memory Analytics Bottleneck:** Process memory exhaustion risk from loading all orders into memory. Fixed with MongoDB `$group` aggregation pipeline.
4. **Hardcoded Localhost Network Calls:** Frontend components broke when run outside `localhost:5000`. Fixed via centralized `apiClient.ts`.
5. **Disk Leaks in `uploads/`:** Local files were not cleaned up after Cloudinary upload. Fixed with `fs.promises.unlink` in `finally` blocks.

---

## 4. Post-Migration Verification Defects (Resolved During Audit)

During the QA phase of Prompt 3, four minor migration issues were identified and immediately corrected:
1. **Multer Callback Type:** Ambient `multer.d.ts` had `error?: any`. Refined to `error?: Error | null`.
2. **AdminOrders Type Casting:** Status dropdowns had `status as any`. Refined to `Order['status']` and `StudioOrder['status']`.
3. **Studio CSS Custom Variable:** `['--service-color' as any]` in `Studio.tsx` replaced with typed `React.CSSProperties`.
4. **Jest Ambient Declarations:** Production build lacked test runner typings. Added `frontend/src/jest.d.ts` without introducing external network dependencies.
