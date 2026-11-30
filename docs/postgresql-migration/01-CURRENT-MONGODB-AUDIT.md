# 01 - CURRENT MONGODB & MONGOOSE DATA ARCHITECTURE AUDIT

**Document ID:** SN-PG-01  
**Project:** StudioNest  
**Source Stack:** Node.js, Express 5, MongoDB, Mongoose 9.4.1  
**Target Stack:** Node.js, Express 5, PostgreSQL 15+, Prisma ORM 5.x / 6.x  
**Author:** Principal Database Architect & Senior PostgreSQL Engineer  

---

## 1. Executive Summary

This document provides a comprehensive audit of the existing MongoDB and Mongoose database architecture powering the StudioNest application. StudioNest is a hybrid e-commerce and custom digital print studio application handling retail physical products, photo print jobs, document reproduction, photo album manufacturing, and AI customer support.

Currently, the application relies on Mongoose 9 schemas communicating with a MongoDB database (either local or MongoDB Atlas). While MongoDB offers schema flexibility, the business model of StudioNest is fundamentally relational:
- Orders strictly reference Users and Products.
- Album Orders strictly reference Users and Albums.
- Studio Orders contain multi-file and multi-photo specifications.
- Financial transactions require ACID compliance, foreign key referential integrity, and exact decimal arithmetic.

Migrating from MongoDB to PostgreSQL via Prisma ORM will eliminate document bloat, enforce referential integrity, prevent orphaned child records, and provide type-safe, compile-time query validation.

---

## 2. Inventory of Existing Mongoose Models

The active TypeScript backend (`backend/src/models/`) maintains seven core models:

```
backend/src/models/
├── user.model.ts          # Customer & Administrator Accounts
├── product.model.ts       # E-Commerce Catalog & Stock
├── order.model.ts         # Retail Product Orders & Embedded Address
├── studioOrder.model.ts   # Document, Photocopy, Lamination & Photo Orders
├── album.model.ts         # Photo Album Catalog & Pricing Specs
├── albumOrder.model.ts    # Custom Album Print Orders & Image Manifests
└── review.model.ts        # Product Reviews & Ratings
```

*(Note: Legacy unmounted files from the original repository—such as `models/categoryschema.js` and `models/DocumentOrder.js`—were audited during Prompt 1 and Prompt 2 and found to be either orphaned or superseded by `studioOrder.model.ts`).*

---

## 3. Detailed Model-by-Model Schema Audit

### 3.1 `User` (`user.model.ts`)
- **Collection Name:** `users`
- **Fields:**
  - `_id`: `Schema.Types.ObjectId` (Auto-generated 24-character hex string)
  - `name`: `String` (Required, trimmed)
  - `email`: `String` (Required, unique index, lowercase, trimmed)
  - `password`: `String` (Required, bcrypt hashed)
  - `role`: `String` (Enum: `'customer' | 'admin'`, Default: `'customer'`)
  - `createdAt`, `updatedAt`: `Date` (`timestamps: true`)
- **Indexes:** `{ email: 1 }` (Unique)
- **Relationships:**
  - One-to-Many with `orders.userId`
  - One-to-Many with `studioorders.userId`
  - One-to-Many with `albumorders.userId`
  - One-to-Many with `reviews.userId`

### 3.2 `Product` (`product.model.ts`)
- **Collection Name:** `products`
- **Fields:**
  - `_id`: `Schema.Types.ObjectId`
  - `name`: `String` (Required, trimmed)
  - `description`: `String` (Required)
  - `price`: `Number` (Required, min: 0) — *Floating point representation risk*
  - `category`: `String` (Required, trimmed) — *Free-text string rather than normalized relation*
  - `stock`: `Number` (Required, min: 0)
  - `imageUrl`: `String` (Required, Cloudinary or local URL)
  - `ratings`: `Number` (Default: 0, min: 0, max: 5)
  - `numReviews`: `Number` (Default: 0, min: 0)
  - `createdAt`, `updatedAt`: `Date` (`timestamps: true`)
- **Indexes:** Default `_id` index only. Missing category index.

### 3.3 `Order` (`order.model.ts`)
- **Collection Name:** `orders`
- **Fields:**
  - `_id`: `Schema.Types.ObjectId`
  - `userId`: `Schema.Types.ObjectId` (Ref: `'User'`, Required, Indexed)
  - `items`: Embedded Array of `orderItemSchema`:
    - `productId`: `Schema.Types.ObjectId` (Ref: `'Product'`, Required)
    - `qty`: `Number` (Required, min: 1)
    - `price`: `Number` (Required, min: 0)
  - `totalAmount`: `Number` (Required, min: 0) — *Financial float risk*
  - `address`: Embedded Object of `shippingAddressSchema`:
    - `fullName`: `String` (Required)
    - `street`: `String` (Required)
    - `city`: `String` (Required)
    - `postalCode`: `String` (Required)
    - `country`: `String` (Required)
  - `paymentId`: `String` (Optional, Razorpay transaction ID or simulation string)
  - `status`: `String` (Enum: `'pending' | 'shipped' | 'delivered'`, Default: `'pending'`)
  - `createdAt`, `updatedAt`: `Date` (`timestamps: true`)
- **Indexes:** Compound index `{ userId: 1, createdAt: -1 }`.

### 3.4 `StudioOrder` (`studioOrder.model.ts`)
- **Collection Name:** `studioorders`
- **Fields:**
  - `_id`: `Schema.Types.ObjectId`
  - `userId`: `Schema.Types.ObjectId` (Ref: `'User'`, Required, Indexed)
  - `serviceType`: `String` (Enum: `'notes-printing' | 'photocopy' | 'lamination' | 'photo-printing'`, Required)
  - `printType`: `String` (Enum: `'bw' | 'color'`, Optional)
  - `totalPages`: `Number` (Default: 0, min: 0)
  - `quantity`: `Number` (Default: 0, min: 0)
  - `laminationType`: `String` (Enum: `'glossy' | 'matte'`, Optional)
  - `totalPrice`: `Number` (Required, min: 0) — *Financial float risk*
  - `files`: Embedded Array of `studioFileSchema`:
    - `originalName`, `filename`, `path`, `size`, `mimetype`, `pages`, `pdfUrl`, `imageUrl`, `publicId`
  - `photos`: Embedded Array of `photoPrintItemSchema`:
    - `size`, `combo`, `quantity`, `price`, `fileName`
  - `status`: `String` (Enum: `'pending' | 'processing' | 'completed' | 'cancelled'`, Default: `'pending'`, Indexed)
  - `orderDateTime`: `Date` (Default: `Date.now`)
  - `createdAt`, `updatedAt`: `Date` (`timestamps: true`)
- **Indexes:** `{ userId: 1 }`, `{ status: 1 }`.

### 3.5 `Album` (`album.model.ts`)
- **Collection Name:** `albums`
- **Fields:**
  - `_id`: `Schema.Types.ObjectId`
  - `name`: `String` (Required, trimmed)
  - `type`, `albumType`: `String` (Trimmed, optional)
  - `description`: `String` (Default: `''`)
  - `imagesPerSheet`: `Number` (Required, min: 1)
  - `pricePerSheet`: `Number` (Required, min: 0) — *Financial float risk*
  - `isRecommended`: `Boolean` (Default: `false`)
  - `folderId`: `Number` (Optional)
  - `previewImages`: `[String]` (Default: `[]`)
  - `sampleImages`: `[String]` (Default: `[]`)
  - `images`: `[String]` (Default: `[]`)
  - `createdAt`, `updatedAt`: `Date` (`timestamps: true`)

### 3.6 `AlbumOrder` (`albumOrder.model.ts`)
- **Collection Name:** `albumorders`
- **Fields:**
  - `_id`: `Schema.Types.ObjectId`
  - `userId`: `Schema.Types.ObjectId` (Ref: `'User'`, Indexed, Optional for guest orders)
  - `albumId`: `Schema.Types.ObjectId` (Ref: `'Album'`, Required)
  - `images`: `[String]` (Default: `[]`, List of uploaded customer images)
  - `totalImages`: `Number` (Required, min: 0)
  - `sheets`: `Number` (Required, min: 0)
  - `pricePerSheet`: `Number` (Required, min: 0)
  - `totalPrice`: `Number` (Required, min: 0)
  - `createdAt`, `updatedAt`: `Date` (`timestamps: true`)
- **Indexes:** Compound index `{ userId: 1, createdAt: -1 }`.

### 3.7 `Review` (`review.model.ts`)
- **Collection Name:** `reviews`
- **Fields:**
  - `_id`: `Schema.Types.ObjectId`
  - `productId`: `Schema.Types.ObjectId` (Ref: `'Product'`, Required, Indexed)
  - `userId`: `Schema.Types.ObjectId` (Ref: `'User'`, Required, Indexed)
  - `name`: `String` (Required)
  - `rating`: `Number` (Required, min: 1, max: 5)
  - `comment`: `String` (Required)
  - `createdAt`, `updatedAt`: `Date` (`timestamps: true`)

---

## 4. Current Query & Data Access Patterns

An audit of all database calls in `backend/src/modules/` reveals:

1. **Simple CRUD Operations:**
   - `User.findOne({ email })`, `User.findById(id)`
   - `Product.find(filter).sort(...)`, `Product.findById(id)`, `Product.findByIdAndDelete(id)`
   - `Album.find({})`, `Album.findById(id)`
2. **Relational Population (`.populate()`):**
   - `Order.find({}).populate('userId', 'id name email')`
   - `AlbumOrder.find({ userId }).populate('albumId')`
   - `Studio.find({ userId })`
3. **Database Aggregation Pipelines:**
   - `Order.aggregate([{ $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } }])`
   - `Order.countDocuments({})`, `Product.countDocuments({})`, `User.countDocuments({})`
4. **Embedded Document Mutations:**
   - Adding and updating `items` array on `Order`.
   - Adding and reading `files` array on `StudioOrder`.

---

## 5. Architectural Deficiencies in Current MongoDB Setup

1. **No True Referential Integrity:**
   Deleting a `Product` leaves orphaned `productId` references in existing `Order.items` and `reviews`. Mongoose cannot enforce cascading rules or foreign key constraints at the database engine level.
2. **Floating-Point Financial Imprecision:**
   JavaScript `Number` is 64-bit IEEE 754 floating point. Calculations like `19.99 * 3` can produce precision loss (`59.970000000000006`). In PostgreSQL, `DECIMAL(10,2)` guarantees exact fixed-point math.
3. **Document Size Growth & Query Waste:**
   In `StudioOrder`, embedding 50 uploaded PDF files with extensive metadata inside a single document causes document bloat. Querying order status needlessly retrieves the entire binary/file metadata payload.
4. **Weak Concurrency & Locking:**
   Inventory decrements during simultaneous checkouts are vulnerable to race conditions without transactional row-level locks (`SELECT FOR UPDATE`).
