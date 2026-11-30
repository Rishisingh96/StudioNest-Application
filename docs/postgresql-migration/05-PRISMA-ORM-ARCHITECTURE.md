# 05 - PRISMA ORM ARCHITECTURE & SCHEMA SPECIFICATION

**Document ID:** SN-PG-05  
**Project:** StudioNest  
**ORM:** Prisma 5.x / 6.x  
**Datasource:** PostgreSQL  

---

## 1. Complete `schema.prisma` Specification

The target `schema.prisma` file will reside in `backend/prisma/schema.prisma`:

```prisma
// =============================================================================
// STUDIONEST PRISMA ORM CONFIGURATION & SCHEMA DEFINITION
// =============================================================================

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["fullTextSearchPostgres"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// =============================================================================
// ENUMS
// =============================================================================

enum Role {
  CUSTOMER
  ADMIN
}

enum OrderStatus {
  PENDING
  SHIPPED
  DELIVERED
  CANCELLED
}

enum StudioOrderStatus {
  PENDING
  PROCESSING
  COMPLETED
  CANCELLED
}

enum StudioServiceType {
  NOTES_PRINTING
  PHOTOCOPY
  LAMINATION
  PHOTO_PRINTING
}

enum PrintType {
  BW
  COLOR
}

enum LaminationType {
  GLOSSY
  MATTE
}

// =============================================================================
// MODELS
// =============================================================================

model User {
  id           String        @id @default(uuid())
  name         String
  email        String        @unique
  password     String
  role         Role          @default(CUSTOMER)
  createdAt    DateTime      @default(now()) @map("created_at")
  updatedAt    DateTime      @updatedAt @map("updated_at")

  // Relations
  orders       Order[]
  studioOrders StudioOrder[]
  albumOrders  AlbumOrder[]
  reviews      Review[]

  @@index([email])
  @@index([role])
  @@map("users")
}

model Category {
  id          String    @id @default(uuid())
  name        String    @unique
  slug        String    @unique
  description String?   @db.Text
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")

  // Relations
  products    Product[]

  @@index([slug])
  @@map("categories")
}

model Product {
  id          String      @id @default(uuid())
  name        String
  description String      @db.Text
  price       Decimal     @db.Decimal(10, 2)
  category    String      // Preserves legacy category string for backward compatibility
  categoryId  String?     @map("category_id")
  categoryRel Category?   @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  stock       Int         @default(0)
  imageUrl    String      @map("image_url")
  ratings     Decimal     @default(0.00) @db.Decimal(3, 2)
  numReviews  Int         @default(0) @map("num_reviews")
  createdAt   DateTime    @default(now()) @map("created_at")
  updatedAt   DateTime    @updatedAt @map("updated_at")

  // Relations
  orderItems  OrderItem[]
  reviews     Review[]

  @@index([category])
  @@index([createdAt(sort: Desc)])
  @@index([categoryId])
  @@map("products")
}

model Order {
  id                 String      @id @default(uuid())
  userId             String      @map("user_id")
  user               User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  totalAmount        Decimal     @map("total_amount") @db.Decimal(10, 2)
  status             OrderStatus @default(PENDING)
  paymentId          String?     @map("payment_id")

  // Flattened shipping address snapshot
  shippingFullName   String      @map("shipping_full_name")
  shippingStreet     String      @map("shipping_street")
  shippingCity       String      @map("shipping_city")
  shippingPostalCode String      @map("shipping_postal_code")
  shippingCountry    String      @map("shipping_country")

  createdAt          DateTime    @default(now()) @map("created_at")
  updatedAt          DateTime    @updatedAt @map("updated_at")

  // Relations
  items              OrderItem[]

  @@index([userId, createdAt(sort: Desc)])
  @@index([status])
  @@index([paymentId])
  @@map("orders")
}

model OrderItem {
  id        String   @id @default(uuid())
  orderId   String   @map("order_id")
  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId String   @map("product_id")
  product   Product  @relation(fields: [productId], references: [id], onDelete: Restrict)
  qty       Int
  price     Decimal  @db.Decimal(10, 2) // Historical snapshot price at checkout
  createdAt DateTime @default(now()) @map("created_at")

  @@index([orderId])
  @@index([productId])
  @@map("order_items")
}

model StudioOrder {
  id             String            @id @default(uuid())
  userId         String            @map("user_id")
  user           User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  serviceType    StudioServiceType @map("service_type")
  printType      PrintType?        @map("print_type")
  totalPages     Int               @default(0) @map("total_pages")
  quantity       Int               @default(0)
  laminationType LaminationType?   @map("lamination_type")
  totalPrice     Decimal           @map("total_price") @db.Decimal(10, 2)
  status         StudioOrderStatus @default(PENDING)
  orderDateTime  DateTime          @default(now()) @map("order_date_time")
  createdAt      DateTime          @default(now()) @map("created_at")
  updatedAt      DateTime          @updatedAt @map("updated_at")

  // Relations
  files          StudioOrderFile[]
  photos         StudioOrderPhoto[]

  @@index([userId, createdAt(sort: Desc)])
  @@index([status])
  @@index([serviceType])
  @@map("studio_orders")
}

model StudioOrderFile {
  id            String      @id @default(uuid())
  studioOrderId String      @map("studio_order_id")
  studioOrder   StudioOrder @relation(fields: [studioOrderId], references: [id], onDelete: Cascade)
  originalName  String      @default("") @map("original_name")
  filename      String      @default("")
  path          String      @default("")
  size          BigInt      @default(0)
  mimetype      String      @default("")
  pages         Int         @default(0)
  pdfUrl        String?     @default("") @map("pdf_url")
  imageUrl      String?     @default("") @map("image_url")
  publicId      String?     @default("") @map("public_id")
  createdAt     DateTime    @default(now()) @map("created_at")

  @@index([studioOrderId])
  @@map("studio_order_files")
}

model StudioOrderPhoto {
  id            String      @id @default(uuid())
  studioOrderId String      @map("studio_order_id")
  studioOrder   StudioOrder @relation(fields: [studioOrderId], references: [id], onDelete: Cascade)
  size          String      @default("")
  combo         String?     @default("")
  quantity      Int         @default(0)
  price         Decimal     @default(0.00) @db.Decimal(10, 2)
  fileName      String?     @default("") @map("file_name")
  createdAt     DateTime    @default(now()) @map("created_at")

  @@index([studioOrderId])
  @@map("studio_order_photos")
}

model Album {
  id             String       @id @default(uuid())
  name           String
  type           String?
  albumType      String?      @map("album_type")
  description    String?      @default("") @db.Text
  imagesPerSheet Int          @map("images_per_sheet")
  pricePerSheet  Decimal      @map("price_per_sheet") @db.Decimal(10, 2)
  isRecommended  Boolean      @default(false) @map("is_recommended")
  folderId       Int?         @map("folder_id")
  previewImages  String[]     @default([]) @map("preview_images")
  sampleImages   String[]     @default([]) @map("sample_images")
  images         String[]     @default([])
  createdAt      DateTime     @default(now()) @map("created_at")
  updatedAt      DateTime     @updatedAt @map("updated_at")

  // Relations
  albumOrders    AlbumOrder[]

  @@index([isRecommended])
  @@map("albums")
}

model AlbumOrder {
  id            String            @id @default(uuid())
  userId        String?           @map("user_id")
  user          User?             @relation(fields: [userId], references: [id], onDelete: SetNull)
  albumId       String            @map("album_id")
  album         Album             @relation(fields: [albumId], references: [id], onDelete: Restrict)
  images        String[]          @default([])
  totalImages   Int               @map("total_images")
  sheets        Int
  pricePerSheet Decimal           @map("price_per_sheet") @db.Decimal(10, 2)
  totalPrice    Decimal           @map("total_price") @db.Decimal(10, 2)
  status        StudioOrderStatus @default(PENDING)
  createdAt     DateTime          @default(now()) @map("created_at")
  updatedAt     DateTime          @updatedAt @map("updated_at")

  @@index([userId, createdAt(sort: Desc)])
  @@index([albumId])
  @@index([status])
  @@map("album_orders")
}

model Review {
  id        String   @id @default(uuid())
  productId String   @map("product_id")
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  userId    String   @map("user_id")
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  name      String
  rating    Int
  comment   String   @db.Text
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@unique([productId, userId], name: "uq_product_user_review")
  @@index([productId])
  @@index([userId])
  @@map("reviews")
}
```

---

## 2. Centralized Prisma Client Singleton Pattern

To prevent connection exhaustion caused by creating multiple `PrismaClient` instances during hot reload or module re-evaluations, StudioNest will use a production-grade singleton client at `backend/src/database/prisma.ts`:

```typescript
import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma =
  global.__prisma ||
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}

export default prisma;
```

---

## 3. Environment Configuration & Connection Management

- **Environment Key:** `DATABASE_URL`
- **Format:** `postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public&sslmode=prefer`
- **Connection Pooling:**
  Prisma manages an internal connection pool. In production containerized environments, the pool size can be tuned via connection string parameters:
  `postgresql://user:pass@host:5432/studionest?connection_limit=20&pool_timeout=10`

---

## 4. Migration Strategy: Development vs Production

1. **Development Environments:**
   ```bash
   npx prisma migrate dev --name init_studionest_postgres
   ```
   Generates timestamped SQL migration files under `backend/prisma/migrations/` and updates local database state and Prisma Client types.
2. **Production Deployment CI/CD:**
   ```bash
   npx prisma migrate deploy
   ```
   Executes pending migration scripts in strict transactional sequence without dropping data or requiring developer prompts.
