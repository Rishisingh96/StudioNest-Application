# 05 - DATABASE ARCHITECTURE & ENTITY RELATIONSHIPS

**Project:** StudioNest — Persistence Layer  
**Audit Author:** Principal Software Architect & Database Architect  
**Date:** November 2026  
**Status:** Complete Database Inspection & Schema Audit (Phase 1 Baseline)  

---

## 1. Executive Database Summary

StudioNest utilizes MongoDB as its primary persistence engine, interacted with through Mongoose ODM (version 9.4.1). 

There are **9 Mongoose schema definitions** currently present in the codebase. However, audit analysis reveals that **2 models are orphaned/unused**, **1 model is broken and unregistered**, and **1 model possesses a critical relational flaw (missing foreign key)**.

> [!IMPORTANT]
> In accordance with Phase 1 restrictions, **no database schemas are being altered during this audit**. The findings below establish the baseline reality and prepare the target TypeScript schema interfaces for Phase 2.

---

## 2. Comprehensive Model & Schema Specifications

### 2.1 `User` Model
- **File:** `backend/models/User.js`
- **Mongoose Model Name:** `User`
- **MongoDB Collection:** `users`
- **Timestamps:** Enabled (`{ timestamps: true }`)
- **Schema Fields:**

| Field | BSON / Mongoose Type | Required | Default | Enums / Constraints | References | Notes |
|---|---|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Auto | Primary Key | None | System generated |
| `name` | `String` | Yes | None | Trimmed string | None | User's full name |
| `email` | `String` | Yes | None | `unique: true` | None | Login identifier |
| `password` | `String` | Yes | None | Hashed string | None | Hashed with bcrypt (10 rounds) |
| `role` | `String` | No | `'user'` | `enum: ['user', 'admin']` | None | Role-based authorization |
| `createdAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Audit timestamp |
| `updatedAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Audit timestamp |

- **Indexes:** Automatic unique index on `{ email: 1 }`.
- **Instance / Static Methods:** None defined (password comparison handled in controller).
- **Population Usage:** Populated in `orderController.js` (`getOrders`) and `studioOrderService.js` (`getAllStudioOrders`).

---

### 2.2 `Product` Model
- **File:** `backend/models/Product.js`
- **Mongoose Model Name:** `Product`
- **MongoDB Collection:** `products`
- **Timestamps:** Enabled (`{ timestamps: true }`)
- **Schema Fields:**

| Field | BSON / Mongoose Type | Required | Default | Enums / Constraints | References | Notes |
|---|---|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Auto | Primary Key | None | System generated |
| `name` | `String` | Yes | None | String | None | Product title |
| `description` | `String` | Yes | None | String | None | Detailed description |
| `price` | `Number` | Yes | None | Numeric | None | Unit retail price in INR |
| `category` | `String` | Yes | None | Freeform string | None | Retail category (e.g. 'Electronics') |
| `stock` | `Number` | Yes | None | Numeric | None | Available inventory units |
| `imageUrl` | `String` | Yes | None | URL string | None | Cloudinary secure URL |
| `ratings` | `Number` | No | `0` | Numeric | None | Average rating (feature stub) |
| `numReviews` | `Number` | No | `0` | Numeric | None | Review count (feature stub) |
| `createdAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Audit timestamp |
| `updatedAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Audit timestamp |

- **Indexes:** Default `_id` index. Lacks text indexes for search.
- **Defects:** No min/max constraint on `price` (e.g., `min: 0`) or `stock` (can go negative).

---

### 2.3 `Order` Model (E-Commerce Retail Orders)
- **File:** `backend/models/Order.js`
- **Mongoose Model Name:** `Order`
- **MongoDB Collection:** `orders`
- **Timestamps:** Enabled (`{ timestamps: true }`)
- **Schema Fields:**

| Field | BSON / Mongoose Type | Required | Default | Enums / Constraints | References | Notes |
|---|---|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Auto | Primary Key | None | System generated |
| `userId` | `ObjectId` | Yes | None | Foreign Key | `User` | Customer placing the order |
| `items` | `Array of Subdocs` | Yes | None | Embedded array | None | Line items purchased |
| `items.productId`| `ObjectId` | Yes | None | Foreign Key | `Product` | Purchased product ref |
| `items.qty` | `Number` | Yes | None | Numeric | None | Quantity ordered |
| `items.price` | `Number` | Yes | None | Numeric | None | Snapshotted unit price |
| `totalAmount` | `Number` | Yes | None | Numeric | None | Grand total charged |
| `address.fullName` | `String` | Yes | None | String | None | Recipient name |
| `address.street` | `String` | Yes | None | String | None | Street address |
| `address.city` | `String` | Yes | None | String | None | City name |
| `address.postalCode`| `String` | Yes | None | String | None | Postal / ZIP code |
| `address.country` | `String` | Yes | None | String | None | Country name |
| `paymentId` | `String` | No | None | String | None | Gateway / mock transaction ID |
| `status` | `String` | No | `'Pending'` | `['Pending', 'Shipped', 'Delivered']` | None | Fulfillment state |
| `createdAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Order creation timestamp |
| `updatedAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Status modification timestamp |

- **Population Usage:** `.populate('userId', 'id name')` in admin order queries.
- **Defects:** Lacks compound index on `{ userId: 1, createdAt: -1 }` for customer order history lookup.

---

### 2.4 `Album` Model (Photo Album Catalog)
- **File:** `backend/models/Album.js`
- **Mongoose Model Name:** `Album`
- **MongoDB Collection:** `albums`
- **Timestamps:** Enabled (`{ timestamps: true }`)
- **Schema Fields:**

| Field | BSON / Mongoose Type | Required | Default | Enums / Constraints | References | Notes |
|---|---|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Auto | Primary Key | None | System generated |
| `name` | `String` | No | None | String | None | Album name (e.g. 'Karizma Album') |
| `type` | `String` | No | None | String | None | Type classification ('Premium') |
| `description` | `String` | No | None | String | None | Marketing copy |
| `imagesPerSheet` | `Number` | No | None | Numeric | None | Divisor in sheet calculation formula |
| `pricePerSheet` | `Number` | No | None | Numeric | None | Multiplier in pricing formula |
| `isRecommended` | `Boolean` | No | `false` | Boolean flag | None | Featured badge flag |
| `sampleImages` | `[String]` | No | `[]` | Array of URLs | None | Preview thumbnails |
| `createdAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Audit timestamp |
| `updatedAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Audit timestamp |

---

### 2.5 `AlbumOrder` Model (Customer Album Printing Orders)
- **File:** `backend/models/AlbumOrder.js`
- **Mongoose Model Name:** `AlbumOrder`
- **MongoDB Collection:** `albumorders`
- **Timestamps:** Enabled (`{ timestamps: true }`)
- **Schema Fields:**

| Field | BSON / Mongoose Type | Required | Default | Enums / Constraints | References | Notes |
|---|---|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Auto | Primary Key | None | System generated |
| `albumId` | `ObjectId` | No | None | Foreign Key | `Album` | Target album specification |
| `images` | `[String]` | No | `[]` | Array of URLs/paths | None | Uploaded photo assets |
| `totalImages` | `Number` | No | None | Numeric | None | Count of photos |
| `sheets` | `Number` | No | None | Numeric | None | $\lceil\text{totalImages} / \text{imagesPerSheet}\rceil$ |
| `pricePerSheet` | `Number` | No | None | Numeric | None | Rate locked at purchase |
| `totalPrice` | `Number` | No | None | Numeric | None | Final calculated order cost |
| `createdAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Audit timestamp |
| `updatedAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Audit timestamp |

- **CRITICAL ARCHITECTURAL FLAW:**
  `AlbumOrder` has **no `userId` field**. It is completely detached from the user entity. As a consequence, `albumOrder.controller.js` line 67 (`AlbumOrder.find({ userId: req.user._id })`) can never return any records for a user.

---

### 2.6 `Studio` Model (Active Document & Printing Orders)
- **File:** `backend/models/Studio.js`
- **Mongoose Model Name:** `Studio`
- **MongoDB Collection:** `studios`
- **Timestamps:** Enabled (`{ timestamps: true }`)
- **Schema Subdocuments:**
  1. `studioFileSchema` (`{ _id: false }`):
     - `originalName`: String
     - `filename`: String
     - `path`: String
     - `size`: Number
     - `mimetype`: String
     - `pages`: Number
     - `pdfUrl`: String
     - `imageUrl`: String
     - `publicId`: String
  2. `photoPrintItemSchema` (`{ _id: false }`):
     - `size`: String
     - `combo`: String
     - `quantity`: Number
     - `price`: Number
     - `fileName`: String
- **Schema Fields:**

| Field | BSON / Mongoose Type | Required | Default | Enums / Constraints | References | Notes |
|---|---|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Auto | Primary Key | None | System generated |
| `userId` | `ObjectId` | Yes | None | Foreign Key | `User` | Ordering customer |
| `serviceType` | `String` | Yes | None | `['notes-printing', 'photocopy', 'lamination', 'photo-printing']` | None | Target studio service |
| `printType` | `String` | No | None | `['bw', 'color']` | None | Notes/photocopy print mode |
| `totalPages` | `Number` | No | `0` | Numeric | None | Aggregate parsed pages |
| `quantity` | `Number` | No | `0` | Numeric | None | Copy multiplier |
| `laminationType` | `String` | No | None | `['glossy', 'matte']` | None | Lamination finish |
| `totalPrice` | `Number` | Yes | None | Numeric | None | Total service price |
| `files` | `[studioFileSchema]` | No | `[]` | Embedded subdocs | None | Uploaded PDF/doc assets |
| `photos` | `[photoPrintItemSchema]` | No | `[]` | Embedded subdocs | None | Photo print configurations |
| `status` | `String` | No | `'pending'` | `['pending', 'processing', 'completed', 'cancelled']` | None | Processing state |
| `orderDateTime` | `Date` | No | Date.now | Timestamp | None | Custom order date field |
| `createdAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Mongoose timestamp |
| `updatedAt` | `Date` | Auto | Date.now | Managed by Mongoose | None | Mongoose timestamp |

- **Indexes:**
  - Compound Index: `{ userId: 1, createdAt: -1 }` (optimized for user history queries).
  - Single Index: `{ status: 1 }` (optimized for admin state queries).

---

### 2.7 `DocumentOrder` Model (Redundant / Deprecated)
- **File:** `backend/models/DocumentOrder.js`
- **Mongoose Model Name:** `DocumentOrder`
- **MongoDB Collection:** `documentorders`
- **Status:** **REDUNDANT & UNUSED**.
- **Audit Finding:** Identical in purpose to `Studio.js` but lacks `photo-printing` enum, `photos` subdocument array, and detailed file attributes (`pdfUrl`, `imageUrl`, `publicId`). No active controller or service imports this model. It is pure legacy dead code.

---

### 2.8 `Review` Model (Orphaned Feature Stub)
- **File:** `backend/models/Review.js`
- **Mongoose Model Name:** `Review`
- **MongoDB Collection:** `reviews`
- **Status:** **ORPHANED / UNUSED**.
- **Schema Fields:** `productId` (`ref: 'Product'`), `userId` (`ref: 'User'`), `name` (`String`), `rating` (`Number, min: 1, max: 5`), `comment` (`String`), `{ timestamps: true }`.
- **Audit Finding:** Model is properly designed, but no API routes, controllers, or frontend UI components interact with it.

---

### 2.9 `Category` Model (Broken Code)
- **File:** `backend/models/categoryschema.js`
- **Status:** **BROKEN RUNTIME SYNTAX**.
- **Audit Finding:**
  Line 1 begins directly with `const categorySchema = new mongoose.Schema({` without `const mongoose = require('mongoose');`. If imported, it crashes with `ReferenceError: mongoose is not defined`. Unused across active codebase.

---

## 3. Database Entity-Relationship Diagram (Mermaid ER)

The diagram below reflects the **actual schema relationships** operating in the existing codebase:

```mermaid
erDiagram
    User ||--o{ Order : places
    User ||--o{ Studio : submits
    User ||..o{ Review : writes
    Product ||..o{ Review : receives
    Order ||--|{ OrderItem : contains
    Product ||--o{ OrderItem : referenced_in
    Album ||--o{ AlbumOrder : configures

    User {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role "user | admin"
        date createdAt
        date updatedAt
    }

    Product {
        ObjectId _id PK
        string name
        string description
        number price
        string category
        number stock
        string imageUrl
        number ratings
        number numReviews
        date createdAt
        date updatedAt
    }

    Order {
        ObjectId _id PK
        ObjectId userId FK
        number totalAmount
        string paymentId
        string status "Pending | Shipped | Delivered"
        date createdAt
        date updatedAt
    }

    OrderItem {
        ObjectId productId FK
        number qty
        number price
    }

    Studio {
        ObjectId _id PK
        ObjectId userId FK
        string serviceType "notes-printing | photocopy | lamination | photo-printing"
        string printType "bw | color"
        number totalPages
        number quantity
        string laminationType "glossy | matte"
        number totalPrice
        string status "pending | processing | completed | cancelled"
        date orderDateTime
        date createdAt
        date updatedAt
    }

    Album {
        ObjectId _id PK
        string name
        string type
        string description
        number imagesPerSheet
        number pricePerSheet
        boolean isRecommended
        string_array sampleImages
        date createdAt
        date updatedAt
    }

    AlbumOrder {
        ObjectId _id PK
        ObjectId albumId FK
        string_array images
        number totalImages
        number sheets
        number pricePerSheet
        number totalPrice
        date createdAt
        date updatedAt
    }

    Review {
        ObjectId _id PK
        ObjectId productId FK
        ObjectId userId FK
        string name
        number rating "1..5"
        string comment
        date createdAt
        date updatedAt
    }
```

> [!NOTE]
> Notice in the ER diagram that `AlbumOrder` is **isolated from User**. In the current database, there is no foreign key line connecting `User` to `AlbumOrder`. This diagram visually exposes the relational disconnection.

---

## 4. Database Schema Deficiencies & Anti-Patterns Identified

1. **Missing Foreign Key in `AlbumOrder`:**
   - As documented, `AlbumOrder` cannot be linked to any user. During Phase 2, `userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }` must be introduced.
2. **Duplicated Printing Order Models (`Studio` vs `DocumentOrder`):**
   - Having two separate schemas for document orders causes architectural drift. `DocumentOrder.js` should be removed, and `Studio.js` should be cleanly renamed to `StudioOrder.ts`.
3. **Missing Indexing Strategy:**
   - `Order.js` lacks an index on `{ userId: 1, createdAt: -1 }`. As order volume increases, `getMyOrders` will perform collection scans.
   - `Product.js` lacks text indexing for `{ name: 'text', description: 'text', category: 'text' }`.
4. **Weak Validation Constraints:**
   - Prices, quantities, and sheets are stored as bare `Number` fields without `min: 0` validators, allowing negative prices or inventory counts if malformed payloads pass controllers.
5. **Lack of Mongoose Discriminators:**
   - `Studio` uses conditional switches on `serviceType` to determine which fields are relevant (e.g. `photos` for `photo-printing`, `laminationType` for `lamination`). Using Mongoose discriminators or clean sub-schemas in TypeScript will establish type-safe polymorphism.
