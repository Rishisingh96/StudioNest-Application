# 04 - COMPLETE API INVENTORY & INTEGRATION MAPPING

**Project:** StudioNest — Full-Stack API Layer  
**Audit Author:** Principal Software Architect & Migration Specialist  
**Date:** November 2026  
**Status:** Complete A-to-Z Endpoint Audit (Phase 1 Baseline)  

---

## 1. Executive Summary & Routing Architecture

The StudioNest backend registers **13 route modules** mounted across specific URL prefixes in `backend/server.js`, while **3 route modules** exist as unregistered dead files. In total, **41 API endpoints** are registered in the server pipeline.

This inventory provides an exhaustive, field-by-field audit of every single endpoint, maps consumer frontend components, flags payload/response mismatches, and exposes security/authorization gaps.

---

## 2. Master API Endpoint Inventory

### 2.1 Authentication & User APIs (`/api/auth`)
*Mount Point:* `backend/server.js` line 22 -> `backend/routes/authRoutes.js`

#### Endpoint 1: Register User
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/auth/register`
3. **Route File:** `backend/routes/authRoutes.js`
4. **Controller & Action:** `authController.registerUser`
5. **Middleware Chain:** None (Public)
6. **Authentication Requirement:** Public (No token)
7. **Authorization Requirement:** None
8. **Request Parameters:** None
9. **Request Body:**
   ```json
   {
     "name": "string (required)",
     "email": "string (required)",
     "password": "string (required)"
   }
   ```
10. **Response Structure:**
    - *Success (201 Created):*
      ```json
      {
        "_id": "ObjectId",
        "name": "string",
        "email": "string",
        "role": "user | admin",
        "token": "JWT string"
      }
      ```
    - *Error (400 Bad Request):* `{"message": "User already exists" | "Invalid user data"}`
    - *Error (500 Server Error):* `{"message": "error string"}`
11. **Database Models:** `backend/models/User.js` (`users` collection)
12. **Frontend Consumer:** `frontend/src/pages/Register.jsx` (lines 16–21)
13. **Implementation Status:** Functional. Dispatches OTP email via Nodemailer.
14. **Risks & Migration Notes:** Email dispatch is awaited inside the main request loop; if SMTP fails, registration may fail with a 500 error. Input should be validated with Zod.

#### Endpoint 2: Login User
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/auth/login`
3. **Route File:** `backend/routes/authRoutes.js`
4. **Controller & Action:** `authController.loginUser`
5. **Middleware Chain:** None (Public)
6. **Authentication Requirement:** Public (No token)
7. **Authorization Requirement:** None
8. **Request Parameters:** None
9. **Request Body:**
   ```json
   {
     "email": "string (required)",
     "password": "string (required)"
   }
   ```
10. **Response Structure:**
    - *Success (200 OK):*
      ```json
      {
        "_id": "ObjectId",
        "name": "string",
        "email": "string",
        "role": "user | admin",
        "token": "JWT string"
      }
      ```
    - *Error (401 Unauthorized):* `{"message": "Invalid email or password"}`
11. **Database Models:** `backend/models/User.js` (`users` collection)
12. **Frontend Consumer:** `frontend/src/pages/Login.jsx` (lines 15–20)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** No rate limiting or brute force protection against password guessing.

#### Endpoint 3: Get All Users (Admin)
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/auth/users`
3. **Route File:** `backend/routes/authRoutes.js`
4. **Controller & Action:** `authController.getUsers`
5. **Middleware Chain:** `protect` (`authMiddleware.js`), `admin` (`adminMiddleware.js`)
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Role: `'admin'`
8. **Request Parameters:** None
9. **Request Body:** None
10. **Response Structure:**
    - *Success (200 OK):*
      ```json
      [
        {
          "_id": "ObjectId",
          "name": "string",
          "email": "string",
          "role": "user | admin",
          "createdAt": "ISO date string",
          "updatedAt": "ISO date string"
        }
      ]
      ```
11. **Database Models:** `backend/models/User.js` (`users` collection)
12. **Frontend Consumer:** `frontend/src/admin/AdminUsers.jsx` (lines 10–13)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** Unpaginated query (`User.find({})`). Will experience memory degradation if user count grows significantly.

---

### 2.2 Product Catalog APIs (`/api/products`)
*Mount Point:* `backend/server.js` line 23 -> `backend/routes/productRoutes.js`

#### Endpoint 4: Get All Products
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/products`
3. **Route File:** `backend/routes/productRoutes.js`
4. **Controller & Action:** `productController.getProducts`
5. **Middleware Chain:** None (Public)
6. **Authentication Requirement:** Public
7. **Authorization Requirement:** None
8. **Request Parameters:** None
9. **Request Body:** None
10. **Response Structure:**
    - *Success (200 OK):* Array of Product objects
      ```json
      [
        {
          "_id": "ObjectId",
          "name": "string",
          "description": "string",
          "price": "number",
          "category": "string",
          "stock": "number",
          "imageUrl": "string",
          "ratings": "number",
          "numReviews": "number",
          "createdAt": "ISO date",
          "updatedAt": "ISO date"
        }
      ]
      ```
11. **Database Models:** `backend/models/Product.js` (`products` collection)
12. **Frontend Consumers:** 
    - `frontend/src/pages/Home.jsx` (lines 14–16)
    - `frontend/src/pages/Shop.jsx` (lines 13–15)
    - `frontend/src/admin/AdminProducts.jsx` (lines 11–13)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** Unpaginated. Search filtering is performed purely clientside in `Shop.jsx`. Needs serverside pagination and text search indexing.

#### Endpoint 5: Get Product By ID
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/products/:id`
3. **Route File:** `backend/routes/productRoutes.js`
4. **Controller & Action:** `productController.getProductById`
5. **Middleware Chain:** None (Public)
6. **Authentication Requirement:** Public
7. **Authorization Requirement:** None
8. **Request Parameters:** `id` (MongoDB ObjectId in path)
9. **Request Body:** None
10. **Response Structure:**
    - *Success (200 OK):* Single Product object
    - *Error (404 Not Found):* `{"message": "Product not found"}`
11. **Database Models:** `backend/models/Product.js`
12. **Frontend Consumers:** 
    - `frontend/src/pages/ProductDetail.jsx` (lines 16–18)
    - `frontend/src/admin/EditProduct.jsx` (lines 16–18)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** Invalid ObjectId string formats cause Mongoose CastError, resulting in a 500 error instead of a clean 400 or 404 response.

#### Endpoint 6: Create Product (Admin)
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/products`
3. **Route File:** `backend/routes/productRoutes.js`
4. **Controller & Action:** `productController.createProduct`
5. **Middleware Chain:** `protect`, `admin`, `upload.single('image')`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Role: `'admin'`
8. **Request Parameters:** None
9. **Request Body:** `multipart/form-data`:
   - `name`: string
   - `description`: string
   - `price`: number
   - `category`: string
   - `stock`: number
   - `image`: binary file (optional in Multer, required in Cloudinary logic)
10. **Response Structure:**
    - *Success (201 Created):* Created Product object
11. **Database Models:** `backend/models/Product.js`
12. **Frontend Consumer:** `frontend/src/admin/AddProduct.jsx` (lines 34–38)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** Temporary upload files in `uploads/` are never deleted after uploading to Cloudinary.

#### Endpoint 7: Update Product (Admin)
1. **HTTP Method:** `PUT`
2. **Complete URL:** `/api/products/:id`
3. **Route File:** `backend/routes/productRoutes.js`
4. **Controller & Action:** `productController.updateProduct`
5. **Middleware Chain:** `protect`, `admin`, `upload.single('image')`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Role: `'admin'`
8. **Request Parameters:** `id` (path)
9. **Request Body:** `multipart/form-data` with optional `image` file
10. **Response Structure:**
    - *Success (200 OK):* Updated Product object
11. **Database Models:** `backend/models/Product.js`
12. **Frontend Consumer:** `frontend/src/admin/EditProduct.jsx` (lines 34–38)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** Leaves orphaned temporary files on disk when image is uploaded.

#### Endpoint 8: Delete Product (Admin)
1. **HTTP Method:** `DELETE`
2. **Complete URL:** `/api/products/:id`
3. **Route File:** `backend/routes/productRoutes.js`
4. **Controller & Action:** `productController.deleteProduct`
5. **Middleware Chain:** `protect`, `admin`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Role: `'admin'`
8. **Request Parameters:** `id` (path)
9. **Request Body:** None
10. **Response Structure:**
    - *Success (200 OK):* `{"message": "Product removed"}`
11. **Database Models:** `backend/models/Product.js`
12. **Frontend Consumer:** `frontend/src/admin/AdminProducts.jsx` (lines 20–23)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** Does not delete the associated image asset from Cloudinary.

---

### 2.3 E-Commerce Orders APIs (`/api/orders`)
*Mount Point:* `backend/server.js` line 24 -> `backend/routes/orderRoutes.js`

#### Endpoint 9: Create Order
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/orders`
3. **Route File:** `backend/routes/orderRoutes.js`
4. **Controller & Action:** `orderController.addOrderItems`
5. **Middleware Chain:** `protect`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Any authenticated user
8. **Request Parameters:** None
9. **Request Body:**
   ```json
   {
     "items": [
       {
         "productId": "ObjectId",
         "qty": "number",
         "price": "number"
       }
     ],
     "totalAmount": "number",
     "address": {
       "fullName": "string",
       "street": "string",
       "city": "string",
       "postalCode": "string",
       "country": "string"
     },
     "paymentId": "string"
   }
   ```
10. **Response Structure:**
    - *Success (201 Created):* Created Order document
    - *Error (400 Bad Request):* `{"message": "No order items"}`
11. **Database Models:** `backend/models/Order.js` (`orders` collection)
12. **Frontend Consumer:** `frontend/src/pages/Checkout.jsx` (lines 61–73)
13. **Implementation Status:** Functional. Dispatches confirmation email.
14. **Risks & Migration Notes:** Accepts client-provided item prices and total amounts without verification against product records. Does not reduce product stock.

#### Endpoint 10: Get My Orders
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/orders/myorders`
3. **Route File:** `backend/routes/orderRoutes.js`
4. **Controller & Action:** `orderController.getMyOrders`
5. **Middleware Chain:** `protect`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Authenticated user (`req.user._id`)
8. **Request Parameters:** None
9. **Request Body:** None
10. **Response Structure:**
    - *Success (200 OK):* Array of Order documents belonging to caller
11. **Database Models:** `backend/models/Order.js`
12. **Frontend Consumer:** `frontend/src/pages/Profile.jsx` (lines 20–22)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** Unpaginated.

#### Endpoint 11: Get All Orders (Admin)
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/orders`
3. **Route File:** `backend/routes/orderRoutes.js`
4. **Controller & Action:** `orderController.getOrders`
5. **Middleware Chain:** `protect`, `admin`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Role: `'admin'`
8. **Request Parameters:** None
9. **Request Body:** None
10. **Response Structure:**
    - *Success (200 OK):* Array of all Order documents populated with `userId` (`id name`)
11. **Database Models:** `backend/models/Order.js`
12. **Frontend Consumer:** `frontend/src/admin/AdminOrders.jsx` (lines 12–14)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** Unpaginated.

#### Endpoint 12: Update Order Status (Admin)
1. **HTTP Method:** `PUT`
2. **Complete URL:** `/api/orders/:id/status`
3. **Route File:** `backend/routes/orderRoutes.js`
4. **Controller & Action:** `orderController.updateOrderStatus`
5. **Middleware Chain:** `protect`, `admin`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Role: `'admin'`
8. **Request Parameters:** `id` (path)
9. **Request Body:** `{"status": "Pending | Shipped | Delivered"}`
10. **Response Structure:**
    - *Success (200 OK):* Updated Order document
11. **Database Models:** `backend/models/Order.js`
12. **Frontend Consumer:** `frontend/src/admin/AdminOrders.jsx` (lines 30–34)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** No validation on status enum in controller; relies only on schema enforcement.

---

### 2.4 Payment APIs (`/api/payment`)
*Mount Point:* `backend/server.js` line 25 -> `backend/routes/paymentRoutes.js`

#### Endpoint 13: Create Payment Order
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/payment/order`
3. **Route File:** `backend/routes/paymentRoutes.js`
4. **Controller & Action:** `paymentController.createOrder`
5. **Middleware Chain:** None (Public)
6. **Authentication Requirement:** Public
7. **Authorization Requirement:** None
8. **Request Parameters:** None
9. **Request Body:** `{"amount": "number"}`
10. **Response Structure:**
    - *Success (200 OK):*
      ```json
      {
        "id": "ORDER_1777..._xyz",
        "amount": 299.99,
        "currency": "INR",
        "qr_code_url": "https://api.qrserver.com/v1/create-qr-code/?...",
        "status": "pending",
        "created_at": "ISO timestamp"
      }
      ```
11. **Database Models:** None (In-memory simulation)
12. **Frontend Consumer:** `frontend/src/pages/Checkout.jsx` (lines 26–30)
13. **Implementation Status:** Functional Mock.
14. **Risks & Migration Notes:** Unprotected. Hardcoded UPI VPA `admin@rishi.com`.

#### Endpoint 14: Verify Payment
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/payment/verify`
3. **Route File:** `backend/routes/paymentRoutes.js`
4. **Controller & Action:** `paymentController.verifyPayment`
5. **Middleware Chain:** None
6. **Authentication Requirement:** Public
7. **Authorization Requirement:** None
8. **Request Body:** `{"orderId": "string", "amount": "number"}`
9. **Response Structure:** Always returns status 200 with synthetic `payment_id`
10. **Database Models:** None
11. **Frontend Consumer:** Unused by frontend directly (frontend calls complete).
12. **Implementation Status:** Functional Mock.

#### Endpoint 15: Complete Payment
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/payment/complete/:orderId`
3. **Route File:** `backend/routes/paymentRoutes.js`
4. **Controller & Action:** `paymentController.completePayment`
5. **Middleware Chain:** None
6. **Authentication Requirement:** Public
7. **Authorization Requirement:** None
8. **Request Parameters:** `orderId` (path)
9. **Request Body:** None
10. **Response Structure:** Always returns status 200 with synthetic `payment_id`
11. **Database Models:** None
12. **Frontend Consumer:** `frontend/src/pages/Checkout.jsx` (lines 52–55)
13. **Implementation Status:** Functional Mock.

---

### 2.5 Analytics APIs (`/api/analytics`)
*Mount Point:* `backend/server.js` line 26 -> `backend/routes/analyticsRoutes.js`

#### Endpoint 16: Get Admin Statistics
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/analytics`
3. **Route File:** `backend/routes/analyticsRoutes.js`
4. **Controller & Action:** `analyticsController.getAdminStats`
5. **Middleware Chain:** `protect`, `admin`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Role: `'admin'`
8. **Request Parameters:** None
9. **Request Body:** None
10. **Response Structure:**
    - *Success (200 OK):*
      ```json
      {
        "totalOrders": 12,
        "totalProducts": 4,
        "totalUsers": 25,
        "totalRevenue": 14250.00
      }
      ```
11. **Database Models:** `backend/models/Order.js`, `backend/models/Product.js`, `backend/models/User.js`
12. **Frontend Consumer:** `frontend/src/admin/AdminDashboard.jsx` (lines 18–20)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** Loads all order rows into memory to reduce revenue sum. Completely ignores revenue from `Studio` and `AlbumOrder` services.

---

### 2.6 Document & Studio Printing APIs (`/api/upload` & `/api/orders/document`)
*Mount Point:* `backend/server.js` line 27 & 28 -> `backend/routes/documentOrderRoutes.js`

#### Endpoint 17: Upload Files & Calculate Pages
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/upload/calculate-pages` (also reachable via `/api/orders/document/calculate-pages`)
3. **Route File:** `backend/routes/documentOrderRoutes.js`
4. **Controller & Action:** `uploadController.calculatePages`
5. **Middleware Chain:** `uploadMultiple` (`multer.memoryStorage()`, max 10 files, 10MB limit)
6. **Authentication Requirement:** Public
7. **Authorization Requirement:** None
8. **Request Parameters:** None
9. **Request Body:** `multipart/form-data` with field `'files'`
10. **Response Structure:**
    - *Success (200 OK):*
      ```json
      {
        "totalPages": 24,
        "uploadedFiles": [
          {
            "originalName": "notes.pdf",
            "pages": 24,
            "size": 1048576,
            "mimetype": "application/pdf"
          }
        ]
      }
      ```
11. **Database Models:** None (in-memory parsing)
12. **Frontend Consumers:**
    - `frontend/src/pages/studio/document/NotesPrinting.jsx` (line 47: `http://localhost:5000/api/upload/calculate-pages`)
    - `frontend/src/pages/studio/document/Photocopy.jsx` (line 76: `http://localhost:5000/api/upload/calculate-pages`)
13. **Implementation Status:** Functional.
14. **Risks & Migration Notes:** Frontend hardcodes `http://localhost:5000/`.

#### Endpoint 18: Create Studio / Document Order
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/orders/document` (also reachable via `/api/upload`)
3. **Route File:** `backend/routes/documentOrderRoutes.js`
4. **Controller & Action:** `documentOrderController.createDocumentOrder`
5. **Middleware Chain:** `protect`, `handleFileData`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Authenticated user (`req.user._id`)
8. **Request Body:**
   ```json
   {
     "serviceType": "notes-printing | photocopy | lamination | photo-printing",
     "printType": "bw | color (optional)",
     "quantity": "number (optional)",
     "totalPages": "number (optional)",
     "laminationType": "glossy | matte (optional)",
     "totalPrice": "number (required)",
     "files": "array of studioFileSchema objects (optional)",
     "photos": "array of photoPrintItemSchema objects (optional)"
   }
   ```
9. **Response Structure:**
   - *Success (201 Created):*
     ```json
     {
       "message": "Order placed successfully",
       "order": {
         "id": "ObjectId",
         "serviceType": "string",
         "totalPrice": 150,
         "status": "pending",
         "createdAt": "ISO date"
       }
     }
     ```
10. **Database Models:** `backend/models/Studio.js` (`studios` collection)
11. **Frontend Consumers:**
    - `frontend/src/pages/studio/document/NotesPrinting.jsx` (line 101)
    - `frontend/src/pages/studio/document/Photocopy.jsx` (line 145)
    - `frontend/src/pages/studio/document/PhotoPrinting.jsx` (line 356)
12. **Implementation Status:** Functional.
13. **Risks & Migration Notes:** In `studioOrderService.js`, `photocopy` orders omit `files` and `totalPages` on insert. All 3 frontend components hardcode `http://localhost:5000/`.

#### Endpoint 19: Get User Document Orders
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/orders/document`
3. **Route File:** `backend/routes/documentOrderRoutes.js`
4. **Controller & Action:** `documentOrderController.getDocumentOrders`
5. **Middleware Chain:** `protect`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Authenticated user (`req.user._id`)
8. **Response Structure:** Array of `Studio` documents (limit 50)
9. **Database Models:** `backend/models/Studio.js`
10. **Frontend Consumer:** `frontend/src/pages/Profile.jsx` (line 23)
11. **Implementation Status:** Functional.

#### Endpoint 20: Get All Document Orders (Admin)
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/orders/document/admin`
3. **Route File:** `backend/routes/documentOrderRoutes.js`
4. **Controller & Action:** `documentOrderController.getAllDocumentOrders`
5. **Middleware Chain:** `protect`, `admin`
6. **Authentication Requirement:** Protected (Bearer JWT)
7. **Authorization Requirement:** Role: `'admin'`
8. **Response Structure:** Array of `Studio` documents populated with `userId` (`name email`) (limit 200)
9. **Database Models:** `backend/models/Studio.js`
10. **Frontend Consumer:** `frontend/src/admin/AdminOrders.jsx` (line 15)
11. **Implementation Status:** Functional.

#### Endpoint 21: Get Single Document Order
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/orders/document/:id`
3. **Route File:** `backend/routes/documentOrderRoutes.js`
4. **Controller & Action:** `documentOrderController.getDocumentOrder`
5. **Middleware Chain:** `protect`
6. **Authentication Requirement:** Protected
7. **Authorization Requirement:** Scoped to caller: `Studio.findOne({ _id: id, userId })`
8. **Frontend Consumer:** None directly in current UI.
9. **Implementation Status:** Functional.

#### Endpoint 22: Update Document Order Status (Admin)
1. **HTTP Method:** `PUT`
2. **Complete URL:** `/api/orders/document/:id/status`
3. **Route File:** `backend/routes/documentOrderRoutes.js`
4. **Controller & Action:** `documentOrderController.updateOrderStatus`
5. **Middleware Chain:** `protect`, `admin`
6. **Authentication Requirement:** Protected
7. **Authorization Requirement:** Role: `'admin'`
8. **Request Body:** `{"status": "pending | processing | completed | cancelled"}`
9. **Response Structure:** Updated `Studio` document
10. **Database Models:** `backend/models/Studio.js`
11. **Frontend Consumer:** `frontend/src/admin/AdminOrders.jsx` (lines 41–45)
12. **Implementation Status:** Functional.

---

### 2.7 Photo Album APIs (`/api/albums`, `/api/order`, `/api/album-orders`, `/api/album-images`, `/api/album-json`)

#### Endpoint 23: Get All Albums
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/albums`
3. **Route File:** `backend/routes/album.routes.js`
4. **Controller & Action:** `album.controller.getAlbums`
5. **Middleware Chain:** None (Public)
6. **Response Structure:** Array of client album objects formatted by `toClientAlbum`
7. **Database Models:** `backend/models/Album.js` (falls back to `defaultAlbumConfigs` if empty)
8. **Frontend Consumer:** **NOT CONSUMED**. `AlbumCreation.jsx` uses hardcoded `STATIC_ALBUMS` array.
9. **Implementation Status:** Functional on backend, but neglected by frontend.

#### Endpoint 24: Calculate Album Price
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/albums/calculate`
3. **Route File:** `backend/routes/album.routes.js`
4. **Controller & Action:** `album.controller.calculatePrice`
5. **Request Body:** `{"albumId": "string", "totalImages": "number"}`
6. **Response Structure:** `{"albumName": "string", "sheets": 10, "pricePerSheet": 100, "totalPrice": 1000}`
7. **Frontend Consumer:** None (frontend does math locally).

#### Endpoint 25–28: Album Admin CRUD
- `POST /api/albums` (Create Album, admin)
- `GET /api/albums/:id` (Get Album By ID, public)
- `PUT /api/albums/:id` (Update Album, admin)
- `DELETE /api/albums/:id` (Delete Album, admin)
- *Frontend Consumer:* None (No admin album management UI exists).

#### Endpoint 29: Album Checkout Calculation (Rogue Endpoint)
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/order` (Mount point: `server.js` line 30)
3. **Route File:** `backend/routes/albumCheckout.routes.js`
4. **Controller & Action:** `albumCheckout.controller.createAlbumOrderCalculation`
5. **Request Body:** `{"albumType": "string", "totalImages": "number"}`
6. **Response Structure:** Calculation object (sheets, pricePerSheet, totalPrice)
7. **Frontend Consumer:** `frontend/src/pages/studio/Photo and Album Service/AlbumCreation.jsx` (line 318)
8. **Implementation Status:** **Defective Integration**. Frontend calls this believing it is placing an order; backend only returns a calculation and creates NO database records.

#### Endpoint 30: Create Album Order
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/album-orders`
3. **Route File:** `backend/routes/albumOrder.routes.js`
4. **Controller & Action:** `albumOrder.controller.createAlbumOrder`
5. **Middleware Chain:** `protect`
6. **Request Body:** `{"albumId": "ObjectId", "images": ["url1", "url2"]}`
7. **Response Structure:** Populated `AlbumOrder` document
8. **Database Models:** `backend/models/AlbumOrder.js`
9. **Frontend Consumer:** **NEVER CALLED BY FRONTEND**.
10. **Implementation Status:** Broken backend logic: does NOT save `userId` onto `AlbumOrder`.

#### Endpoint 31–35: Album Order Management
- `GET /api/album-orders` (Get user's album orders - returns empty array because `userId` is missing from schema)
- `GET /api/album-orders/:id` (Get single album order - missing ownership check)
- `PUT /api/album-orders/:id` (Update album order - missing ownership check)
- `DELETE /api/album-orders/:id` (Delete album order - missing ownership check)
- `GET /api/album-orders/admin/all` (Get all album orders - never consumed by frontend admin)

#### Endpoint 36: Upload Album Images
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/album-images/upload`
3. **Route File:** `backend/routes/albumImageUpload.routes.js`
4. **Controller & Action:** `albumImageUpload.controller.uploadAlbumImages`
5. **Middleware Chain:** `protect`, `uploadAlbumImagesMiddleware.array('images', 1000)`
6. **Request Body:** `multipart/form-data` with field `'images'` (up to 1,000 files)
7. **Response Structure:** List of uploaded filenames and URLs (`/uploads/album-images/:filename`)
8. **Frontend Consumer:** **NEVER CALLED BY FRONTEND**.
9. **Implementation Status:** Inactive in UI; severe DoS risk (accepts up to 1,000 files per call).

#### Endpoint 37: Get Album Images (FATAL PRIVACY LEAK)
1. **HTTP Method:** `GET`
2. **Complete URL:** `/api/album-images`
3. **Route File:** `backend/routes/albumImageUpload.routes.js`
4. **Controller & Action:** `albumImageUpload.controller.getAlbumImages`
5. **Implementation Status:** DANGEROUS. Reads raw filesystem folder and lists every image from every user without authentication checks or tenant scoping.

#### Endpoint 38: Delete Album Image (FATAL PATH TRAVERSAL)
1. **HTTP Method:** `DELETE`
2. **Complete URL:** `/api/album-images/:filename`
3. **Route File:** `backend/routes/albumImageUpload.routes.js`
4. **Controller & Action:** `albumImageUpload.controller.deleteAlbumImage`
5. **Implementation Status:** DANGEROUS. Executes `fs.unlinkSync` on user-supplied path with zero sanitization.

#### Endpoint 39–40: JSON Album Orders
- `POST /api/album-json/calculate-json`
- `POST /api/album-json/create-json`
- *Status:* Duplicate functionality, never called by frontend.

---

### 2.8 AI Assistant API (`/api/chat`)
*Mount Point:* `backend/server.js` line 37 -> `backend/routes/chatRoutes.js`

#### Endpoint 41: Chat With AI
1. **HTTP Method:** `POST`
2. **Complete URL:** `/api/chat/chat`
3. **Route File:** `backend/routes/chatRoutes.js`
4. **Controller & Action:** `chatController.chatWithAI`
5. **Middleware Chain:** None (Public)
6. **Authentication Requirement:** Public
7. **Authorization Requirement:** None
8. **Request Body:** `{"message": "string (required)"}`
9. **Response Structure:**
   - *Success (200 OK):* `{"reply": "string generated by Gemini 1.5 Flash"}`
   - *Error (400 Bad Request):* `{"error": "Message is required"}`
   - *Error (500 Server Error):* `{"error": "Something went wrong"}`
10. **Database Models:** None
11. **Frontend Consumer:** `frontend/src/components/Chatbot.jsx` (line 38: `fetch('http://localhost:5000/api/chat/chat')`)
12. **Implementation Status:** Functional.
13. **Risks & Migration Notes:** Hardcoded `http://localhost:5000/` in frontend component. No rate limiting on backend.

---

## 3. Route Files Never Registered in Server

The following route files exist physically in `backend/routes/` but are **never imported or registered** in `backend/server.js`:

1. **`backend/routes/calculateRoutes.js`**:
   - Contains route `POST /calculate`.
   - Uses ES Module syntax (`import`/`export default`).
   - Calls `calculateAlbum` which does not match the actual export `calculateSheetsAndPrice`.
2. **`backend/routes/order.routes.js`**:
   - Contains route `POST /`.
   - Uses ES Module syntax (`import express from "express"`, `export default router`).
   - Delegates to broken `controllers/order.controller.js`.
3. **`backend/routes/upload.routes.js`**:
   - Contains route `POST /`.
   - Uses ES Module syntax.
   - References an undefined identifier `upload`.

---

## 4. Complete End-to-End Integration Trace

```
+-------------------+----------------------------+-----------------------+-----------------------------+-------------------+
| FRONTEND COMPONENT| API CALL                   | ROUTE & CONTROLLER    | SERVICE & PERSISTENCE       | MONGO COLLECTION  |
+-------------------+----------------------------+-----------------------+-----------------------------+-------------------+
| Register.jsx      | POST /api/auth/register    | authController.reg    | sendEmail -> User.create    | users             |
| Login.jsx         | POST /api/auth/login       | authController.login  | bcrypt.compare -> JWT sign  | users             |
| AdminUsers.jsx    | GET /api/auth/users        | authController.get    | User.find({}).select(...)   | users             |
| Shop.jsx / Home   | GET /api/products          | productCtrl.getProds  | Product.find({})            | products          |
| ProductDetail.jsx | GET /api/products/:id      | productCtrl.getById   | Product.findById(id)        | products          |
| AddProduct.jsx    | POST /api/products         | productCtrl.create    | Cloudinary -> Product.save  | products          |
| EditProduct.jsx   | PUT /api/products/:id      | productCtrl.update    | Cloudinary -> Product.save  | products          |
| AdminProducts.jsx | DELETE /api/products/:id   | productCtrl.delete    | Product.findByIdAndDelete   | products          |
| Checkout.jsx      | POST /api/payment/order    | paymentCtrl.create    | Mock UPI QR Generator       | (In-memory)       |
| Checkout.jsx      | POST /api/payment/complete | paymentCtrl.complete  | Mock Payment ID Return      | (In-memory)       |
| Checkout.jsx      | POST /api/orders           | orderCtrl.addOrder    | sendEmail -> Order.save     | orders            |
| Profile.jsx       | GET /api/orders/myorders   | orderCtrl.getMyOrders | Order.find({ userId })      | orders            |
| AdminOrders.jsx   | GET /api/orders            | orderCtrl.getOrders   | Order.find({}).populate     | orders            |
| AdminOrders.jsx   | PUT /api/orders/:id/status | orderCtrl.updateStatus| Order.findByIdAndUpdate     | orders            |
| NotesPrinting.jsx | POST .../calculate-pages   | uploadCtrl.calcPages  | uploadService (pdf-parse)   | (In-memory)       |
| NotesPrinting.jsx | POST /api/orders/document  | docOrderCtrl.create   | studioOrderService -> Studio| studios           |
| Photocopy.jsx     | POST /api/orders/document  | docOrderCtrl.create   | studioOrderService -> Studio| studios           |
| PhotoPrinting.jsx | POST /api/orders/document  | docOrderCtrl.create   | studioOrderService -> Studio| studios           |
| Profile.jsx       | GET /api/orders/document   | docOrderCtrl.getUser  | Studio.find({ userId })     | studios           |
| AdminOrders.jsx   | GET .../document/admin     | docOrderCtrl.getAll   | Studio.find({}).populate    | studios           |
| AdminOrders.jsx   | PUT .../:id/status         | docOrderCtrl.update   | Studio.findByIdAndUpdate    | studios           |
| AdminDashboard.jsx| GET /api/analytics         | analyticsCtrl.getStats| In-memory reduce of Orders  | orders, users     |
| Chatbot.jsx       | POST /api/chat/chat        | chatCtrl.chatWithAI   | geminiService (Gemini 1.5)  | (External API)    |
| AlbumCreation.jsx | POST /api/order            | albumCheckoutCtrl     | Price Calculation ONLY      | NONE (NO SAVE!)   |
+-------------------+----------------------------+-----------------------+-----------------------------+-------------------+
```

---

## 5. Integration Discrepancies Register

| Discrepancy Type | Endpoint / Component | Detail of Flaw | Resolution Required |
|---|---|---|---|
| **Phantom API** | `GET /api/categories` | Called by `categoryService.js`. Never exists in backend. | Remove `categoryService.js`; categories are string enums. |
| **Dead Endpoint** | `POST /api/album-orders` | Backend endpoint exists to create album orders, but frontend never calls it. | Hook `AlbumCreation.jsx` to call `POST /api/album-orders`. |
| **Dead Endpoint** | `GET /api/album-orders/admin/all` | Backend exists for admin album order review, but frontend admin has no UI for it. | Add album order table tab in `AdminOrders.tsx`. |
| **URL Prefix Mismatch** | `/api/chat/chat` | Router mounted at `/api/chat` with subroute `/chat`, resulting in double naming. | Refactor route to `POST /api/chat`. |
| **Origin Hardcoding** | Notes, Photocopy, PhotoPrinting, Chatbot | Hardcodes `http://localhost:5000/`. Breaks in production. | Convert to relative `/api/...` paths via central API client. |
| **Missing Schema Field** | `POST /api/album-orders` | Controller attempts to query `userId`, but schema has no `userId`. | Add `userId: { type: ObjectId, ref: 'User', required: true }` to `AlbumOrder`. |
