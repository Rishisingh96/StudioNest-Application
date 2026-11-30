# StudioNest — Prisma Schema Reference

## 1. Overview

The complete Prisma Schema is maintained in [backend/prisma/schema.prisma](file:///f:/3_Web%20Devlopment%20Related/Bazzaro%20WebApplication/StudioNest%20Application/backend/prisma/schema.prisma).

- **Datasource:** PostgreSQL (`postgresql`)
- **Generator:** `prisma-client-js`
- **Tables:** 11 models mapped to snake_case PostgreSQL table names.
- **Enums:** 6 typed enums mapping domain statuses and service types.

---

## 2. Enums

### `Role`
```prisma
enum Role {
  CUSTOMER
  ADMIN
  STUDIO_OPERATOR

  @@map("user_roles")
}
```

### `OrderStatus`
```prisma
enum OrderStatus {
  PENDING
  PROCESSING
  SHIPPED
  DELIVERED
  CANCELLED

  @@map("order_statuses")
}
```

### `StudioOrderStatus`
```prisma
enum StudioOrderStatus {
  ORDER_PLACED
  IN_PROGRESS
  READY_FOR_PICKUP
  COMPLETED
  CANCELLED

  @@map("studio_order_statuses")
}
```

### `StudioServiceType`
```prisma
enum StudioServiceType {
  NOTES_PRINTING
  PHOTOCOPY
  LAMINATION
  PHOTO_PRINTING

  @@map("studio_service_types")
}
```

### `PrintType`
```prisma
enum PrintType {
  BW
  COLOR

  @@map("print_types")
}
```

### `LaminationType`
```prisma
enum LaminationType {
  GLOSSY
  MATTE

  @@map("lamination_types")
}
```

---

## 3. Models Reference

### 1. `User`
```prisma
model User {
  id           String        @id @default(uuid())
  name         String
  email        String        @unique
  password     String
  role         Role          @default(CUSTOMER)
  createdAt    DateTime      @default(now()) @map("created_at")
  updatedAt    DateTime      @updatedAt @map("updated_at")
  orders       Order[]
  studioOrders StudioOrder[]
  albumOrders  AlbumOrder[]
  reviews      Review[]

  @@index([email])
  @@index([role])
  @@map("users")
}
```

### 2. `Category`
```prisma
model Category {
  id          String    @id @default(uuid())
  name        String    @unique
  slug        String    @unique
  description String?
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")
  products    Product[]

  @@map("categories")
}
```

### 3. `Product`
```prisma
model Product {
  id          String      @id @default(uuid())
  name        String
  description String
  price       Decimal     @db.Decimal(10, 2)
  category    String
  categoryId  String?     @map("category_id")
  categoryRef Category?   @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  stock       Int         @default(0)
  imageUrl    String?     @map("image_url")
  ratings     Decimal     @default(0.0) @db.Decimal(3, 2)
  numReviews  Int         @default(0) @map("num_reviews")
  createdAt   DateTime    @default(now()) @map("created_at")
  updatedAt   DateTime    @updatedAt @map("updated_at")
  orderItems  OrderItem[]
  reviews     Review[]

  @@index([category])
  @@index([categoryId])
  @@map("products")
}
```

### 4. `Order`
```prisma
model Order {
  id                 String      @id @default(uuid())
  userId             String      @map("user_id")
  totalAmount        Decimal     @map("total_amount") @db.Decimal(10, 2)
  status             OrderStatus @default(PENDING)
  paymentId          String?     @map("payment_id")
  shippingFullName   String      @map("shipping_full_name")
  shippingStreet     String      @map("shipping_street")
  shippingCity       String      @map("shipping_city")
  shippingPostalCode String      @map("shipping_postal_code")
  shippingCountry    String      @map("shipping_country")
  createdAt          DateTime    @default(now()) @map("created_at")
  updatedAt          DateTime    @updatedAt @map("updated_at")
  user               User        @relation(fields: [userId], references: [id], onDelete: Restrict)
  items              OrderItem[]

  @@index([userId])
  @@index([status])
  @@index([createdAt])
  @@map("orders")
}
```

### 5. `OrderItem`
```prisma
model OrderItem {
  id        String   @id @default(uuid())
  orderId   String   @map("order_id")
  productId String   @map("product_id")
  qty       Int      @default(1)
  price     Decimal  @db.Decimal(10, 2)
  createdAt DateTime @default(now()) @map("created_at")
  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product   Product  @relation(fields: [productId], references: [id], onDelete: Restrict)

  @@index([orderId])
  @@index([productId])
  @@map("order_items")
}
```

### 6. `StudioOrder`
```prisma
model StudioOrder {
  id             String             @id @default(uuid())
  userId         String             @map("user_id")
  serviceType    StudioServiceType  @map("service_type")
  printType      PrintType?         @map("print_type")
  totalPages     Int                @default(0) @map("total_pages")
  quantity       Int                @default(1)
  laminationType LaminationType?    @map("lamination_type")
  totalPrice     Decimal            @map("total_price") @db.Decimal(10, 2)
  status         StudioOrderStatus  @default(ORDER_PLACED)
  orderDateTime  DateTime           @default(now()) @map("order_date_time")
  createdAt      DateTime           @default(now()) @map("created_at")
  updatedAt      DateTime           @updatedAt @map("updated_at")
  user           User               @relation(fields: [userId], references: [id], onDelete: Restrict)
  files          StudioOrderFile[]
  photos         StudioOrderPhoto[]

  @@index([userId])
  @@index([status])
  @@index([serviceType])
  @@map("studio_orders")
}
```

### 7. `StudioOrderFile`
```prisma
model StudioOrderFile {
  id            String      @id @default(uuid())
  studioOrderId String      @map("studio_order_id")
  originalName  String      @map("original_name")
  filename      String
  path          String
  size          BigInt
  mimetype      String
  pages         Int         @default(0)
  pdfUrl        String?     @map("pdf_url")
  imageUrl      String?     @map("image_url")
  publicId      String?     @map("public_id")
  createdAt     DateTime    @default(now()) @map("created_at")
  studioOrder   StudioOrder @relation(fields: [studioOrderId], references: [id], onDelete: Cascade)

  @@index([studioOrderId])
  @@map("studio_order_files")
}
```

### 8. `StudioOrderPhoto`
```prisma
model StudioOrderPhoto {
  id            String      @id @default(uuid())
  studioOrderId String      @map("studio_order_id")
  size          String
  combo         String?
  quantity      Int         @default(1)
  price         Decimal     @db.Decimal(10, 2)
  fileName      String?     @map("file_name")
  createdAt     DateTime    @default(now()) @map("created_at")
  studioOrder   StudioOrder @relation(fields: [studioOrderId], references: [id], onDelete: Cascade)

  @@index([studioOrderId])
  @@map("studio_order_photos")
}
```

### 9. `Album`
```prisma
model Album {
  id             String       @id @default(uuid())
  name           String
  albumType      String       @map("album_type")
  imagesPerSheet Int          @map("images_per_sheet")
  pricePerSheet  Decimal      @map("price_per_sheet") @db.Decimal(10, 2)
  folderId       Int?         @map("folder_id")
  previewImages  String[]     @default([]) @map("preview_images")
  createdAt      DateTime     @default(now()) @map("created_at")
  updatedAt      DateTime     @updatedAt @map("updated_at")
  orders         AlbumOrder[]

  @@map("albums")
}
```

### 10. `AlbumOrder`
```prisma
model AlbumOrder {
  id            String       @id @default(uuid())
  userId        String       @map("user_id")
  albumId       String       @map("album_id")
  images        String[]
  totalImages   Int          @map("total_images")
  sheets        Int
  pricePerSheet Decimal      @map("price_per_sheet") @db.Decimal(10, 2)
  totalPrice    Decimal      @map("total_price") @db.Decimal(10, 2)
  status        OrderStatus  @default(PENDING)
  createdAt     DateTime     @default(now()) @map("created_at")
  updatedAt     DateTime     @updatedAt @map("updated_at")
  user          User         @relation(fields: [userId], references: [id], onDelete: Restrict)
  album         Album        @relation(fields: [albumId], references: [id], onDelete: Restrict)

  @@index([userId])
  @@index([albumId])
  @@index([status])
  @@map("album_orders")
}
```

### 11. `Review`
```prisma
model Review {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  productId String   @map("product_id")
  rating    Int
  comment   String?
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")
  user      User     @relation(fields: [userId], references: [id], onDelete: Restrict)
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@unique([userId, productId])
  @@index([productId])
  @@index([userId])
  @@map("reviews")
}
```
