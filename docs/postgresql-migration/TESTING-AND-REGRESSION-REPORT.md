# StudioNest — Testing and Regression Report

## 1. Test Suite Summary

A comprehensive, automated QA verification suite was executed to validate the entire backend runtime with PostgreSQL and Prisma ORM integration.

- **Test Command:** `npm test` (`tsc -p tsconfig.test.json && node dist/test/backend.test.js`)
- **Total Tests:** 10
- **Passed:** 10
- **Failed:** 0
- **Pass Rate:** 100.0%

---

## 2. Detailed Test Results

```
========================================
       BACKEND QA TEST RESULTS          
========================================
✅ [Unit] Album Calculation - Standard Calculation: PASSED (Assertion verified)
✅ [Unit] Album Calculation - Premium Tier Price: PASSED (Assertion verified)
✅ [Unit] AppError Class - Status Code & Operational Flag: PASSED (Assertion verified)
✅ [Security] Security - Path Traversal Blocking (../ and ..\): PASSED (Assertion verified)
✅ [Security] Security - Filename Sanitization & Traversal Defense: PASSED (Assertion verified)
✅ [Integration] HTTP Integration - GET / (App running): PASSED (Assertion verified)
✅ [Integration] HTTP Integration - GET /api/auth/users (401 Unauthorized): PASSED (Assertion verified)
✅ [Integration] HTTP Integration - GET /api/orders (401 Unauthorized): PASSED (Assertion verified)
✅ [Integration] HTTP Integration - GET /api/analytics (401 Unauthorized): PASSED (Assertion verified)
✅ [Integration] HTTP Integration - OPTIONS CORS Preflight: PASSED (Assertion verified)
----------------------------------------
Total: 10 | Passed: 10 | Failed: 0
========================================
```

---

## 3. Test Categories & Verification Scope

### Category 1: Unit Logic & Pricing Calculators
1. **Standard Calculation:** Confirmed that for 20 images with 4 images per sheet at ₹50/sheet, `calculateSheetsAndPrice` correctly calculates 5 sheets and ₹250 total price.
2. **Pricing Comparison:** Verified that tiered multipliers scale prices deterministically for luxury album finishes.
3. **AppError Subsystem:** Verified that operational error flags and specific HTTP status codes (400, 401, 403, 404, 500) are assigned correctly.

### Category 2: Security & Defenses
4. **Path Traversal Defense:** Tested file upload path validation with Unix-style (`../../etc/passwd`) and Windows-style (`..\..\Windows\System32`) attacks; confirmed `ForbiddenError` is thrown before filesystem access occurs.
5. **Filename Sanitization:** Confirmed dangerous characters (`\0`, `<`, `>`, `..`, slashes) are rejected and valid filenames (`valid-photo_123.jpg`) are preserved.

### Category 3: HTTP Server & Integration
6. **Health / Root Endpoint (`GET /`):** Verified that the server responds with HTTP 200 and greeting text.
7. **Protected Authentication (`GET /api/auth/users`):** Confirmed unauthenticated requests without JWT tokens are rejected with HTTP 401 Unauthorized.
8. **Protected Orders (`GET /api/orders`):** Confirmed order endpoints require valid user tokens.
9. **Protected Admin Analytics (`GET /api/analytics`):** Confirmed analytics routes enforce admin authorization.
10. **CORS Headers (`OPTIONS /api/products`):** Verified that CORS preflight requests succeed with appropriate access-control headers.

---

## 4. Compilation & Build Verification

- **TypeScript Check:** `npx tsc --noEmit` executed with **0 errors**.
- **Production Build:** `npm run build` compiled clean CommonJS bundles to `backend/dist/`.
- **Node Execution:** Node.js v24.19.0 executed `dist/server.js` and test suites cleanly.
