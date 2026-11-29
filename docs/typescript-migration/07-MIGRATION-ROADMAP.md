# 07 - STEP-BY-STEP TYPESCRIPT MIGRATION ROADMAP

**Project:** StudioNest — Full-Stack TypeScript Migration  
**Audit Author:** Principal Software Architect & Migration Specialist  
**Date:** November 2026  
**Status:** Implementation Blueprint & Phased Execution Plan  

---

## 1. Migration Philosophy & Safety Guardrails

A successful TypeScript migration must never disrupt existing application functionality, break database integrity, or trigger runtime regressions. The migration plan is structured into **10 sequential, dependency-ordered phases**.

### Core Execution Rules:
1. **Zero Downtime / Zero Regressive Edits:** No business logic is rewritten purely for styling during the type conversion.
2. **Strict Incremental Verification:** Each phase must achieve 100% type-checking (`tsc --noEmit`) and zero syntax errors before proceeding to the subsequent phase.
3. **Bottom-Up Migration:** Shared utilities, types, configurations, and database models are converted first. Services follow next, then controllers, and finally route assemblies.
4. **No Premature Build System Swaps:** We maintain Node.js CommonJS compilation for the backend and Create React App 5 for the frontend throughout the migration.

---

## 2. Phased Migration Execution Plan

```mermaid
flowchart TD
    P1[Phase 1: Project Audit & Architectural Baseline] --> P2[Phase 2: Tooling Setup & Dependency Installation]
    P2 --> P3[Phase 3: Backend Core Types, Models & Configurations]
    P3 --> P4[Phase 4: Backend Middleware, Utilities & Services]
    P4 --> P5[Phase 5: Backend Controllers & Express Route Assembly]
    P5 --> P6[Phase 6: Frontend TypeScript Setup & State Infrastructure]
    P6 --> P7[Phase 7: Frontend Shared UI Components & Layouts]
    P7 --> P8[Phase 8: Frontend Core Feature Pages Shop & Cart]
    P8 --> P9[Phase 9: Frontend Studio Services & Admin Dashboard]
    P9 --> P10[Phase 10: End-to-End Verification & Dead Code Removal]
```

---

### Phase 1: Project Audit & Architectural Baseline (CURRENT PHASE)
- **Status:** **COMPLETE**
- **Deliverables:** Exhaustive audit of all 86 files, security vulnerability cataloging, API inventory, database entity relationship diagrams, and target architecture blueprints in `docs/typescript-migration/`.
- **Exit Gate:** Client and architectural approval to proceed to Phase 2.

---

### Phase 2: Tooling Setup & Dependency Installation
- **Goals:** Install required TypeScript compiler packages and type declarations without altering any application code.
- **Backend Installations:**
  ```bash
  cd backend
  npm install --save-dev typescript @types/node @types/express @types/cors @types/bcryptjs @types/jsonwebtoken @types/nodemailer @types/multer @types/pdf-parse ts-node nodemon
  npm install zod
  ```
- **Frontend Installations:**
  ```bash
  cd frontend
  npm install --save-dev typescript @types/node @types/react @types/react-dom @types/react-router-dom
  ```
- **Configuration Creation:**
  - Create `backend/tsconfig.json` with strict mode and CommonJS output.
  - Create `frontend/tsconfig.json` conforming to CRA specifications.
  - Update `backend/package.json` build scripts: `"build": "tsc"`, `"dev": "nodemon --watch src --exec ts-node src/server.ts"`.
- **Exit Gate:** `tsc --version` runs cleanly in both directories; dependencies resolve without conflicts.

---

### Phase 3: Backend Core Types, Models & Configurations
- **Execution Order:**
  1. `src/types/express.d.ts` (Augment `Express.Request` with `user?: IUserDocument`).
  2. `src/config/env.ts` (Zod schema validating `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLOUDINARY_*`, etc.).
  3. `src/config/db.ts` (`.js` -> `.ts`).
  4. `src/config/cloudinary.ts` (`.js` -> `.ts`).
  5. `src/config/gemini.ts` (`.js` -> `.ts`).
  6. `src/models/user.model.ts` (Define `IUserDocument`, Mongoose schema, model export).
  7. `src/models/product.model.ts` (Define `IProductDocument`, Mongoose schema, model export).
  8. `src/models/order.model.ts` (Define `IOrderDocument`, Mongoose schema, model export).
  9. `src/models/studioOrder.model.ts` (Consolidate `Studio.js` and `DocumentOrder.js`).
  10. `src/models/album.model.ts` (Define `IAlbumDocument`, Mongoose schema, model export).
  11. `src/models/albumOrder.model.ts` (Define `IAlbumOrderDocument`, attach missing `userId`).
  12. `src/models/review.model.ts` (Typed schema preserved for future review feature).
- **Exit Gate:** `tsc --noEmit` succeeds across all configuration and model files.

---

### Phase 4: Backend Middleware, Utilities & Services
- **Execution Order:**
  1. `src/utils/appError.ts` (Custom typed operational error hierarchy: `AppError`, `BadRequestError`, etc.).
  2. `src/utils/security.ts` (Path traversal sanitizer `sanitizeFilename`, file validators).
  3. `src/utils/albumCalculation.ts` (`.js` -> `.ts` typed pure function).
  4. `src/utils/email.ts` (Typed Nodemailer wrapper with graceful error handling).
  5. `src/middleware/auth.middleware.ts` (Typed `protect` and `admin` functions).
  6. `src/middleware/upload.middleware.ts` (Memory and disk Multer storage setups with typed filters).
  7. `src/middleware/validate.middleware.ts` (Generic Zod request validation middleware).
  8. `src/middleware/error.middleware.ts` (Centralized Express 4-param error handler).
  9. `src/modules/auth/auth.service.ts` (Registration, login, password comparison, token generation).
  10. `src/modules/products/product.service.ts` (Product queries and Cloudinary image handling).
  11. `src/modules/orders/order.service.ts` (Order persistence, stock verification, confirmation emails).
  12. `src/modules/payments/payment.service.ts` (Razorpay order generation and HMAC signature check).
  13. `src/modules/studio/upload.service.ts` (PDF page counting with typed `pdf-parse` wrapper).
  14. `src/modules/studio/studio.service.ts` (Consolidated printing order logic).
  15. `src/modules/albums/album.service.ts` (Album catalog queries and calculations).
  16. `src/modules/analytics/analytics.service.ts` (Optimized MongoDB aggregation pipelines).
  17. `src/modules/chat/chat.service.ts` (Google Gemini generative AI integration).
- **Exit Gate:** All core services compile cleanly with zero `any` types.

---

### Phase 5: Backend Controllers & Express Route Assembly
- **Execution Order:**
  1. Module Controllers:
     - `src/modules/auth/auth.controller.ts`
     - `src/modules/products/product.controller.ts`
     - `src/modules/orders/order.controller.ts`
     - `src/modules/payments/payment.controller.ts`
     - `src/modules/analytics/analytics.controller.ts`
     - `src/modules/studio/studio.controller.ts`
     - `src/modules/albums/album.controller.ts`
     - `src/modules/albums/albumOrder.controller.ts`
     - `src/modules/albums/albumImage.controller.ts`
     - `src/modules/chat/chat.controller.ts`
  2. Module Routes:
     - Assemble typed `express.Router()` files for each domain module.
  3. Application Bootstrap:
     - Create `src/app.ts` (Assemble Express app, CORS, parsers, route mounting, centralized error middleware).
     - Create `src/server.ts` (Connect DB, listen on port, attach SIGINT/SIGTERM handlers).
  4. Seed Scripts:
     - Convert `seed.js` and `albumSeeds.js` into typed `src/scripts/seed.ts`.
- **Exit Gate:** Backend builds cleanly (`npm run build` generates `dist/`). Server boots and health/auth endpoints respond successfully.

---

### Phase 6: Frontend TypeScript Setup & State Infrastructure
- **Execution Order:**
  1. Add `frontend/tsconfig.json` and verify CRA TypeScript loader.
  2. Create `src/types/domain.types.ts` (Define `IUser`, `IProduct`, `ICartItem`, `IOrder`, `IStudioOrder`, `IAlbum`).
  3. Create `src/services/apiClient.ts` (Base HTTP client injecting JWT Bearer tokens and managing error normalization).
  4. Convert `src/redux/store.js` -> `src/redux/store.ts` (Export `RootState` and `AppDispatch`).
  5. Convert `src/hooks/useAppDispatch.ts` & `src/hooks/useAppSelector.ts` (Typed Redux hooks).
  6. Convert `src/features/cart/slices/cartSlice.js` -> `cartSlice.ts`.
  7. Convert `src/context/AuthContext.jsx` -> `src/context/AuthContext.tsx`.
- **Exit Gate:** Global state and API client compile with strict typing; test dispatch works.

---

### Phase 7: Frontend Shared UI Components & Layouts
- **Execution Order:**
  1. Create typed common UI components: `Button.tsx`, `Input.tsx`, `Modal.tsx`, `Spinner.tsx`.
  2. Convert `src/components/Navbar.jsx` -> `src/components/layout/Navbar.tsx`.
  3. Convert `src/components/Footer.jsx` -> `src/components/layout/Footer.tsx`.
  4. Convert `src/components/ProductCard.jsx` -> `src/features/products/components/ProductCard.tsx`.
  5. Convert `src/components/Chatbot.jsx` -> `src/features/chat/components/Chatbot.tsx` (Eliminate hardcoded `localhost:5000` URL).
- **Exit Gate:** All shared layout and UI elements render cleanly without TypeScript errors.

---

### Phase 8: Frontend Core Feature Pages (Shop, Cart, Auth)
- **Execution Order:**
  1. `src/features/auth/pages/Login.tsx` & `Register.tsx`
  2. `src/features/products/pages/Shop.tsx` & `ProductDetail.tsx`
  3. `src/features/cart/pages/Cart.tsx`
  4. `src/features/checkout/pages/Checkout.tsx` & `OrderSuccess.tsx`
  5. `src/features/profile/pages/Profile.tsx` (Add unified order history display)
  6. Static informational views: `About.tsx`, `Disclaimer.tsx`, `ReturnPolicy.tsx`.
- **Exit Gate:** E-commerce customer shopping flow compiles and tests cleanly end-to-end.

---

### Phase 9: Frontend Studio Services & Admin Dashboard
- **Execution Order:**
  1. `src/features/studio/data/servicesData.ts` (Typed studio metadata).
  2. `src/features/studio/pages/StudioLanding.tsx`, `DocumentHub.tsx`, `PhotoAlbumHub.tsx`.
  3. `src/features/studio/services/NotesPrinting.tsx` (Replace hardcoded URLs with `studioApi.calculatePages`).
  4. `src/features/studio/services/Photocopy.tsx` (Replace hardcoded URLs with `studioApi.calculatePages`).
  5. `src/features/studio/services/PhotoPrinting.tsx` (Type sections and passport combos).
  6. `src/features/studio/services/AlbumCreation.tsx` (Hook genuine order placement to `albumApi.createAlbumOrder`).
  7. Admin Views:
     - `src/features/admin/pages/AdminDashboard.tsx`
     - `src/features/admin/pages/AdminProducts.tsx` & `AddProduct.tsx` & `EditProduct.tsx`
     - `src/features/admin/pages/AdminOrders.tsx` (Add album orders table)
     - `src/features/admin/pages/AdminUsers.tsx`
  8. Main Router: `src/App.tsx` & `src/index.tsx`.
- **Exit Gate:** Complete frontend application compiles cleanly under `react-scripts build`.

---

### Phase 10: End-to-End Verification & Dead Code Removal
- **Execution Order:**
  1. Run automated build tests:
     - Backend: `npm run build` in `backend/`
     - Frontend: `npm run build` in `frontend/`
  2. Execute end-to-end API integration tests across all 10 domain flows.
  3. Verify security fixes (Path traversal test on image delete, user order scoping).
  4. Safely delete superseded legacy JavaScript files (`category.js`, `DocumentOrder.js`, orphaned routes).
  5. Commit Phase 2 results.
- **Exit Gate:** Production build succeeds with 0 compile errors, 0 runtime warnings, and 0 remaining `.js`/`.jsx` files in `src/`.

---

## 3. Rollback & Safety Mechanisms

To ensure complete safety during execution:
1. **Git Branch Isolation:** The migration must occur on a dedicated feature branch: `feature/typescript-migration`. The working `main` branch remains untouched.
2. **Atomic Commits Per Phase:** Each phase (Phase 2 through Phase 9) will be committed independently only after its specific Exit Gate passes. If any phase encounters an unforeseen blocker, reverting to the previous phase's commit is instantaneous.
3. **Dual-Run Verification:** At the end of Phase 5 (Backend TS Complete), the new TypeScript backend can be tested against the original JavaScript frontend to prove 100% backward API compatibility before touching frontend code.
