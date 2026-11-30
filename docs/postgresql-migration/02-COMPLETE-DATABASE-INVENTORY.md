# 02 - COMPLETE DATABASE INVENTORY & SCHEMA SPECIFICATION

**Document ID:** SN-PG-02  
**Project:** StudioNest  
**Source Platform:** MongoDB 6.x / 7.x  
**ORM:** Mongoose 9.4.1  

---

## 1. Complete Collection & Document Inventory

The StudioNest application data universe consists of 7 active primary collections, plus 4 distinct embedded sub-document schemas:

```
Collections:
├── users
├── products
├── orders
│   ├── [embedded] items (orderItemSchema)
│   └── [embedded] address (shippingAddressSchema)
├── studioorders
│   ├── [embedded] files (studioFileSchema)
│   └── [embedded] photos (photoPrintItemSchema)
├── albums
├── albumorders
└── reviews
```

---

## 2. Field-by-Field Collection Specifications

### 2.1 Collection: `users`
- **Mongoose Model:** `User`
- **Primary Use:** Authentication, session validation, customer identity, admin privileges.
- **Estimated Document Size:** ~250 bytes.

| Field Name | Mongoose Type | Required | Unique | Default Value | Enums / Constraints |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | Yes (PK) | Auto-generated | 24-character hexadecimal |
| `name` | `String` | Yes | No | None | Trimmed |
| `email` | `String` | Yes | Yes | None | Lowercase, trimmed, unique index |
| `password` | `String` | Yes | No | None | Bcrypt hashed string |
| `role` | `String` | Yes | No | `'customer'` | Enum: `['customer', 'admin']` |
| `createdAt` | `Date` | Yes | No | `Date.now` | ISO 8601 Timestamp |
| `updatedAt` | `Date` | Yes | No | `Date.now` | ISO 8601 Timestamp |

---

### 2.2 Collection: `products`
- **Mongoose Model:** `Product`
- **Primary Use:** Store catalog, inventory tracking, storefront display.
- **Estimated Document Size:** ~600 bytes.

| Field Name | Mongoose Type | Required | Unique | Default Value | Enums / Constraints |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | Yes (PK) | Auto-generated | 24-character hexadecimal |
| `name` | `String` | Yes | No | None | Trimmed |
| `description`| `String` | Yes | No | None | Text |
| `price` | `Number` | Yes | No | None | Float, Min: 0 |
| `category` | `String` | Yes | No | None | Trimmed (e.g. 'Photo Frames') |
| `stock` | `Number` | Yes | No | `0` | Integer, Min: 0 |
| `imageUrl` | `String` | Yes | No | None | Cloudinary HTTPS URL or relative |
| `ratings` | `Number` | No | No | `0` | Float, Min: 0, Max: 5 |
| `numReviews`| `Number` | No | No | `0` | Integer, Min: 0 |
| `createdAt` | `Date` | Yes | No | `Date.now` | Timestamp |
| `updatedAt` | `Date` | Yes | No | `Date.now` | Timestamp |

---

### 2.3 Collection: `orders`
- **Mongoose Model:** `Order`
- **Primary Use:** Retail cart checkout, order fulfillment, shipping details, payment reference.
- **Estimated Document Size:** ~1.5 KB (depending on items count).

| Field Name | Mongoose Type | Required | Unique | Default Value | Enums / Constraints |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | Yes (PK) | Auto-generated | 24-character hexadecimal |
| `userId` | `ObjectId` | Yes | No | None | Refers to `users._id`, Indexed |
| `items` | `[orderItemSchema]`| Yes | No | None | Array of embedded items |
| `items.productId` | `ObjectId` | Yes | No | None | Refers to `products._id` |
| `items.qty` | `Number` | Yes | No | None | Integer, Min: 1 |
| `items.price`| `Number` | Yes | No | None | Float, Min: 0 |
| `totalAmount`| `Number` | Yes | No | None | Float, Min: 0 |
| `address` | `shippingAddressSchema` | Yes | No | None | Embedded shipping address |
| `address.fullName` | `String` | Yes | No | None | Recipient full name |
| `address.street` | `String` | Yes | No | None | Delivery street address |
| `address.city` | `String` | Yes | No | None | City name |
| `address.postalCode`| `String` | Yes | No | None | Postal / PIN code |
| `address.country` | `String` | Yes | No | None | Country name |
| `paymentId` | `String` | No | No | None | Gateway transaction ID |
| `status` | `String` | Yes | No | `'pending'` | Enum: `['pending', 'shipped', 'delivered']` |
| `createdAt` | `Date` | Yes | No | `Date.now` | Timestamp |
| `updatedAt` | `Date` | Yes | No | `Date.now` | Timestamp |

---

### 2.4 Collection: `studioorders`
- **Mongoose Model:** `Studio` / `StudioOrder`
- **Primary Use:** Notes printing, photocopy, lamination, and photo print orders.
- **Estimated Document Size:** ~2 KB to 25 KB (depending on file uploads count).

| Field Name | Mongoose Type | Required | Unique | Default Value | Enums / Constraints |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | Yes (PK) | Auto-generated | 24-character hexadecimal |
| `userId` | `ObjectId` | Yes | No | None | Refers to `users._id`, Indexed |
| `serviceType`| `String` | Yes | No | None | Enum: `['notes-printing', 'photocopy', 'lamination', 'photo-printing']` |
| `printType` | `String` | No | No | None | Enum: `['bw', 'color']` |
| `totalPages`| `Number` | No | No | `0` | Integer, Min: 0 |
| `quantity` | `Number` | No | No | `0` | Integer, Min: 0 |
| `laminationType`| `String` | No | No | None | Enum: `['glossy', 'matte']` |
| `totalPrice`| `Number` | Yes | No | None | Float, Min: 0 |
| `files` | `[studioFileSchema]`| No | No | `[]` | Embedded files list |
| `files.originalName` | `String` | No | No | `''` | Original client filename |
| `files.filename` | `String` | No | No | `''` | Server disk filename |
| `files.path` | `String` | No | No | `''` | Relative uploads disk path |
| `files.size` | `Number` | No | No | `0` | File size in bytes |
| `files.mimetype` | `String` | No | No | `''` | MIME type (e.g. `application/pdf`) |
| `files.pages`| `Number` | No | No | `0` | Extracted page count |
| `files.pdfUrl`| `String` | No | No | `''` | Downloadable URL |
| `files.imageUrl` | `String` | No | No | `''` | Cloudinary preview URL |
| `files.publicId` | `String` | No | No | `''` | Cloudinary public identifier |
| `photos` | `[photoPrintItemSchema]`| No | No | `[]` | Embedded photo print specs |
| `photos.size`| `String` | No | No | `''` | Print dimensions (e.g. '4x6') |
| `photos.combo`| `String` | No | No | `''` | Combo package title |
| `photos.quantity`| `Number` | No | No | `0` | Copies requested |
| `photos.price`| `Number` | No | No | `0` | Unit/subtotal price |
| `photos.fileName`| `String` | No | No | `''` | Associated photo filename |
| `status` | `String` | Yes | No | `'pending'` | Enum: `['pending', 'processing', 'completed', 'cancelled']` |
| `orderDateTime` | `Date` | Yes | No | `Date.now` | Order placement timestamp |
| `createdAt` | `Date` | Yes | No | `Date.now` | Timestamp |
| `updatedAt` | `Date` | Yes | No | `Date.now` | Timestamp |

---

### 2.5 Collection: `albums`
- **Mongoose Model:** `Album`
- **Primary Use:** Master catalog of customizable photo album types.

| Field Name | Mongoose Type | Required | Unique | Default Value | Enums / Constraints |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | Yes (PK) | Auto-generated | 24-character hexadecimal |
| `name` | `String` | Yes | No | None | Trimmed album name |
| `type`, `albumType`| `String` | No | No | None | Category type |
| `description`| `String` | No | No | `''` | Album description |
| `imagesPerSheet`| `Number` | Yes | No | None | Integer, Min: 1 |
| `pricePerSheet`| `Number` | Yes | No | None | Float, Min: 0 |
| `isRecommended`| `Boolean` | No | No | `false` | Featured badge |
| `folderId` | `Number` | No | No | None | Numeric folder identifier |
| `previewImages`| `[String]` | No | No | `[]` | Array of image URLs |
| `sampleImages` | `[String]` | No | No | `[]` | Array of sample preview URLs |
| `images` | `[String]` | No | No | `[]` | Array of showcase images |
| `createdAt`, `updatedAt`| `Date`| Yes | No | `Date.now` | Timestamps |

---

### 2.6 Collection: `albumorders`
- **Mongoose Model:** `AlbumOrder`
- **Primary Use:** Customer-created photo albums, uploaded sheets, and total prices.

| Field Name | Mongoose Type | Required | Unique | Default Value | Enums / Constraints |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | Yes (PK) | Auto-generated | 24-character hexadecimal |
| `userId` | `ObjectId` | No | No | None | Refers to `users._id`, Indexed |
| `albumId` | `ObjectId` | Yes | No | None | Refers to `albums._id` |
| `images` | `[String]` | No | No | `[]` | List of uploaded image paths |
| `totalImages`| `Number` | Yes | No | None | Integer, Min: 0 |
| `sheets` | `Number` | Yes | No | None | Calculated sheets, Min: 0 |
| `pricePerSheet`| `Number` | Yes | No | None | Snapshot sheet rate |
| `totalPrice`| `Number` | Yes | No | None | Float, Min: 0 |
| `createdAt`, `updatedAt`| `Date`| Yes | No | `Date.now` | Timestamps |

---

### 2.7 Collection: `reviews`
- **Mongoose Model:** `Review`
- **Primary Use:** Customer reviews and ratings for products.

| Field Name | Mongoose Type | Required | Unique | Default Value | Enums / Constraints |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | Yes (PK) | Auto-generated | 24-character hexadecimal |
| `productId` | `ObjectId` | Yes | No | None | Refers to `products._id`, Indexed |
| `userId` | `ObjectId` | Yes | No | None | Refers to `users._id`, Indexed |
| `name` | `String` | Yes | No | None | Reviewer display name |
| `rating` | `Number` | Yes | No | None | Integer, Min: 1, Max: 5 |
| `comment` | `String` | Yes | No | None | Review body text |
| `createdAt`, `updatedAt`| `Date`| Yes | No | `Date.now` | Timestamps |
