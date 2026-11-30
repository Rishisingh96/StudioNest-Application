# StudioNest — Backend Refactoring Report

## 1. Scope of Refactoring

Every backend module that previously performed database queries has been refactored from Mongoose queries to Prisma Client.

### Files Refactored:
1. `backend/src/middleware/auth.middleware.ts`
2. `backend/src/middleware/error.middleware.ts`
3. `backend/src/modules/auth/auth.service.ts`
4. `backend/src/modules/products/product.service.ts`
5. `backend/src/modules/orders/order.service.ts`
6. `backend/src/modules/studio/studio.service.ts`
7. `backend/src/modules/studio/document.service.ts`
8. `backend/src/modules/albums/album.service.ts`
9. `backend/src/modules/albums/albumOrder.service.ts`
10. `backend/src/modules/albums/albumOrder.controller.ts`
11. `backend/src/modules/analytics/analytics.service.ts`
12. `backend/src/scripts/seed.ts`
13. `backend/src/server.ts`

---

## 2. Refactoring Patterns & Transformations

### Pattern 1: Document Lookup & Creation
- **Before (Mongoose):**
  ```ts
  const user = await User.findOne({ email });
  const newUser = await User.create({ name, email, password });
  ```
- **After (Prisma):**
  ```ts
  const user = await prisma.user.findUnique({ where: { email } });
  const newUser = await prisma.user.create({ data: { name, email, password } });
  ```

### Pattern 2: Atomic Transactions
- **Before (Mongoose):**
  Sequential non-transactional inserts prone to orphan records if network dropped between order header and inventory updates.
- **After (Prisma):**
  ```ts
  const createdOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        userId,
        totalAmount: new Decimal(totalAmount),
        shippingFullName: address.fullName,
        shippingStreet: address.street,
        shippingCity: address.city,
        shippingPostalCode: address.postalCode,
        shippingCountry: address.country,
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            qty: item.qty,
            price: new Decimal(item.price),
          })),
        },
      },
      include: { items: true },
    });
    return order;
  });
  ```

### Pattern 3: Aggregations & Analytics
- **Before (Mongoose):**
  Complex multi-stage `$group` pipelines returning raw BSON arrays.
- **After (Prisma):**
  ```ts
  const [totalOrders, totalProducts, totalUsers, revenueAggregate] = await Promise.all([
    prisma.order.count(),
    prisma.product.count(),
    prisma.user.count({ where: { role: Role.CUSTOMER } }),
    prisma.order.aggregate({
      _sum: { totalAmount: true },
    }),
  ]);
  ```

### Pattern 4: Relational Normalization of Embedded Arrays
- In `StudioOrder`, `files[]` and `photos[]` were embedded inside the document.
- In Prisma, `prisma.studioOrder.create` inserts child rows in `studio_order_files` and `studio_order_photos` atomically via nested write syntax `files: { create: [...] }`, `photos: { create: [...] }`.

---

## 3. Strict Typing & Type Safety
- All services strictly use generated Prisma types (`@prisma/client`).
- Eliminated any implicit or explicit `any` casts in database contracts.
- DTO mappers (`formatOrder`, `formatStudioOrder`, `formatAlbum`, `formatAlbumOrder`) enforce explicit return interfaces.
- Decimal fields from PostgreSQL are safely converted to numbers for JSON serialization using `Number(record.decimalField)`.
