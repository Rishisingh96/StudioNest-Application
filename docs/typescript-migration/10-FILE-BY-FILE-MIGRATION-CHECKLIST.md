# 10 - FILE-BY-FILE TYPESCRIPT MIGRATION MASTER CHECKLIST

**Project:** StudioNest — Complete Application Migration  
**Audit Author:** Principal Software Architect & Migration Specialist  
**Date:** November 2026  
**Status:** Comprehensive Granular File Inventory & Execution Checklist  

---

## 1. Migration Checklist Overview

This document provides a line-item checklist for **every existing source file** in the StudioNest repository. It identifies the target file destination, the required migration action, technical dependencies, complexity level, and validation gate.

### Complexity Legend:
- **Low:** Straightforward type annotations; minimal or no external dependencies.
- **Medium:** Includes React state, hook wiring, form handling, or Mongoose schema validations.
- **High:** Complex calculations, multipart binary streaming, multi-step asynchronous orchestration.
- **Critical:** Security vulnerabilities, multi-tenant risks, or core payment/authorization logic.

---

## 2. Backend Migration Checklist (57 Files Inspected)

### 2.1 Server Entry, Configurations & Scripts

| # | Current File Path | Target File Path | Type | Migration Action | Prerequisites | Complexity | Status |
|---|---|---|---|---|---|---|---|
| 1 | `backend/server.js` | `backend/src/server.ts` & `src/app.ts` | Entry / Bootstrap | Split into App config and Server listener. Type Express app & CORS. | Middleware & Routes | Medium | Pending Approval |
| 2 | `backend/seed.js` | `backend/src/scripts/seed.ts` | Script | Convert to typed script with async/await and exit codes. | Models | Low | Pending Approval |
| 3 | `backend/seeds/albumSeeds.js` | `backend/src/scripts/albumSeeds.ts` | Seed Data | Convert array of album configs to typed Album seeds. | `album.model.ts` | Low | Pending Approval |
| 4 | `backend/config/db.ts` (was `db.js`) | `backend/src/config/db.ts` | Configuration | Type connection wrapper with Mongoose connection events. | `@types/node` | Low | Pending Approval |
| 5 | `backend/config/cloudinary.js` | `backend/src/config/cloudinary.ts` | Configuration | Type Cloudinary v2 SDK configuration. | `cloudinary` | Low | Pending Approval |
| 6 | `backend/config/geminiConfig.js`| `backend/src/config/gemini.ts` | Configuration | Type Google Generative AI client instance. | `@google/generative-ai` | Low | Pending Approval |
| 7 | `backend/config/multer.js` | **DELETE** | Configuration | Delete broken ESM file. Multer setup moved to middleware. | None | Low | Pending Approval |

### 2.2 Models & Schemas

| # | Current File Path | Target File Path | Type | Migration Action | Prerequisites | Complexity | Status |
|---|---|---|---|---|---|---|---|
| 8 | `backend/models/User.js` | `backend/src/models/user.model.ts` | Model | Create `IUserDocument` interface, typed schema, unique index. | Mongoose 9 types | Medium | Pending Approval |
| 9 | `backend/models/Product.js` | `backend/src/models/product.model.ts` | Model | Create `IProductDocument` interface, typed schema, positive bounds. | Mongoose 9 types | Low | Pending Approval |
| 10 | `backend/models/Order.js` | `backend/src/models/order.model.ts` | Model | Create `IOrderDocument`, subdocument interfaces, compound index. | `user.model.ts`, `product.model.ts` | Medium | Pending Approval |
| 11 | `backend/models/Studio.js` | `backend/src/models/studioOrder.model.ts` | Model | Create `IStudioOrderDocument`, typed subdocuments, compound index. | `user.model.ts` | High | Pending Approval |
| 12 | `backend/models/Album.js` | `backend/src/models/album.model.ts` | Model | Create `IAlbumDocument` interface, typed schema. | Mongoose 9 types | Low | Pending Approval |
| 13 | `backend/models/AlbumOrder.js` | `backend/src/models/albumOrder.model.ts` | Model | **REFACTOR & FIX:** Add missing `userId: ObjectId ref 'User'`, type doc. | `user.model.ts`, `album.model.ts` | **Critical** | Pending Approval |
| 14 | `backend/models/DocumentOrder.js`| **DELETE** | Model | Delete redundant orphan; superseded by `studioOrder.model.ts`. | None | Low | Pending Approval |
| 15 | `backend/models/Review.js` | `backend/src/models/review.model.ts` | Model | Retain as typed future model. | `user.model.ts`, `product.model.ts` | Low | Pending Approval |
| 16 | `backend/models/categoryschema.js`| **DELETE** | Model | Delete broken orphan file. | None | Low | Pending Approval |

### 2.3 Middlewares & Utilities

| # | Current File Path | Target File Path | Type | Migration Action | Prerequisites | Complexity | Status |
|---|---|---|---|---|---|---|---|
| 17 | `backend/middleware/authMiddleware.js` | `backend/src/middleware/auth.middleware.ts` | Middleware | Type `protect` with `express.d.ts` declaration merging. | `user.model.ts` | High | Pending Approval |
| 18 | `backend/middleware/adminMiddleware.js`| **DELETE** | Middleware | Merge duplicate logic into `auth.middleware.ts`. | `auth.middleware.ts` | Low | Pending Approval |
| 19 | `backend/middleware/fileDataMiddleware.js`| `backend/src/middleware/fileData.middleware.ts` | Middleware | Safely parse JSON strings with typed fallback. | Express types | Low | Pending Approval |
| 20 | `backend/middleware/upload.js` | `backend/src/middleware/upload.middleware.ts` | Middleware | Type Multer memoryStorage with file size & mime filters. | `@types/multer` | Medium | Pending Approval |
| 21 | `backend/utils/calculateAlbum.js` | `backend/src/utils/albumCalculation.ts` | Utility | Type pure calculation function with bounds validation. | None | Low | Pending Approval |
| 22 | `backend/utils/sendEmail.js` | `backend/src/utils/email.ts` | Utility | Type Nodemailer wrapper with typed error boundaries. | `@types/nodemailer` | Medium | Pending Approval |

### 2.4 Services

| # | Current File Path | Target File Path | Type | Migration Action | Prerequisites | Complexity | Status |
|---|---|---|---|---|---|---|---|
| 23 | `backend/services/geminiService.js`| `backend/src/modules/chat/chat.service.ts` | Service | Type generative AI prompt and response synthesis. | `gemini.ts` | Medium | Pending Approval |
| 24 | `backend/services/AlbumCreation/album.service.js`| `backend/src/modules/albums/album.service.ts` | Service | Type album queries, fallback defaults, and image resolvers. | `album.model.ts` | Medium | Pending Approval |
| 25 | `backend/services/AlbumCreation/order.service.js`| **DELETE** | Service | Delete broken ESM file. Clean logic in `albumOrder.service.ts`. | None | Low | Pending Approval |
| 26 | `backend/services/document/documentService.js`| `backend/src/modules/studio/document.service.ts` | Service | Type payload validation and mapper functions. | `studioOrder.model.ts`| Medium | Pending Approval |
| 27 | `backend/services/document/studioOrderService.js`| `backend/src/modules/studio/studio.service.ts` | Service | Type MongoDB persistence and query operations. | `studioOrder.model.ts`| High | Pending Approval |
| 28 | `backend/services/document/uploadService.js`| `backend/src/modules/studio/upload.service.ts` | Service | Type buffer PDF page calculation with `pdf-parse`. | `pdf-parse` | Medium | Pending Approval |

### 2.5 Controllers

| # | Current File Path | Target File Path | Type | Migration Action | Prerequisites | Complexity | Status |
|---|---|---|---|---|---|---|---|
| 29 | `backend/controllers/authController.js` | `backend/src/modules/auth/auth.controller.ts` | Controller | Type Express handlers, Zod DTO validation, JWT issuance. | `auth.service.ts` | Medium | Pending Approval |
| 30 | `backend/controllers/productController.js`| `backend/src/modules/products/product.controller.ts`| Controller | Type CRUD handlers, clean local disk uploads after Cloudinary. | `product.service.ts`| High | Pending Approval |
| 31 | `backend/controllers/orderController.js` | `backend/src/modules/orders/order.controller.ts` | Controller | Type order creation, stock checking, confirmation emails. | `order.service.ts` | High | Pending Approval |
| 32 | `backend/controllers/order.controller.js`| **DELETE** | Controller | Delete broken ESM duplicate. | None | Low | Pending Approval |
| 33 | `backend/controllers/paymentController.js`| `backend/src/modules/payments/payment.controller.ts`| Controller | Implement authentic Razorpay orders and HMAC signature checks. | `payment.service.ts`| **Critical** | Pending Approval |
| 34 | `backend/controllers/analyticsController.js`| `backend/src/modules/analytics/analytics.controller.ts`| Controller | Type aggregation handler using MongoDB `$group` pipelines. | Models | Medium | Pending Approval |
| 35 | `backend/controllers/documentOrderController.js`| `backend/src/modules/studio/studio.controller.ts` | Controller | Type studio order handlers and status transitions. | `studio.service.ts` | Medium | Pending Approval |
| 36 | `backend/controllers/uploadController.js` | `backend/src/modules/studio/upload.controller.ts` | Controller | Type PDF page parsing endpoint handler. | `upload.service.ts` | Medium | Pending Approval |
| 37 | `backend/controllers/album.controller.js` | `backend/src/modules/albums/album.controller.ts` | Controller | Type album catalog and live calculation endpoints. | `album.service.ts` | Medium | Pending Approval |
| 38 | `backend/controllers/albumCheckout.controller.js`| Merged into `album.controller.ts` | Controller | Consolidate checkout calculation logic into main album controller. | `album.service.ts` | Low | Pending Approval |
| 39 | `backend/controllers/albumOrder.controller.js`| `backend/src/modules/albums/albumOrder.controller.ts`| Controller | **REFACTOR & FIX:** Scope orders to `req.user._id`, enforce ownership. | `albumOrder.model.ts`| **Critical** | Pending Approval |
| 40 | `backend/controllers/albumImageUpload.controller.js`| `backend/src/modules/albums/albumImage.controller.ts`| Controller | **SECURITY FIX:** Sanitize filename against path traversal. | `security.ts` | **Critical** | Pending Approval |
| 41 | `backend/controllers/albumJsonUpload.controller.js`| Merged into `albumOrder.controller.ts` | Controller | Consolidate JSON image upload logic. | `albumOrder.model.ts`| Low | Pending Approval |
| 42 | `backend/controllers/chatController.js` | `backend/src/modules/chat/chat.controller.ts` | Controller | Type AI chat proxy handler with input validation. | `chat.service.ts` | Low | Pending Approval |
| 43 | `backend/controllers/category.js` | **DELETE** | Controller | Delete broken orphan. | None | Low | Pending Approval |

### 2.6 Routes

| # | Current File Path | Target File Path | Type | Migration Action | Prerequisites | Complexity | Status |
|---|---|---|---|---|---|---|---|
| 44 | `backend/routes/authRoutes.js` | `backend/src/modules/auth/auth.routes.ts` | Routes | Type router, wire validation middleware and controllers. | Controllers | Low | Pending Approval |
| 45 | `backend/routes/productRoutes.js` | `backend/src/modules/products/product.routes.ts` | Routes | Type router, wire upload middleware and controllers. | Controllers | Low | Pending Approval |
| 46 | `backend/routes/orderRoutes.js` | `backend/src/modules/orders/order.routes.ts` | Routes | Type router, wire auth protection and controllers. | Controllers | Low | Pending Approval |
| 47 | `backend/routes/paymentRoutes.js` | `backend/src/modules/payments/payment.routes.ts` | Routes | Type router, protect payment routes. | Controllers | Low | Pending Approval |
| 48 | `backend/routes/analyticsRoutes.js` | `backend/src/modules/analytics/analytics.routes.ts` | Routes | Type router, apply admin guard. | Controllers | Low | Pending Approval |
| 49 | `backend/routes/documentOrderRoutes.js`| `backend/src/modules/studio/studio.routes.ts` | Routes | Consolidate double mounts to clean `/api/studio` prefix. | Controllers | Low | Pending Approval |
| 50 | `backend/routes/album.routes.js` | `backend/src/modules/albums/album.routes.ts` | Routes | Type router for catalog & calculation. | Controllers | Low | Pending Approval |
| 51 | `backend/routes/albumCheckout.routes.js`| Merged into `album.routes.ts` | Routes | Consolidate into `/api/albums/calculate`. | None | Low | Pending Approval |
| 52 | `backend/routes/albumOrder.routes.js` | `backend/src/modules/albums/albumOrder.routes.ts`| Routes | Type router with auth protection. | Controllers | Low | Pending Approval |
| 53 | `backend/routes/albumImageUpload.routes.js`| `backend/src/modules/albums/albumImage.routes.ts`| Routes | Type router with sanitized image handlers. | Controllers | Low | Pending Approval |
| 54 | `backend/routes/albumJson.routes.js` | Merged into `albumOrder.routes.ts` | Routes | Consolidate duplicate endpoints. | None | Low | Pending Approval |
| 55 | `backend/routes/chatRoutes.js` | `backend/src/modules/chat/chat.routes.ts` | Routes | Refactor route to `POST /api/chat`. | Controllers | Low | Pending Approval |
| 56 | `backend/routes/calculateRoutes.js` | **DELETE** | Routes | Delete unregistered broken file. | None | Low | Pending Approval |
| 57 | `backend/routes/order.routes.js` | **DELETE** | Routes | Delete unregistered broken duplicate. | None | Low | Pending Approval |
| 58 | `backend/routes/upload.routes.js` | **DELETE** | Routes | Delete unregistered broken file. | None | Low | Pending Approval |

---

## 3. Frontend Migration Checklist (52 Files in `src/`)

### 3.1 Entry, State & Contexts

| # | Current File Path | Target File Path | Type | Migration Action | Complexity | Status |
|---|---|---|---|---|---|---|
| 59 | `frontend/src/index.js` | `frontend/src/index.tsx` | Entry | Convert React 18 createRoot bootstrap to TSX. | Low | Pending Approval |
| 60 | `frontend/src/App.jsx` | `frontend/src/App.tsx` | Router | Type React Router v6 route configurations. | Low | Pending Approval |
| 61 | `frontend/src/redux/store.js` | `frontend/src/redux/store.ts` | Redux | Export `RootState` and `AppDispatch` types. | Low | Pending Approval |
| 62 | `frontend/src/redux/cartSlice.js` | `frontend/src/features/cart/slices/cartSlice.ts` | Redux | Type `ICartItem`, state, and PayloadActions. | Medium | Pending Approval |
| 63 | `frontend/src/context/AuthContext.jsx`| `frontend/src/context/AuthContext.tsx` | Context | Strongly type `AuthContextType`, user state, and hook. | Medium | Pending Approval |

### 3.2 Shared Components

| # | Current File Path | Target File Path | Type | Migration Action | Complexity | Status |
|---|---|---|---|---|---|---|
| 64 | `frontend/src/components/Navbar.jsx` | `frontend/src/components/layout/Navbar.tsx` | Component | Type component, consume typed auth and cart hooks. | Low | Pending Approval |
| 65 | `frontend/src/components/Footer.jsx` | `frontend/src/components/layout/Footer.tsx` | Component | Type static footer component. | Low | Pending Approval |
| 66 | `frontend/src/components/ProductCard.jsx`| `frontend/src/features/products/components/ProductCard.tsx`| Component | Type with explicit `ProductCardProps`. | Low | Pending Approval |
| 67 | `frontend/src/components/Chatbot.jsx` | `frontend/src/features/chat/components/Chatbot.tsx` | Component | Replace hardcoded URL with typed `chatApi.sendMessage`. | Medium | Pending Approval |

### 3.3 Core Pages

| # | Current File Path | Target File Path | Type | Migration Action | Complexity | Status |
|---|---|---|---|---|---|---|
| 68 | `frontend/src/pages/Home.jsx` | `frontend/src/pages/Home.tsx` | Page | Type product state and featured slice logic. | Low | Pending Approval |
| 69 | `frontend/src/pages/Shop.jsx` | `frontend/src/features/products/pages/Shop.tsx` | Page | Type catalog search and filtering state. | Low | Pending Approval |
| 70 | `frontend/src/pages/ProductDetail.jsx`| `frontend/src/features/products/pages/ProductDetail.tsx`| Page | Type route params (`useParams<{id: string}>`) and product state. | Medium | Pending Approval |
| 71 | `frontend/src/pages/Cart.jsx` | `frontend/src/features/cart/pages/Cart.tsx` | Page | Type cart actions and price calculations. | Low | Pending Approval |
| 72 | `frontend/src/pages/Checkout.jsx` | `frontend/src/features/checkout/pages/Checkout.tsx` | Page | Type address form, payment lifecycle, and order dispatch. | High | Pending Approval |
| 73 | `frontend/src/pages/OrderSuccess.jsx`| `frontend/src/features/checkout/pages/OrderSuccess.tsx`| Page | Type static confirmation view. | Low | Pending Approval |
| 74 | `frontend/src/pages/Login.jsx` | `frontend/src/features/auth/pages/Login.tsx` | Page | Type login form inputs and API response. | Low | Pending Approval |
| 75 | `frontend/src/pages/Register.jsx` | `frontend/src/features/auth/pages/Register.tsx` | Page | Type registration inputs and OTP response. | Low | Pending Approval |
| 76 | `frontend/src/pages/Profile.jsx` | `frontend/src/features/profile/pages/Profile.tsx` | Page | Type retail, document, and album order lists. | Medium | Pending Approval |
| 77 | `frontend/src/pages/About.jsx` | `frontend/src/pages/About.tsx` | Page | Type static view. | Low | Pending Approval |
| 78 | `frontend/src/pages/Disclaimer.jsx` | `frontend/src/pages/Disclaimer.tsx` | Page | Type static view. | Low | Pending Approval |
| 79 | `frontend/src/pages/ReturnPolicy.jsx`| `frontend/src/pages/ReturnPolicy.tsx` | Page | Type static view. | Low | Pending Approval |
| 80 | `frontend/src/pages/Studio.jsx` | `frontend/src/features/studio/pages/StudioLanding.tsx`| Page | Type service grid using typed `servicesData`. | Low | Pending Approval |

### 3.4 Service Hub & Studio Pages

| # | Current File Path | Target File Path | Type | Migration Action | Complexity | Status |
|---|---|---|---|---|---|---|
| 81 | `frontend/src/pages/services/DocumentService.jsx`| `frontend/src/features/studio/pages/DocumentHub.tsx`| Page | Type subservice router dispatch. | Low | Pending Approval |
| 82 | `frontend/src/pages/services/PhotoAlbumService.jsx`| `frontend/src/features/studio/pages/PhotoAlbumHub.tsx`| Page | Type subservice router dispatch. | Low | Pending Approval |
| 83 | `frontend/src/pages/services/EventPrintingService.jsx`| `frontend/src/features/studio/pages/EventHub.tsx`| Page | Type subservice directory. | Low | Pending Approval |
| 84 | `frontend/src/pages/services/GiftPrintingService.jsx`| `frontend/src/features/studio/pages/GiftHub.tsx`| Page | Type subservice directory. | Low | Pending Approval |
| 85 | `frontend/src/pages/studio/document/NotesPrinting.jsx`| `frontend/src/features/studio/services/NotesPrinting.tsx`| Studio | Remove hardcoded localhost URLs; type page calculator. | High | Pending Approval |
| 86 | `frontend/src/pages/studio/document/Photocopy.jsx`| `frontend/src/features/studio/services/Photocopy.tsx`| Studio | Remove hardcoded localhost URLs; type quantity multiplier. | High | Pending Approval |
| 87 | `frontend/src/pages/studio/document/PhotoPrinting.jsx`| `frontend/src/features/studio/services/PhotoPrinting.tsx`| Studio | Type sections, passport combos, remove hardcoded URLs. | **Critical** | Pending Approval |
| 88 | `frontend/src/pages/studio/Photo and Album Service/AlbumCreation.jsx`| `frontend/src/features/studio/services/AlbumCreation.tsx`| Studio | Type carousel, connect genuine order placement to backend. | **Critical** | Pending Approval |
| 89 | `frontend/src/pages/studio/.../BannerPoster.jsx`| `frontend/src/features/studio/stubs/BannerPoster.tsx`| Stub | Populate 0-byte file with typed placeholder component. | Low | Pending Approval |
| 90 | `frontend/src/pages/studio/.../EventMaterials.jsx`| `frontend/src/features/studio/stubs/EventMaterials.tsx`| Stub | Type placeholder component. | Low | Pending Approval |
| 91 | `frontend/src/pages/studio/.../InvitationCard.jsx`| `frontend/src/features/studio/stubs/InvitationCard.tsx`| Stub | Type placeholder component. | Low | Pending Approval |
| 92 | `frontend/src/pages/studio/.../CustomMugs.jsx`| `frontend/src/features/studio/stubs/CustomMugs.tsx`| Stub | Type placeholder component. | Low | Pending Approval |
| 93 | `frontend/src/pages/studio/.../TShirtPrinting.jsx`| `frontend/src/features/studio/stubs/TShirtPrinting.tsx`| Stub | Type placeholder component. | Low | Pending Approval |
| 94 | `frontend/src/pages/studio/.../DigitalRestoration.jsx`| `frontend/src/features/studio/stubs/DigitalRestoration.tsx`| Stub | Type placeholder component. | Low | Pending Approval |

### 3.5 Admin Pages

| # | Current File Path | Target File Path | Type | Migration Action | Complexity | Status |
|---|---|---|---|---|---|---|
| 95 | `frontend/src/admin/AdminDashboard.jsx` | `frontend/src/features/admin/pages/AdminDashboard.tsx`| Admin | Type metrics card stats and navigation guards. | Low | Pending Approval |
| 96 | `frontend/src/admin/AdminOrders.jsx` | `frontend/src/features/admin/pages/AdminOrders.tsx` | Admin | Type retail, document, and album order management tables. | Medium | Pending Approval |
| 97 | `frontend/src/admin/AdminProducts.jsx` | `frontend/src/features/admin/pages/AdminProducts.tsx` | Admin | Type product table and delete actions. | Low | Pending Approval |
| 98 | `frontend/src/admin/AdminUsers.jsx` | `frontend/src/features/admin/pages/AdminUsers.tsx` | Admin | Type user directory table and roles. | Low | Pending Approval |
| 99 | `frontend/src/admin/AddProduct.jsx` | `frontend/src/features/admin/pages/AddProduct.tsx` | Admin | Type product creation form and multipart FormData. | Medium | Pending Approval |
| 100| `frontend/src/admin/EditProduct.jsx` | `frontend/src/features/admin/pages/EditProduct.tsx` | Admin | Type product update form and optional file upload. | Medium | Pending Approval |

### 3.6 Data, Services & Stylesheets

| # | Current File Path | Target File Path | Type | Migration Action | Complexity | Status |
|---|---|---|---|---|---|---|
| 101| `frontend/src/data/servicesData.js` | `frontend/src/features/studio/data/servicesData.ts`| Data | Add `IServiceCategory` interface and typed exports. | Low | Pending Approval |
| 102| `frontend/src/services/categoryService.js`| **DELETE** | Service | Delete dead file calling phantom endpoint. | Low | Pending Approval |
| 103| `frontend/src/styles/global.css` | `frontend/src/styles/global.css` | CSS | Preserved as-is. | Low | Retained |
| 104| `frontend/src/styles/navbar.css` | `frontend/src/styles/navbar.css` | CSS | Preserved as-is. | Low | Retained |
| 105| `frontend/src/styles/auth.css` | `frontend/src/styles/auth.css` | CSS | Preserved as-is. | Low | Retained |
| 106| `frontend/src/styles/cart.css` | `frontend/src/styles/cart.css` | CSS | Preserved as-is. | Low | Retained |
| 107| `frontend/src/styles/product.css` | `frontend/src/styles/product.css` | CSS | Preserved as-is. | Low | Retained |
| 108| `frontend/src/styles/studio.css` | `frontend/src/styles/studio.css` | CSS | Preserved as-is. | Low | Retained |
| 109| `frontend/src/styles/albumCreation.css`| `frontend/src/styles/albumCreation.css` | CSS | Preserved as-is. | Low | Retained |
| 110| `frontend/src/components/Chatbot.css` | `frontend/src/styles/Chatbot.css` | CSS | Preserved as-is. | Low | Retained |
