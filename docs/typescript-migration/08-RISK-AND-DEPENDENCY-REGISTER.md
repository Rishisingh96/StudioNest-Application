# 08 - RISK REGISTER & DEPENDENCY COMPATIBILITY MATRIX

**Project:** StudioNest — Platform Modernization  
**Audit Author:** Principal Software Architect & Application Security Engineer  
**Date:** November 2026  
**Status:** Complete Risk & Dependency Assessment (Phase 1 Baseline)  

---

## 1. Executive Summary

This register details all technical, operational, and security risks identified across the StudioNest codebase. It classifies issues into **Existing Defects**, **TypeScript Migration Blockers**, **Architectural Improvements**, and **Optional Future Enhancements**.

Furthermore, it delivers an exhaustive compatibility analysis of every backend and frontend package, ensuring that type definition installations during Phase 2 will not introduce compilation or runtime regressions.

---

## 2. Dependency Compatibility & Typing Matrix

### 2.1 Backend Dependencies (`backend/package.json`)

| Package Name | Installed Version | Type Definition Package | Compatibility Analysis & Special Handling |
|---|---|---|---|
| **express** | `^5.2.1` | `@types/express@^5.0.0` | **CRITICAL NOTE:** Express 5 contains different route parameter handling and native async support. Installing `@types/express@^4.x` will cause compiler errors on route signatures. Must install `@types/express@^5.0.0`. |
| **mongoose** | `^9.4.1` | Built-in (Native Types) | **DO NOT INSTALL `@types/mongoose`**. Mongoose 8+ and 9+ include complete native TypeScript definitions. Installing the legacy `@types/mongoose` package will cause duplicate identifier errors. |
| **bcryptjs** | `^3.0.3` | `@types/bcryptjs@^2.4.6` | 100% compatible. Type declarations cover `genSalt`, `hash`, and `compare`. |
| **jsonwebtoken** | `^9.0.3` | `@types/jsonwebtoken@^9.0.8` | 100% compatible. Requires typing `JwtPayload` when decoding tokens in `auth.middleware.ts`. |
| **multer** | `^2.1.1` | `@types/multer@^1.4.12` / Native | **WATCHPOINT:** Multer 2.x beta changes some internal interfaces compared to 1.4.x. If `@types/multer` conflicts with 2.1.1, provide ambient declaration `src/types/multer.d.ts` extending `Express.Request.files`. |
| **cloudinary** | `^2.9.0` | Built-in (Native Types) | Cloudinary SDK v2 ships with built-in TypeScript declarations for `v2.uploader.upload()`. |
| **nodemailer** | `^8.0.5` | `@types/nodemailer@^6.4.17` | Compatible. Supports `Transporter` and `SendMailOptions` interfaces. |
| **@google/generative-ai**| `^0.24.1` | Built-in (Native Types) | Official Google SDK ships with full native types (`GoogleGenerativeAI`, `GenerativeModel`). |
| **razorpay** | `^2.9.6` | Custom `src/types/razorpay.d.ts` | Razorpay official package lacks complete bundled types. An ambient declaration will be provided to type `orders.create()` and HMAC validation. |
| **pdf-parse** | `^2.4.5` | Custom `src/types/pdf-parse.d.ts`| `pdf-parse` v2 has modern class-based API (`new PDFParse({ data: buffer })`). Custom ambient definition required in `src/types/`. |
| **cors** | `^2.8.6` | `@types/cors@^2.8.17` | 100% compatible. |
| **dotenv** | `^17.4.2` | Built-in (Native Types) | 100% compatible. |
| **axios** | `^1.15.2` | Built-in (Native Types) | 100% compatible. |

### 2.2 Frontend Dependencies (`frontend/package.json`)

| Package Name | Installed Version | Type Definition Package | Compatibility Analysis & Special Handling |
|---|---|---|---|
| **react** | `^18.2.0` | `@types/react@^18.2.0` | Fully compatible with React 18 root and hooks. |
| **react-dom** | `^18.2.0` | `@types/react-dom@^18.2.0`| Fully compatible with `createRoot`. |
| **react-router-dom** | `^6.22.0` | Built-in (Native Types) | Ships with complete TypeScript definitions for `useNavigate`, `useParams`, `<Routes>`, `<Route>`. |
| **@reduxjs/toolkit** | `^2.1.0` | Built-in (Native Types) | Fully native TypeScript; exports `createSlice`, `configureStore`, `PayloadAction`. |
| **react-redux** | `^9.1.0` | Built-in (Native Types) | Fully native TypeScript; exports `TypedUseSelectorHook`. |
| **react-scripts** | `5.0.1` | Native CRA Types | CRA 5 automatically handles TypeScript when `tsconfig.json` and `@types/*` are present. |
| **postcss** | `^8.5.13` | Built-in / Build Tool | Build-time CSS processing; no direct runtime typing required. |

---

## 3. Security & Operational Risk Matrix

```
+---------------------------------------------------------------------------------------------------------+
|                                    RISK SEVERITY & IMPACT REGISTER                                      |
+-----+--------+-------------------------------------------------------------+----------------------------+
| ID  | LEVEL  | RISK DESCRIPTION                                            | CATEGORY                   |
+-----+--------+-------------------------------------------------------------+----------------------------+
| R01 | P0     | Arbitrary file deletion via unvalidated path traversal      | Security (Filesystem)      |
| R02 | P0     | Multi-tenant private photo directory leakage                | Security (Data Leakage)    |
| R03 | P0     | Broken album order authorization (missing userId)           | Security (Access Control)  |
| R04 | P0     | Client-side payment spoofing (mock UPI verification)        | Security (Financial)       |
| R05 | P1     | Unbounded multi-file uploads (1000 files/5GB DoS)           | Security (Resource Denial) |
| R06 | P1     | Latent process crash on ESM import statements in CommonJS   | Migration Blocker          |
| R07 | P1     | Local disk accumulation of uploaded product images          | Operational (Disk Leak)    |
| R08 | P2     | Hardcoded localhost:5000 URLs breaking production deploys   | Operational (Networking)   |
| R09 | P2     | Express route naming collision (/api/order vs /api/orders)  | Architecture (Routing)     |
| R10 | P2     | In-memory aggregation of all orders for revenue calculation | Performance (Scalability)  |
| R11 | P3     | Orphaned and broken files cluttering workspace              | Code Quality               |
+-----+--------+-------------------------------------------------------------+----------------------------+
```

---

## 4. Comprehensive Categorized Risk Breakdown

### Category A: Existing Defects

#### Risk R01: Path Traversal Vulnerability (P0)
- **File:** `backend/controllers/albumImageUpload.controller.js`
- **Root Cause:** Direct invocation of `fs.unlinkSync(path.join('uploads/album-images', req.params.filename))`.
- **Exploitation Scenario:** A malicious user issues `DELETE /api/album-images/..%2F..%2Fserver.js`. The server resolves the path and unlinks the server entrypoint, permanently crashing the application.
- **Remediation Action:**
  1. Strip all directory navigation characters with `path.basename()`.
  2. Whitelist permitted alphanumeric characters with regex `^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$`.
  3. Verify resolved path begins with the absolute authorized upload directory:
     ```typescript
     const safePath = path.resolve(UPLOAD_DIR, path.basename(filename));
     if (!safePath.startsWith(path.resolve(UPLOAD_DIR))) {
       throw new ForbiddenError('Path traversal attempt detected');
     }
     ```

#### Risk R02: Multi-Tenant Photo Leakage (P0)
- **File:** `backend/controllers/albumImageUpload.controller.js`
- **Root Cause:** `fs.readdirSync('uploads/album-images/')` returns all files present on disk to any caller.
- **Remediation Action:** Discontinue directory scraping. Store uploaded file metadata in MongoDB with a mandatory `userId` reference. Scrape exclusively from `{ userId: req.user._id }`.

#### Risk R03: Broken Album Order Authorization (P0)
- **File:** `backend/models/AlbumOrder.js`, `backend/controllers/albumOrder.controller.js`
- **Root Cause:** Schema lacks `userId` field; controller does not store user ID on create, and queries a nonexistent field.
- **Remediation Action:** Add `userId` to `AlbumOrder` schema, attach `req.user._id` on insert, and verify `order.userId.equals(req.user._id)` before read/update/delete.

#### Risk R04: Payment Gateway Spoofing (P0)
- **File:** `backend/controllers/paymentController.js`
- **Root Cause:** Payment verification is completely simulated without Razorpay signature checking.
- **Remediation Action:** Integrate Razorpay SDK `crypto.createHmac('sha256', secret).update(body).digest('hex')` and verify webhook or client signatures before marking orders paid.

#### Risk R05: Unbounded Multi-File Upload DoS (P1)
- **File:** `backend/controllers/albumImageUpload.controller.js`
- **Root Cause:** Multer middleware accepts `upload.array('images', 1000)` with 5MB limits.
- **Remediation Action:** Enforce max 20 files per batch and 50MB aggregate limit per request.

---

### Category B: TypeScript Migration Blockers

#### Risk R06: CommonJS / ESM Module Syntax Conflict (P1)
- **Files:** `backend/config/multer.js`, `backend/routes/calculateRoutes.js`, `backend/routes/order.routes.js`, `backend/routes/upload.routes.js`, `backend/controllers/order.controller.js`, `backend/services/AlbumCreation/order.service.js`
- **Root Cause:** Files use ES module keywords (`import`, `export default`) while `package.json` specifies `"type": "commonjs"`.
- **Impact:** Any attempt to import these files into the TypeScript build tree without converting or deleting them will produce compiler or runtime errors.
- **Remediation Action:** Delete broken unregistered files and transpile valid modules to CommonJS target.

#### Risk R12: Express 5 Request Extension Typing (P1)
- **Root Cause:** In Express 5, `req.user` does not exist on the base `Request` interface. Passing untyped `req.user` in TypeScript with `"strict": true` results in `TS2339: Property 'user' does not exist on type 'Request'`.
- **Remediation Action:** Use TypeScript declaration merging in `backend/src/types/express.d.ts`:
  ```typescript
  import { IUserDocument } from '../models/user.model';
  declare global {
    namespace Express {
      interface Request {
        user?: IUserDocument;
      }
    }
  }
  ```

---

### Category C: Architecture Improvements

#### Risk R08: Hardcoded Network Endpoints in Frontend (P2)
- **Files:** `Chatbot.jsx`, `NotesPrinting.jsx`, `Photocopy.jsx`, `PhotoPrinting.jsx`
- **Root Cause:** Hardcoded `http://localhost:5000/`.
- **Remediation Action:** Centralize all API calls through a typed `apiClient.ts` utilizing relative paths `/api/...` in dev (via CRA proxy) and `process.env.REACT_APP_API_URL` in production.

#### Risk R10: In-Memory Analytics Aggregation Bottleneck (P2)
- **File:** `backend/controllers/analyticsController.js`
- **Root Cause:** `Order.find({})` followed by in-memory `.reduce()` loads all orders into heap memory.
- **Remediation Action:** Replace with MongoDB `$group` aggregation pipeline:
  ```typescript
  const [stats] = await Order.aggregate([
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$totalAmount' },
        totalOrders: { $sum: 1 }
      }
    }
  ]);
  ```

---

### Category D: Optional Future Enhancements

1. **Vite Migration:** Migrate from Create React App to Vite 5+ after the TypeScript migration is 100% verified to achieve faster HMR and smaller bundle sizes.
2. **ESM Backend Migration:** Transition Node.js runtime from CommonJS to native ECMAScript Modules (`"type": "module"`) once dependencies fully support it.
3. **Database Caching:** Introduce Redis caching for product catalog queries (`GET /api/products`).
4. **Rate Limiting:** Implement `express-rate-limit` across authentication and AI chat endpoints.
