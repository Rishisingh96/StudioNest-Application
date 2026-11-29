# 02 - BACKEND ARCHITECTURE & DEEP CODE INSPECTION

**Project:** StudioNest — Backend Service  
**Audit Author:** Principal Software Architect & Migration Specialist  
**Date:** November 2026  
**Status:** Complete Architectural Inspection & TypeScript Redesign  

---

## 1. Current Architectural Analysis

The StudioNest backend is built as a monolithic Node.js application utilizing Express 5, Mongoose 9, and MongoDB. It manages REST API endpoints across e-commerce retail, studio and document printing services, photo album calculation, payment simulation, and AI chat assistance.

### 1.1 Module System & Runtime Configuration

- **Module System:** CommonJS (`"type": "commonjs"` in `backend/package.json`).
- **Node & Framework Versions:**
  - Express: `^5.2.1` (Express 5 introduces native promise rejection handling in middleware and route handlers, eliminating the strict necessity of third-party `express-async-errors`).
  - Mongoose: `^9.4.1` (Mongoose 9 provides native TypeScript types and strict query casting).
- **Module Synthesis Issue:** While `package.json` specifies CommonJS, six distinct files across `config/`, `controllers/`, `services/`, and `routes/` contain ES module statements (`import` and `export`). These files exist as latent runtime crashes because requiring them in CommonJS throws an uncatchable `SyntaxError`.

### 1.2 Application Bootstrap & Lifecycle (`backend/server.js`)

The entry point `server.js` executes the following sequence:
1. `dotenv.config()` loads environment variables from `backend/.env`.
2. `connectDB()` executes asynchronous connection to MongoDB via `mongoose.connect()`.
3. Express application instance is created.
4. CORS middleware is configured with origins:
   ```javascript
   origin: ['http://localhost:3000', 'http://127.0.0.1:3000', process.env.FRONTEND_URL],
   credentials: true
   ```
5. Global body parsers configured with large payloads:
   - `express.json({ limit: '50mb' })`
   - `express.urlencoded({ limit: '50mb', extended: true })`
6. API routes are mounted across 13 distinct route prefixes.
7. Static file serving:
   - `/uploads` serves files from `backend/uploads`.
   - In `production`, static files are served from `../frontend/build` with a catch-all route resolving `index.html`.
8. Server listens on `process.env.PORT || 5000`.

#### Critical Bootstrap Observations:
- **Missing Global Error Handler:** `server.js` contains no error-handling middleware (`(err, req, res, next) => {}`). Any unhandled error inside custom middleware bubbles up directly to Express's default HTML error handler, leaking internal stack traces.
- **Double Route Mounting:** `documentOrderRoutes.js` is mounted **twice** simultaneously:
  - Line 27: `app.use('/api/upload', require('./routes/documentOrderRoutes'));`
  - Line 28: `app.use('/api/orders/document', require('./routes/documentOrderRoutes'));`
  This creates confusing endpoint redundancies (e.g., `/api/upload/` and `/api/orders/document/` execute the exact same controller functions).
- **Route Naming Collisions:**
  - `/api/order` (singular) mounts `albumCheckout.routes.js` (album price calculation).
  - `/api/orders` (plural) mounts `orderRoutes.js` (e-commerce orders).
  This subtle naming difference creates significant risk for frontend developers and API consumers.

---

## 2. Comprehensive Module-by-Module Inspection

### 2.1 Authentication & User Management Module
- **Files Involved:**
  - Route: `backend/routes/authRoutes.js`
  - Controller: `backend/controllers/authController.js`
  - Middleware: `backend/middleware/authMiddleware.js`, `backend/middleware/adminMiddleware.js`
  - Model: `backend/models/User.js`
  - Utility: `backend/utils/sendEmail.js`
- **Responsibilities:**
  - User registration (`POST /api/auth/register`) with password hashing via `bcryptjs.hash()` (salt rounds = 10).
  - Generation of a 6-digit mock OTP and dispatching a welcome email via Nodemailer.
  - JWT token generation (`jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' })`).
  - User login (`POST /api/auth/login`) with `bcryptjs.compare()`.
  - Admin-only user directory listing (`GET /api/auth/users`).
- **Architectural Defects & Edge Cases:**
  1. `adminMiddleware.js` is an exact duplicate of the `admin` export in `authMiddleware.js`.
  2. In `authMiddleware.js`, if `jwt.verify()` succeeds but the user was deleted from the database, `req.user` evaluates to `null`, yet `next()` is still called. Subsequent controllers accessing `req.user._id` crash with `TypeError: Cannot read properties of null`.
  3. `sendEmail.js` uses Gmail service authentication (`service: 'gmail'`). Gmail frequently blocks standard SMTP requests unless specialized Google App Passwords are created. If `sendEmail` throws an unexpected error, user registration will fail.

### 2.2 Product Catalog Module
- **Files Involved:**
  - Route: `backend/routes/productRoutes.js`
  - Controller: `backend/controllers/productController.js`
  - Model: `backend/models/Product.js`
  - Config: `backend/config/cloudinary.js`
- **Responsibilities:**
  - Public product catalog retrieval (`GET /api/products`).
  - Single product lookup (`GET /api/products/:id`).
  - Admin-protected product creation (`POST /api/products`) with single image upload via Multer disk storage (`dest: 'uploads/'`).
  - Cloudinary upload (`cloudinary.uploader.upload(req.file.path)`).
  - Product update (`PUT /api/products/:id`) and deletion (`DELETE /api/products/:id`).
- **Architectural Defects & Edge Cases:**
  1. **Temporary File Leak:** In `createProduct` and `updateProduct`, files are written to the local disk in `uploads/` by Multer, uploaded to Cloudinary, but **never deleted from the local disk**. Over time, `uploads/` accumulates unbounded temporary files.
  2. **Validation Gap:** `Product.js` specifies `stock: { type: Number, required: true }`, but no check prevents negative numbers.
  3. **Unused Fields:** `ratings` and `numReviews` exist on `Product.js`, but there are no endpoints to update ratings or create reviews.

### 2.3 E-Commerce Orders Module
- **Files Involved:**
  - Route: `backend/routes/orderRoutes.js`
  - Controller: `backend/controllers/orderController.js`
  - Model: `backend/models/Order.js`
- **Responsibilities:**
  - Creating customer orders (`POST /api/orders`) from shopping cart items.
  - Dispatching order confirmation emails to the customer via `sendEmail`.
  - Fetching logged-in user's order history (`GET /api/orders/myorders`).
  - Admin order overview (`GET /api/orders`) with `.populate('userId', 'id name')`.
  - Admin order status modification (`PUT /api/orders/:id/status`).
- **Architectural Defects & Edge Cases:**
  1. **Payment ID Trust:** `paymentId` is accepted directly from the client request body with zero backend verification.
  2. **Inventory Inconsistency:** Creating an order does **not decrement product stock** in `Product.js`. A user can order 100 units of a product with stock = 2.
  3. **Price Manipulation:** Product prices are accepted from `req.body.items[i].price` instead of being verified against the actual `Product.price` in the database. A malicious user can alter the price in the client payload to ₹1.

### 2.4 Payment Module (Mock Gateway)
- **Files Involved:**
  - Route: `backend/routes/paymentRoutes.js`
  - Controller: `backend/controllers/paymentController.js`
- **Responsibilities:**
  - Creating payment orders (`POST /api/payment/order`).
  - Returning a simulated QR code URL using `api.qrserver.com`.
  - Simulating payment verification (`POST /api/payment/verify`).
  - Simulating payment completion (`POST /api/payment/complete/:orderId`).
- **Architectural Defects & Edge Cases:**
  1. Entire module is a mock simulation. The Razorpay SDK installed in `package.json` is completely unused.
  2. No authentication middleware is applied to any payment route.
  3. `admin@rishi.com` is hardcoded as the payee VPA in the QR code generator.

### 2.5 Document & Studio Printing Module
- **Files Involved:**
  - Route: `backend/routes/documentOrderRoutes.js`
  - Controllers: `backend/controllers/documentOrderController.js`, `backend/controllers/uploadController.js`
  - Services: `backend/services/document/studioOrderService.js`, `backend/services/document/documentService.js`, `backend/services/document/uploadService.js`
  - Middleware: `backend/middleware/upload.js`, `backend/middleware/fileDataMiddleware.js`
  - Models: `backend/models/Studio.js`, `backend/models/DocumentOrder.js` (unused)
- **Responsibilities:**
  - Memory-buffered upload of PDFs/images and page counting (`POST /api/upload/calculate-pages`) via `pdf-parse`.
  - Order creation across services: `notes-printing`, `photocopy`, `lamination`, and `photo-printing`.
  - User order listing (`GET /api/orders/document`).
  - Admin order listing (`GET /api/orders/document/admin`).
  - Single order query (`GET /api/orders/document/:id`) and status update (`PUT /api/orders/document/:id/status`).
- **Architectural Defects & Edge Cases:**
  1. `DocumentOrder.js` is an orphaned model. All business logic uses `Studio.js`.
  2. In `studioOrderService.js`, for `photocopy` orders, files and totalPages passed in the request are **silently discarded** because `switch (serviceType)` only extracts `printType` and `quantity`.
  3. In `fileDataMiddleware.js`, `req.body.files` is parsed if it's a string, but error handling only logs to console without validating structure.

### 2.6 Photo Album Module
- **Files Involved:**
  - Routes: `backend/routes/album.routes.js`, `backend/routes/albumCheckout.routes.js`, `backend/routes/albumOrder.routes.js`, `backend/routes/albumImageUpload.routes.js`, `backend/routes/albumJson.routes.js`
  - Controllers: `backend/controllers/album.controller.js`, `backend/controllers/albumCheckout.controller.js`, `backend/controllers/albumOrder.controller.js`, `backend/controllers/albumImageUpload.controller.js`, `backend/controllers/albumJsonUpload.controller.js`
  - Services: `backend/services/AlbumCreation/album.service.js`, `backend/services/AlbumCreation/order.service.js` (broken)
  - Models: `backend/models/Album.js`, `backend/models/AlbumOrder.js`
  - Utility: `backend/utils/calculateAlbum.js`
- **Responsibilities:**
  - Album CRUD and price calculation (`/api/albums`).
  - Album checkout calculation (`POST /api/order`).
  - Album order management (`/api/album-orders`).
  - Disk-based album image upload, deletion, and directory listing (`/api/album-images`).
  - JSON-based album order creation (`/api/album-json`).
- **Architectural Defects & Edge Cases:**
  1. **Fatal Path Traversal:** `deleteAlbumImage` deletes arbitrary files via unsanitized filename param.
  2. **Multi-tenant Leak:** `getAlbumImages` returns all files from `uploads/album-images/` across all users.
  3. **Broken User Association:** `AlbumOrder` schema lacks `userId`. Orders cannot be queried per-user.
  4. **Unused Album Order Service:** `AlbumCreation/order.service.js` contains ESM syntax and references undefined `AlbumOrder`.

### 2.7 AI Assistant Module
- **Files Involved:**
  - Route: `backend/routes/chatRoutes.js`
  - Controller: `backend/controllers/chatController.js`
  - Service: `backend/services/geminiService.js`
  - Config: `backend/config/geminiConfig.js`
- **Responsibilities:**
  - Customer support AI proxy (`POST /api/chat/chat`).
  - Prompts Google Gemini `gemini-1.5-flash` with domain context (StudioNest printing services, album options, pricing guidelines).
- **Architectural Defects & Edge Cases:**
  1. Route is mounted at `/api/chat` and defines route `/chat`, creating endpoint `/api/chat/chat`.
  2. No rate limiting. Malicious users can flood the endpoint, exhausting Google Gemini API quotas.
  3. No chat session history is preserved; each request is completely stateless.

### 2.8 Analytics Module
- **Files Involved:**
  - Route: `backend/routes/analyticsRoutes.js`
  - Controller: `backend/controllers/analyticsController.js`
- **Responsibilities:**
  - Admin dashboard metrics (`GET /api/analytics`): total orders, products, users, total revenue.
- **Architectural Defects & Edge Cases:**
  1. Computes total revenue by loading **all order documents into Node memory** (`Order.find({})`) and using JavaScript `reduce`. This is an $O(N)$ memory and CPU bottleneck. Must use MongoDB `$group` aggregation pipeline.
  2. Ignores revenue from `Studio` orders and `AlbumOrder` orders entirely.

---

## 3. Inventory of Dead, Broken & Orphaned Backend Code

| File Path | Nature of Failure | Action in TypeScript Migration |
|---|---|---|
| `backend/config/multer.js` | Uses ESM `import`/`export` in CJS package. Dead code. | Remove file; consolidate upload configuration into typed middleware. |
| `backend/controllers/category.js` | SyntaxError: uses undefined `app` and `Category`. Unregistered. | Remove file; categories are handled via string enum/fields on Product. |
| `backend/models/categoryschema.js` | ReferenceError: lacks `require('mongoose')`. Unregistered. | Remove file; obsolete schema. |
| `backend/models/DocumentOrder.js` | Orphaned Mongoose model. All controllers use `Studio.js`. | Deprecate and remove; standardise on `StudioOrder` model. |
| `backend/models/Review.js` | Unused model with no associated routes, controllers, or UI. | Archive or preserve as a typed future-feature model. |
| `backend/routes/calculateRoutes.js` | Uses ESM syntax; calls nonexistent `calculateAlbum` function; unregistered. | Remove file; calculation handled in `album.controller.ts`. |
| `backend/routes/order.routes.js` | Uses ESM syntax; duplicates `orderRoutes.js`; unregistered. | Remove file. |
| `backend/controllers/order.controller.js` | Uses ESM syntax; delegates to broken `order.service.js`; unregistered. | Remove file. |
| `backend/services/AlbumCreation/order.service.js` | Uses ESM syntax; references unimported `AlbumOrder`; unregistered. | Remove file; logic consolidated into `albumOrder.service.ts`. |
| `backend/routes/upload.routes.js` | Uses ESM syntax; references undefined `upload` variable; unregistered. | Remove file. |
| `backend/middleware/adminMiddleware.js` | Redundant 9-line duplicate of `admin` in `authMiddleware.js`. | Merge into `auth.middleware.ts`. |

---

## 4. Professional Target TypeScript Backend Architecture

To ensure enterprise-grade maintainability without introducing unnecessary complexity, the target backend architecture follows a **Modular Feature-Oriented Clean Architecture** while initially compiling to CommonJS (`"module": "commonjs"`) to guarantee 100% runtime compatibility with Node.js and existing packages.

```
backend/
├── src/
│   ├── config/                     # Typed configurations
│   │   ├── db.ts                   # Mongoose connection
│   │   ├── env.ts                  # Validated environment variables (Zod)
│   │   ├── cloudinary.ts           # Cloudinary SDK wrapper
│   │   └── gemini.ts               # Gemini AI SDK client
│   │
│   ├── constants/                  # Application constants and enums
│   │   ├── roles.ts                # 'user' | 'admin'
│   │   └── orderStatus.ts          # Order state enums
│   │
│   ├── middleware/                 # Shared express middlewares
│   │   ├── auth.middleware.ts      # Typed JWT protect & role authorization
│   │   ├── error.middleware.ts     # Centralized error handler
│   │   ├── upload.middleware.ts    # Multer configuration (memory & disk)
│   │   └── validate.middleware.ts  # Zod schema validation middleware
│   │
│   ├── models/                     # Mongoose typed models
│   │   ├── user.model.ts           # User document interface & schema
│   │   ├── product.model.ts        # Product document interface & schema
│   │   ├── order.model.ts          # E-commerce retail order schema
│   │   ├── studioOrder.model.ts    # Consolidated Studio printing orders schema
│   │   ├── album.model.ts          # Album catalog schema
│   │   └── albumOrder.model.ts     # Customer album order schema (with userId)
│   │
│   ├── modules/                    # Feature-oriented domain modules
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.routes.ts
│   │   │   └── auth.dto.ts
│   │   ├── products/
│   │   │   ├── product.controller.ts
│   │   │   ├── product.service.ts
│   │   │   ├── product.routes.ts
│   │   │   └── product.dto.ts
│   │   ├── orders/
│   │   │   ├── order.controller.ts
│   │   │   ├── order.service.ts
│   │   │   ├── order.routes.ts
│   │   │   └── order.dto.ts
│   │   ├── studio/
│   │   │   ├── studio.controller.ts
│   │   │   ├── studio.service.ts
│   │   │   ├── studio.routes.ts
│   │   │   └── studio.dto.ts
│   │   ├── albums/
│   │   │   ├── album.controller.ts
│   │   │   ├── album.service.ts
│   │   │   ├── album.routes.ts
│   │   │   └── album.dto.ts
│   │   ├── payments/
│   │   │   ├── payment.controller.ts
│   │   │   ├── payment.service.ts
│   │   │   ├── payment.routes.ts
│   │   │   └── payment.dto.ts
│   │   ├── analytics/
│   │   │   ├── analytics.controller.ts
│   │   │   ├── analytics.service.ts
│   │   │   └── analytics.routes.ts
│   │   └── chat/
│   │       ├── chat.controller.ts
│   │       ├── chat.service.ts
│   │       ├── chat.routes.ts
│   │       └── chat.dto.ts
│   │
│   ├── types/                      # Ambient & shared TypeScript definitions
│   │   ├── express.d.ts            # Declaration merging for Express.Request
│   │   ├── api.types.ts            # Standard API Response & Error contracts
│   │   └── common.types.ts
│   │
│   ├── utils/                      # Reusable utilities
│   │   ├── albumCalculation.ts     # Pure mathematical sheet calculator
│   │   ├── email.ts                # Nodemailer wrapper
│   │   ├── appError.ts             # Custom typed error classes
│   │   └── fileSecurity.ts         # Path traversal sanitizer
│   │
│   ├── app.ts                      # Express app configuration & middleware pipeline
│   └── server.ts                   # Server listen & bootstrap entrypoint
│
├── tsconfig.json                   # Strict TypeScript compiler configuration
├── package.json
└── nodemon.json
```

---

## 5. Architectural Improvements Summary

1. **Separation of Concerns:** Controllers handle HTTP transport (status codes, headers), while Services contain pure business logic, database transactions, and third-party API orchestration.
2. **Compile-Time Request Typing:** `Express.Request` is extended via declaration merging to provide type-safe access to `req.user` (`IUserDocument`).
3. **Runtime Payload Validation:** Every input endpoint will be validated at runtime via `Zod` schemas before touching controller logic.
4. **Resilient Error Pipeline:** Custom `AppError` subclasses (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`) caught by a centralized `error.middleware.ts`.
5. **Safe Database Aggregations:** Analytics will utilize MongoDB `$facet` and `$group` aggregation stages instead of in-memory reductions.
