# 01 - COMPLETE PROJECT AUDIT: STUDIONEST PLATFORM

**Project:** StudioNest — Multi-Service Studio & E-Commerce Platform  
**Audit Author:** Principal Software Architect & Migration Specialist  
**Date:** November 2026  
**Status:** Complete Initial Audit (Phase 1 Baseline)  

---

## 1. Executive Summary

StudioNest is an existing full-stack hybrid web platform combining a standard retail e-commerce catalog with specialized digital studio and on-demand printing workflows. The platform facilitates physical product sales, custom photo album creation with sheet and price formulas, automated document printing (notes printing with page count parsing, photocopying, lamination), large-scale photo printing across custom sizing and passport photo combos, and an AI customer support assistant powered by Google Gemini.

The purpose of this audit is to provide an uncompromised, ground-truth inventory of the existing JavaScript and JSX codebases, uncover architectural debt, identify security vulnerabilities, map frontend-backend integrations, and lay down an enterprise-grade blueprint for migrating the platform to TypeScript (`.ts` and `.tsx`).

### Core Technology Stack (Verified Against Source)

| Layer | Declared / Assumed | Actual In Source Code | Verification Details |
|---|---|---|---|
| **Backend Runtime** | Node.js CommonJS | Node.js CommonJS (`"type": "commonjs"`) | Verified in `backend/package.json` (`"type": "commonjs"`, `main: "index.js"`). Several rogue files mistakenly use ESM `import`/`export`. |
| **Backend Framework** | Express 5 | Express `^5.2.1` | Mounted in `backend/server.js`. Uses native Express 5 promise handling. |
| **Database ODM** | Mongoose 9 | Mongoose `^9.4.1` | Connection via `backend/config/db.js` using `mongoose.connect(process.env.MONGO_URI)`. |
| **Authentication** | JWT + bcryptjs | `jsonwebtoken: ^9.0.3`, `bcryptjs: ^3.0.3` | Bearer token authentication verified in `backend/middleware/authMiddleware.js`. |
| **File Storage** | Cloudinary + Multer | `cloudinary: ^2.9.0`, `multer: ^2.1.1` | Multer used in both memory storage and disk storage modes (`uploads/`). Cloudinary v2 configured in `backend/config/cloudinary.js`. |
| **AI Integration** | Google Gemini | `@google/generative-ai: ^0.24.1` | Configured in `backend/config/geminiConfig.js` (`gemini-1.5-flash`). |
| **Payments** | Razorpay (Claimed) | Mock QR UPI Simulation | `razorpay: ^2.9.6` is in `package.json`, but `paymentController.js` completely simulates payments via dummy QR image and static success callbacks. |
| **Document Parsing** | pdf-parse | `pdf-parse: ^2.4.5` | Implemented in `backend/services/document/uploadService.js` using `new PDFParse({ data: file.buffer })`. |
| **Frontend Runtime** | React 18 | `react: ^18.2.0`, `react-dom: ^18.2.0` | Bootstrapped via React 18 `createRoot` in `frontend/src/index.js`. |
| **Build Tooling** | Create React App (CRA 5) | `react-scripts: 5.0.1` | Configured with `browserslist` and `"proxy": "http://localhost:5000"`. |
| **Frontend State** | Redux Toolkit + Context | `@reduxjs/toolkit: ^2.1.0`, `react-redux: ^9.1.0`, `AuthContext` | Global shopping cart managed via Redux Toolkit (`cartSlice.js`). User session managed via `AuthContext.jsx`. |
| **Routing** | React Router v6 | `react-router-dom: ^6.22.0` | Standard declarative routes declared in `frontend/src/App.jsx`. |

---

## 2. Source Code Inventory & Line Counts

Excluding generated build directories (`frontend/build/`), dependencies (`node_modules/`), and runtime uploads (`backend/uploads/`), the application consists of the following exact file inventory:

### Summary Metrics

- **Total Inspected Files:** 86 tracked repository files
- **Total Backend JavaScript Source Files:** 38 files
- **Total Frontend JSX/JS Source Files:** 44 files
- **Frontend CSS Style Sheets:** 8 files
- **Configuration & Environment Files:** 6 files (`package.json`, `package-lock.json`, `eslint.config.js`, `.env`, `.env.example`, `.gitignore`)
- **Documentation & Test Specs:** 4 files (`README.md`, `REDMI_ALL_FEATURE.md`, `StudioNest_Postman_Collection.json`, `test.txt`)

### Detailed Breakdown by Layer

#### A. Backend Source Breakdown (38 Files)
1. **Server Entry & Seed Scripts (3 files):**
   - `backend/server.js` (Express application initialization, middleware pipeline, static serving, port binding)
   - `backend/seed.js` (Database seeding for Admin account and default products)
   - `backend/seeds/albumSeeds.js` (Detailed album catalog definitions with dummy sample pictures)
2. **Configuration Modules (4 files):**
   - `backend/config/db.js` (MongoDB connection wrapper)
   - `backend/config/cloudinary.js` (Cloudinary SDK v2 credential configuration)
   - `backend/config/geminiConfig.js` (Google Generative AI client instantiation)
   - `backend/config/multer.js` (**BROKEN/ORPHANED**: Uses ESM `import`/`export` in CommonJS)
3. **Mongoose Database Schemas (9 files):**
   - `backend/models/User.js` (User credentials, roles, timestamps)
   - `backend/models/Product.js` (Store products, inventory, pricing, ratings)
   - `backend/models/Order.js` (E-commerce cart order details, address, paymentId)
   - `backend/models/Album.js` (Photo album product types, sheet pricing, imagesPerSheet)
   - `backend/models/AlbumOrder.js` (Album printing order records — missing user relationship)
   - `backend/models/Studio.js` (Document and studio order records: notes printing, photocopy, lamination, photo printing)
   - `backend/models/DocumentOrder.js` (**ORPHANED/UNUSED**: Legacy document schema superseded by `Studio.js`)
   - `backend/models/Review.js` (**ORPHANED/UNUSED**: Review schema with no active controller or routes)
   - `backend/models/categoryschema.js` (**BROKEN/ORPHANED**: Missing `require('mongoose')`, causes runtime ReferenceError)
4. **Middlewares (4 files):**
   - `backend/middleware/authMiddleware.js` (`protect` Bearer JWT verification, `admin` role check)
   - `backend/middleware/adminMiddleware.js` (Redundant duplicate of `admin` role check)
   - `backend/middleware/fileDataMiddleware.js` (`handleFileData` stringified JSON parser)
   - `backend/middleware/upload.js` (`uploadMultiple` multer memoryStorage for PDFs and images)
5. **Controllers (15 files):**
   - `backend/controllers/authController.js` (User register, login, user listing, OTP email dispatch)
   - `backend/controllers/productController.js` (Product CRUD, Cloudinary upload)
   - `backend/controllers/orderController.js` (E-commerce order creation, user order retrieval, admin order listing and status updates)
   - `backend/controllers/order.controller.js` (**ORPHANED/BROKEN**: ESM syntax, calls unregistered service)
   - `backend/controllers/paymentController.js` (Mock QR UPI order creation, simulated verification, simulated completion)
   - `backend/controllers/analyticsController.js` (Admin metrics aggregator: orders, products, users, revenue)
   - `backend/controllers/documentOrderController.js` (Studio order placement, user order listing, admin management)
   - `backend/controllers/uploadController.js` (File upload and automated PDF page count processing)
   - `backend/controllers/album.controller.js` (Album CRUD operations, live price calculation)
   - `backend/controllers/albumCheckout.controller.js` (Album sheet and price calculation endpoint)
   - `backend/controllers/albumOrder.controller.js` (Album order CRUD and admin listing)
   - `backend/controllers/albumImageUpload.controller.js` (Multer disk storage upload for album images, local deletion, filesystem directory listing)
   - `backend/controllers/albumJsonUpload.controller.js` (JSON-only image URL album order creation)
   - `backend/controllers/chatController.js` (Gemini AI chat proxy)
   - `backend/controllers/category.js` (**BROKEN/ORPHANED**: Malformed script using undefined `app` and `Category`)
6. **Routes (15 files):**
   - `backend/routes/authRoutes.js` (Mounted at `/api/auth`)
   - `backend/routes/productRoutes.js` (Mounted at `/api/products`)
   - `backend/routes/orderRoutes.js` (Mounted at `/api/orders`)
   - `backend/routes/paymentRoutes.js` (Mounted at `/api/payment`)
   - `backend/routes/analyticsRoutes.js` (Mounted at `/api/analytics`)
   - `backend/routes/documentOrderRoutes.js` (Mounted at BOTH `/api/upload` and `/api/orders/document`)
   - `backend/routes/album.routes.js` (Mounted at `/api/albums`)
   - `backend/routes/albumCheckout.routes.js` (Mounted at `/api/order`)
   - `backend/routes/albumOrder.routes.js` (Mounted at `/api/album-orders`)
   - `backend/routes/albumImageUpload.routes.js` (Mounted at `/api/album-images`)
   - `backend/routes/albumJson.routes.js` (Mounted at `/api/album-json`)
   - `backend/routes/chatRoutes.js` (Mounted at `/api/chat`)
   - `backend/routes/calculateRoutes.js` (**UNREGISTERED**: ESM syntax, typo in handler invocation)
   - `backend/routes/order.routes.js` (**UNREGISTERED**: ESM syntax, unused duplicate)
   - `backend/routes/upload.routes.js` (**UNREGISTERED**: ESM syntax, undefined upload middleware)
7. **Services (6 files):**
   - `backend/services/geminiService.js` (Google Generative AI prompt construction and response execution)
   - `backend/services/AlbumCreation/album.service.js` (Album catalog defaults, local image mapping, price calculations, DB queries)
   - `backend/services/AlbumCreation/order.service.js` (**ORPHANED/BROKEN**: ESM syntax, unimported model)
   - `backend/services/document/documentService.js` (Payload formatting and validation for studio orders)
   - `backend/services/document/studioOrderService.js` (Studio model persistence and querying logic)
   - `backend/services/document/uploadService.js` (Buffer-based PDF page inspection via `pdf-parse`)
8. **Utilities (2 files):**
   - `backend/utils/calculateAlbum.js` (`calculateSheetsAndPrice` mathematical sheet calculation)
   - `backend/utils/sendEmail.js` (Nodemailer Gmail SMTP dispatcher)

#### B. Frontend Source Breakdown (52 Files in `src/`)
1. **Application Bootstrap & Root (2 files):**
   - `frontend/src/index.js` (React DOM root, Redux Provider, AuthProvider)
   - `frontend/src/App.jsx` (Client-side routing table, navigation layout)
2. **State Management & Contexts (3 files):**
   - `frontend/src/redux/store.js` (Redux Toolkit store configuration)
   - `frontend/src/redux/cartSlice.js` (Shopping cart slice with `localStorage` persistence)
   - `frontend/src/context/AuthContext.jsx` (Authentication state context with `localStorage` persistence)
3. **Shared Components (5 files):**
   - `frontend/src/components/Navbar.jsx` (Header navigation, user menu, cart counter)
   - `frontend/src/components/Footer.jsx` (Footer links and copyright)
   - `frontend/src/components/ProductCard.jsx` (E-commerce product thumbnail card)
   - `frontend/src/components/Chatbot.jsx` (Interactive AI chat widget)
   - `frontend/src/components/Chatbot.css` (Styles for chatbot overlay)
4. **Core Pages (13 files):**
   - `frontend/src/pages/Home.jsx` (Landing page with featured products and chatbot)
   - `frontend/src/pages/Shop.jsx` (Full product catalog with live search)
   - `frontend/src/pages/ProductDetail.jsx` (Product details, stock status, add-to-cart action)
   - `frontend/src/pages/Cart.jsx` (Shopping cart review, quantity adjustment, total calculation)
   - `frontend/src/pages/Checkout.jsx` (Delivery address collection, mock UPI QR payment initiation)
   - `frontend/src/pages/OrderSuccess.jsx` (Post-checkout confirmation screen)
   - `frontend/src/pages/Login.jsx` (User sign-in form)
   - `frontend/src/pages/Register.jsx` (User registration form with email OTP notice)
   - `frontend/src/pages/Profile.jsx` (User dashboard displaying account info, e-commerce orders, and document orders)
   - `frontend/src/pages/About.jsx` (Author profile and platform overview)
   - `frontend/src/pages/Disclaimer.jsx` (Site legal disclaimer)
   - `frontend/src/pages/ReturnPolicy.jsx` (Return and refund policy)
   - `frontend/src/pages/Studio.jsx` (Service Studio landing directory)
5. **Service Landing Pages (4 files):**
   - `frontend/src/pages/services/DocumentService.jsx` (Document services hub)
   - `frontend/src/pages/services/PhotoAlbumService.jsx` (Photo & album services hub)
   - `frontend/src/pages/services/EventPrintingService.jsx` (Event printing hub — subservice clicks unrouted)
   - `frontend/src/pages/services/GiftPrintingService.jsx` (Gift printing hub — subservice clicks unrouted)
6. **Studio Sub-Service Implementations (10 files):**
   - `frontend/src/pages/studio/document/NotesPrinting.jsx` (Active: PDF file upload, automatic page counting, color/BW selection, pricing, order submission)
   - `frontend/src/pages/studio/document/Photocopy.jsx` (Active: Document upload, page calculation, copy quantity multiplier, order submission)
   - `frontend/src/pages/studio/document/PhotoPrinting.jsx` (Active: Multi-photo uploader, passport photo combo selection, size options, pricing matrix, order submission)
   - `frontend/src/pages/studio/Photo and Album Service/AlbumCreation.jsx` (Active: Interactive album selector, local preview carousel, file uploader, live sheet/price calculator)
   - `frontend/src/pages/studio/Photo and Album Service/DigitalRestoration.jsx` (**STUB**: Unrouted 181-byte placeholder)
   - `frontend/src/pages/studio/Custom Design and Event Printing/BannerPoster.jsx` (**EMPTY**: 0-byte blank file)
   - `frontend/src/pages/studio/Custom Design and Event Printing/EventMaterials.jsx` (**STUB**: Unrouted 169-byte placeholder)
   - `frontend/src/pages/studio/Custom Design and Event Printing/InvitationCard.jsx` (**STUB**: Unrouted 171-byte placeholder)
   - `frontend/src/pages/studio/Custom Gift Printing/CustomMugs.jsx` (**STUB**: Unrouted 165-byte placeholder)
   - `frontend/src/pages/studio/Custom Gift Printing/TShirtPrinting.jsx` (**STUB**: Unrouted 169-byte placeholder)
7. **Admin Dashboard Pages (6 files):**
   - `frontend/src/admin/AdminDashboard.jsx` (Overview metrics: total orders, products, users, revenue)
   - `frontend/src/admin/AdminOrders.jsx` (Order management for both retail orders and document orders)
   - `frontend/src/admin/AdminProducts.jsx` (Product table with delete and edit links)
   - `frontend/src/admin/AdminUsers.jsx` (Registered users directory)
   - `frontend/src/admin/AddProduct.jsx` (Product creation form with Cloudinary image upload)
   - `frontend/src/admin/EditProduct.jsx` (Product edit form with optional image replacement)
8. **Data and API Services (2 files):**
   - `frontend/src/data/servicesData.js` (Static metadata configuration for all studio services and subservices)
   - `frontend/src/services/categoryService.js` (**ORPHANED**: Unused helper fetching `/api/categories`)
9. **Stylesheets (7 files in `styles/`):**
   - `frontend/src/styles/global.css` (CSS variables, resets, button styling, layout bounds)
   - `frontend/src/styles/navbar.css` (Top navigation styling)
   - `frontend/src/styles/auth.css` (Sign in / register forms styling)
   - `frontend/src/styles/cart.css` (Shopping cart table and summaries)
   - `frontend/src/styles/product.css` (Product grids, search input, detail layout)
   - `frontend/src/styles/studio.css` (Service cards, file dropzones, subservice grids)
   - `frontend/src/styles/albumCreation.css` (Dedicated styles for album carousel, sheets calculator, modal viewer)

---

## 3. High-Priority Architectural & Security Findings

During the deep source inspection, the following critical defects and security vulnerabilities were identified. These must be addressed during the TypeScript migration phase.

```
+-------------------------------------------------------------------------------+
|                       SEVERITY CLASSIFICATION MATRIX                          |
+----------+--------------------------------------------------------------------+
| P0 (FATAL) | Critical security vulnerabilities, data leaks, path traversal,      |
|            | broken core business logic, or arbitrary file deletion risk.     |
+----------+--------------------------------------------------------------------+
| P1 (HIGH)  | Severe operational risks, unhandled crashes, memory exhaustion,    |
|            | broken module syntax, or database relational integrity failures. |
+----------+--------------------------------------------------------------------+
| P2 (MED)   | Hardcoded environment URLs, duplicate middleware, non-standard     |
|            | routing schemas, or performance bottlenecks in aggregation.        |
+----------+--------------------------------------------------------------------+
| P3 (LOW)   | Orphaned/stub files, dead code, code formatting, or minor typos.  |
+----------+--------------------------------------------------------------------+
```

### [P0 - CRITICAL] Arbitrary File Deletion via Path Traversal
- **Location:** `backend/controllers/albumImageUpload.controller.js` (lines 85–103)
- **Vulnerability:** The `deleteAlbumImage` controller accepts `req.params.filename` directly from the URL and constructs a path using `path.join('uploads/album-images', filename)` before executing `fs.unlinkSync(filePath)`.
- **Impact:** An authenticated user can submit `../../server.js` or `../../.env` to delete critical application files or source code from the server.
- **Remediation Required:** Enforce strict filename sanitization (`path.basename`), validate against regex `^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$`, verify path boundary with `filePath.startsWith(...)`, and check database ownership before unlinking.

### [P0 - CRITICAL] Multi-Tenant Photo Leakage in Album Image Listing
- **Location:** `backend/controllers/albumImageUpload.controller.js` (lines 115–159)
- **Vulnerability:** The `getAlbumImages` controller executes `fs.readdirSync('uploads/album-images/')` and returns every file present on the disk to any authenticated caller.
- **Impact:** Complete privacy violation. Every user can view, list, and delete every other user's private personal photos.
- **Remediation Required:** Scrape file metadata from a MongoDB collection scoped to `userId` rather than inspecting raw disk directories.

### [P0 - CRITICAL] Unrestricted Album Order Access & Missing User Ownership
- **Location:** `backend/controllers/albumOrder.controller.js` (lines 36–43, 86–107, 110–161, 164–187)
- **Vulnerability:** 
  1. The `AlbumOrder` schema has **no `userId` field**.
  2. In `createAlbumOrder`, `req.user._id` is never attached to the document.
  3. `getAlbumOrders` queries `{ userId: req.user._id }`, which always returns empty `[]` because the field does not exist.
  4. `getAlbumOrderById`, `updateAlbumOrder`, and `deleteAlbumOrder` allow ANY logged-in user to view, edit, or delete ANY order simply by guessing the ObjectId.
- **Impact:** Broken authorization, privilege escalation, and non-functional user order history.
- **Remediation Required:** Update `AlbumOrder` schema to require `userId: ObjectId ref 'User'`, store `req.user._id` on creation, and enforce strict ownership checks before query/update/delete.

### [P0 - CRITICAL] Mock Payment Gateway & Bypassable Order Verification
- **Location:** `backend/controllers/paymentController.js` and `frontend/src/pages/Checkout.jsx`
- **Vulnerability:** `paymentController.js` does not use the Razorpay SDK. It generates a dummy third-party QR code URL using `api.qrserver.com` pointing to a hardcoded UPI ID (`admin@rishi.com`). Calling `/api/payment/complete/:orderId` immediately returns a synthetic payment ID without any cryptographic signature verification. The frontend then sends this unverified payment ID to `/api/orders`.
- **Impact:** Any client can place unpaid orders by sending an arbitrary string as `paymentId`.
- **Remediation Required:** Implement genuine Razorpay order creation (`razorpay.orders.create`), capture webhook notifications, and verify the `razorpay_signature` using HMAC SHA256 before marking orders as paid.

### [P1 - HIGH] Memory & Disk Exhaustion via Unbounded Multi-File Uploads
- **Location:** `backend/controllers/albumImageUpload.controller.js` (line 39) & `backend/routes/upload.routes.js` (line 4)
- **Vulnerability:** Multer middleware is configured to accept up to **1,000 files per request** at 5MB each. A single malicious request could stream up to 5 GB of data directly to disk. Furthermore, in `productController.js`, files uploaded via Multer to `uploads/` before Cloudinary upload are **never deleted from the local disk**, resulting in disk exhaustion over time.
- **Impact:** Denial of Service (DoS) through disk or memory saturation.
- **Remediation Required:** Restrict file count to reasonable limits (e.g., 20 files per batch), stream directly to Cloudinary or clean up temporary files in `finally` blocks using `fs.promises.unlink`.

### [P1 - HIGH] Uncaught Asynchronous Exceptions in Express 5 Controllers
- **Location:** `backend/controllers/authController.js`, `backend/controllers/orderController.js`
- **Vulnerability:** `sendEmail` is called with `await sendEmail(...)`. In `sendEmail.js`, transport errors are caught and logged, but if network or connection drops abruptly or throws outside the internal try-catch, or if SMTP credentials are not configured, asynchronous operations can hang or produce unhandled errors. In `authController.js`, if email sending fails, the user is created but the client may experience a 500 error if an unhandled rejection occurs.
- **Remediation Required:** Isolate background notification operations into resilient, fire-and-forget worker tasks or wrapped promise utilities.

### [P1 - HIGH] Mixed Module Syntaxes (ESM Syntax in CommonJS Runtime)
- **Location:** 
  - `backend/config/multer.js` (`import multer from "multer"; export const upload ...`)
  - `backend/routes/calculateRoutes.js` (`import express ... export default router;`)
  - `backend/routes/order.routes.js` (`import express ... export default router;`)
  - `backend/routes/upload.routes.js` (`import express ... export default router;`)
  - `backend/controllers/order.controller.js` (`import * as orderService ... export const ...`)
  - `backend/services/AlbumCreation/order.service.js` (`import Album ... export const ...`)
- **Impact:** Node.js executes in CommonJS mode (`"type": "commonjs"`). If any of these files are required into `server.js`, the Node process will immediately crash with `SyntaxError: Cannot use import statement outside a module`.
- **Remediation Required:** Standardize all backend modules on TypeScript. During the TS build, the TypeScript compiler (`tsc`) will transpile everything cleanly to CommonJS target.

### [P2 - MEDIUM] Hardcoded `http://localhost:5000` URLs in Frontend Source
- **Location:**
  - `frontend/src/components/Chatbot.jsx` (line 38: `fetch('http://localhost:5000/api/chat/chat')`)
  - `frontend/src/pages/studio/document/NotesPrinting.jsx` (lines 47 & 101: `http://localhost:5000/api/...`)
  - `frontend/src/pages/studio/document/Photocopy.jsx` (lines 76 & 145: `http://localhost:5000/api/...`)
  - `frontend/src/pages/studio/document/PhotoPrinting.jsx` (line 356: `http://localhost:5000/api/...`)
- **Impact:** Production deployments on Render, Vercel, or custom domains will fail because the client browser attempts to call `localhost:5000` on the user's local machine.
- **Remediation Required:** Replace all hardcoded URLs with relative paths (`/api/...`) utilizing CRA's dev proxy, or inject `process.env.REACT_APP_API_URL`.

### [P2 - MEDIUM] Disconnected Album Ordering Workflow
- **Location:** `frontend/src/pages/studio/Photo and Album Service/AlbumCreation.jsx` (lines 312–328)
- **Vulnerability:** When a user customizes an album and clicks "Place Order", the frontend sends `{ albumType, totalImages, sheets, totalPrice }` to `POST /api/order`. In `server.js`, `/api/order` is mapped to `albumCheckout.controller.js`, which only performs a calculation and returns the price! It **does not save an order to the database**. Furthermore, the user's selected photos are never uploaded or linked to the order.
- **Impact:** Users believe they placed an album order, but no order record is created in the database and no files are uploaded.
- **Remediation Required:** Unify album order placement with the standard order pipeline, upload images to Cloudinary/disk, create an authentic `AlbumOrder` document with `userId`, and provide payment checkout.

---

## 4. Verification of Author Claims vs Actual Source

| Feature / Claim | Claimed Status | Actual Implementation Reality |
|---|---|---|
| **Express Version** | Express 5 | Verified: `express@^5.2.1` in `backend/package.json`. |
| **Mongoose Version** | Mongoose 9 | Verified: `mongoose@^9.4.1` in `backend/package.json`. |
| **Razorpay Integration** | Implemented | Incomplete: `razorpay` package installed, but controller uses mock UPI QR string and dummy verification. |
| **Single-Node Deployment** | Optimized for Render | Partially verified: `server.js` serves `../frontend/build` in production, but several frontend files break in production due to hardcoded `http://localhost:5000` URLs. |
| **Seed Credentials** | `admin@rishi.com` / `password123` | Inaccurate in README: `backend/seed.js` sets password to `Rishi@9838`. |
| **Album Catalog** | Dynamic DB backed | Mixed: DB model exists, but `album.service.js` and `AlbumCreation.jsx` fall back to hardcoded static arrays. |
| **Document Orders** | Handled via `DocumentOrder` | Inaccurate: Active controllers use `Studio` model; `DocumentOrder.js` is completely unused. |

---

## 5. Audit Conclusion & Next Steps

The StudioNest codebase is a functional proof-of-concept with a solid foundation, but suffers from architectural drift, dead code, duplicated schemas, and security vulnerabilities. Converting this project directly to TypeScript without first understanding these integration gaps would freeze architectural bugs into strict types.

The roadmap ahead:
1. Establish complete inventories for backend architecture, frontend architecture, and API integration.
2. Formulate clear Mongoose schema specifications and entity relationship diagrams.
3. Design a cohesive TypeScript type hierarchy and target directory layout.
4. Execute file-by-file conversion systematically once Phase 2 is approved.
