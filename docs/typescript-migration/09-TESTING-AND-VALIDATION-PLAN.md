# 09 - TESTING STRATEGY & COMPREHENSIVE VALIDATION PLAN

**Project:** StudioNest — Full-Stack Verification Architecture  
**Audit Author:** Principal Software Architect & QA Lead  
**Date:** November 2026  
**Status:** Verification Blueprint & Quality Assurance Plan  

---

## 1. Testing Philosophy & Quality Standard

The primary objective of the TypeScript migration is to preserve zero-defect operational continuity while achieving strict type safety. To ensure that not a single feature or business calculation regresses:

1. **Strict Automated Type Checking:** Every phase must pass `tsc --noEmit` with zero errors.
2. **Deterministic Mathematical Testing:** Core pricing and sheet formulas (`calculateSheetsAndPrice`, page count multipliers, photo combos) must be verified against fixed test matrices.
3. **End-to-End Workflow Verification:** Real HTTP simulations will validate multi-step customer journeys: registration, product ordering, document uploads, and payment flows.
4. **Zero Untested Code Claims:** No test is ever reported as passed unless physically executed with terminal logs.

---

## 2. Recommended Testing Stack & Compatibility

### 2.1 Backend Testing Stack

| Tool / Library | Version | Purpose | Compatibility Justification |
|---|---|---|---|
| **Jest** | `^29.7.0` | Test runner and assertion library | Industry standard for Node.js backends. 100% compatible with Express 5 and Mongoose 9 via `ts-jest`. |
| **ts-jest** | `^29.2.0` | TypeScript preprocessor for Jest | Enables in-memory compilation and direct testing of `.ts` files without manual pre-building. |
| **Supertest** | `^7.0.0` | HTTP assertion library | Interacts directly with the Express `app` instance without binding to physical network ports. |
| **mongodb-memory-server** | `^10.1.0` | Ephemeral in-memory MongoDB | Runs isolated, reproducible database integration tests without polluting live databases. |
| **@types/jest**, **@types/supertest** | Latest | TypeScript definitions | Provides full autocompletion and type checking for test assertions and HTTP requests. |

### 2.2 Frontend Testing Stack

| Tool / Library | Version | Purpose | Compatibility Justification |
|---|---|---|---|
| **Jest (Built into CRA)** | `27.x / 29.x` | Unit & component test runner | Pre-configured in `react-scripts 5.0.1`. Activated via `npm test`. |
| **React Testing Library** | `^14.0.0` | Component DOM testing | Standard tool for user-centric React testing; works natively with React 18 `createRoot`. |
| **@testing-library/user-event** | `^14.0.0` | User interaction simulation | Accurate simulation of clicks, typing, and drag-and-drop file inputs. |
| **@testing-library/jest-dom** | `^6.0.0` | Custom DOM matchers | Extends Jest with assertions like `.toBeInTheDocument()` and `.toHaveValue()`. |

---

## 3. Test Suites & Verification Coverage Matrix

```
+--------------------------------------------------------------------------------------------------+
|                                  TEST SUITE EXECUTION MATRIX                                     |
+---------------------+-------------------------------+--------------------------------------------+
| TEST SUITE          | TARGET SCOPE                  | PRIMARY VERIFICATION OBJECTIVE             |
+---------------------+-------------------------------+--------------------------------------------+
| 1. Unit Tests       | Pure functions & utilities    | Sheet calculations, string sanitizers      |
| 2. Model Tests      | Mongoose document schemas     | Validation rules, defaults, required keys  |
| 3. Service Tests    | Business domain logic         | Order assembly, Cloudinary, Gemini prompts |
| 4. Middleware Tests | Express middleware pipeline   | JWT parsing, role checks, Multer limits    |
| 5. Controller Tests | HTTP request/response         | Status codes, headers, DTO validation      |
| 6. Integration Tests| End-to-end API workflows      | Full DB lifecycle with in-memory Mongo     |
| 7. Security Tests   | Vulnerability exploits        | Path traversal, multi-tenant photo access  |
| 8. Redux Tests      | Cart state & reducers         | addToCart, removeFromCart, local storage   |
| 9. Component Tests  | React UI components           | Form submission, loading & error states    |
+---------------------+-------------------------------+--------------------------------------------+
```

---

## 4. Detailed Test Specifications by Domain

### 4.1 Unit Test Specifications

#### Suite UT-01: Album Sheet and Price Calculation (`src/utils/albumCalculation.ts`)
- **Test Case 1.1:** Exact division: 12 images with 3 images/sheet ($12 / 3 = 4$ sheets). Verify `sheets === 4` and `totalPrice === 4 * pricePerSheet`.
- **Test Case 1.2:** Inexact division with ceiling: 13 images with 3 images/sheet ($\lceil 13 / 3 \rceil = 5$ sheets). Verify `sheets === 5`.
- **Test Case 1.3:** Zero images: verify `sheets === 0` and `totalPrice === 0`.
- **Test Case 1.4:** Invalid negative numbers: verify function throws `BadRequestError`.
- **Test Case 1.5:** Zero or negative `imagesPerSheet`: verify function throws error to prevent division by zero.

#### Suite UT-02: Path Traversal Security Sanitizer (`src/utils/security.ts`)
- **Test Case 2.1:** Standard valid filename: `'image-123.jpg'` -> returns sanitized name.
- **Test Case 2.2:** Simple directory traversal: `'../../server.js'` -> throws `ForbiddenError` or strips `../`.
- **Test Case 2.3:** Encoded directory traversal: `'%2e%2e%2fserver.js'` -> throws `ForbiddenError`.
- **Test Case 2.4:** Null-byte injection: `'image.jpg\0.js'` -> throws error.

---

### 4.2 Backend API Integration Test Specifications

#### Suite IT-01: Authentication Workflow (`/api/auth`)
1. `POST /api/auth/register` with valid credentials:
   - Expect `201 Created`.
   - Response contains `_id`, `name`, `email`, `role: 'user'`, and valid `token`.
   - Verify user exists in MongoDB and password is not stored in plaintext.
2. `POST /api/auth/register` with duplicate email:
   - Expect `400 Bad Request` with `{"message": "User already exists"}`.
3. `POST /api/auth/login` with correct password:
   - Expect `200 OK` and valid JWT token.
4. `POST /api/auth/login` with incorrect password:
   - Expect `401 Unauthorized`.
5. `GET /api/auth/users` with user token vs admin token:
   - User token -> Expect `401 Unauthorized` / `403 Forbidden`.
   - Admin token -> Expect `200 OK` and user array.

#### Suite IT-02: Product Catalog & Image Upload (`/api/products`)
1. `GET /api/products`:
   - Expect `200 OK` and array of seeded products.
2. `POST /api/products` (Admin):
   - Submit multipart form data with image.
   - Expect `201 Created` with secure Cloudinary `imageUrl`.
   - Verify temporary local upload file was deleted from disk.
3. `DELETE /api/products/:id` (Admin):
   - Expect `200 OK`. Subsequent `GET /api/products/:id` returns `404 Not Found`.

#### Suite IT-03: Document Order Processing (`/api/orders/document`)
1. `POST /api/upload/calculate-pages`:
   - Send sample multi-page PDF buffer.
   - Expect `200 OK` with accurate `totalPages` count parsed via `pdf-parse`.
2. `POST /api/orders/document`:
   - Submit `notes-printing` payload with JWT token.
   - Expect `201 Created` with order stored in `studios` collection linked to `req.user._id`.
3. `GET /api/orders/document`:
   - User queries own orders -> Returns their created order.
   - Distinct user queries -> Order is isolated and not returned.

#### Suite IT-04: Security Regression Verification
1. **Path Traversal on Image Deletion:**
   - Execute `DELETE /api/album-images/..%2F..%2Fserver.js` with authenticated JWT.
   - Expect `400 Bad Request` or `403 Forbidden`.
   - Assert `server.js` remains intact on disk.
2. **Multi-Tenant Photo Isolation:**
   - User A uploads photo.
   - User B executes `GET /api/album-images`.
   - Expect User B receives only User B's images (User A's photos are not present).

---

### 4.3 Frontend Component & State Test Specifications

#### Suite FT-01: Redux Cart Slice (`cartSlice.ts`)
- **Test 1.1:** `addToCart` with new item: cart length increases; `localStorage` reflects update.
- **Test 1.2:** `addToCart` with existing item: quantity increments without duplicating line item.
- **Test 1.3:** `removeFromCart`: target item removed by `productId`.
- **Test 1.4:** `clearCart`: array empties; `localStorage` key is cleared.

#### Suite FT-02: AuthContext & Session Flow (`AuthContext.tsx`)
- **Test 2.1:** Initial state initializes from `localStorage.getItem('userInfo')`.
- **Test 2.2:** `login()` sets state and writes JSON string to `localStorage`.
- **Test 2.3:** `logout()` resets user to `null` and removes key from `localStorage`.

#### Suite FT-03: Studio Document Calculators
- **NotesPrinting Component:**
  - Mock API page count response of 50 pages.
  - Switch print type from B&W (₹1) to Color (₹3).
  - Verify total price updates reactively from ₹50 to ₹150.
- **AlbumCreation Component:**
  - Select 'Karizma Album' (3 images/sheet, ₹100/sheet).
  - Upload 7 dummy images.
  - Verify UI computes $\lceil 7 / 3 \rceil = 3$ sheets and displays ₹300 total cost.

---

## 5. Acceptance Gates for Phase Completion

Before any phase is considered complete and approved:

1. **Compilation Gate:**
   - `tsc --noEmit` must output **zero errors** under `"strict": true`.
2. **Test Execution Gate:**
   - `npm test` runs all Jest unit and integration tests with **100% pass rate**.
3. **Build Gate:**
   - Backend `npm run build` generates clean CommonJS output in `backend/dist/`.
   - Frontend `npm run build` generates production bundle in `frontend/build/`.
4. **Zero-Warning Gate:**
   - ESLint and TypeScript linters output zero unused variables or implicit any warnings.
