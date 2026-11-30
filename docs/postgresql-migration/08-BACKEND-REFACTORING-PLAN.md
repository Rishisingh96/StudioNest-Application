# 08 - BACKEND REFACTORING PLAN (SERVICE-BY-SERVICE)

**Document ID:** SN-PG-08  
**Project:** StudioNest  
**Scope:** `backend/src/` Refactoring from Mongoose to Prisma Client  

---

## 1. Dependency Transition Plan

### Dependencies to Add
```json
{
  "dependencies": {
    "@prisma/client": "^5.22.0"
  },
  "devDependencies": {
    "prisma": "^5.22.0"
  }
}
```

### Dependencies to Remove (After Full Verification)
- `mongoose`: Remove once all controllers, services, and tests run exclusively on Prisma.
- Note: Keep during phased transition if dual-write or shadow verification is desired.

---

## 2. Service-by-Service Refactoring Mapping

### 2.1 `AuthService` (`backend/src/modules/auth/auth.service.ts`)
- **Find User by Email (Login):**
  - *Mongoose:* `await User.findOne({ email: dto.email.toLowerCase() });`
  - *Prisma:*
    ```typescript
    const user = await prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });
    ```
- **Register User:**
  - *Mongoose:* `const user = new User({ name, email, password, role }); await user.save();`
  - *Prisma:*
    ```typescript
    const user = await prisma.user.create({
      data: {
        name: dto.name.trim(),
        email: dto.email.toLowerCase().trim(),
        password: hashedPassword,
        role: Role.CUSTOMER,
      },
    });
    ```
- **Get All Users (Admin):**
  - *Mongoose:* `await User.find({}).select('-password');`
  - *Prisma:*
    ```typescript
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    ```

---

### 2.2 `ProductService` (`backend/src/modules/products/product.service.ts`)
- **Get Products Catalog (with search & filtering):**
  - *Mongoose:* `Product.find(query).sort({ createdAt: -1 });`
  - *Prisma:*
    ```typescript
    const products = await prisma.product.findMany({
      where: {
        ...(category && { category: { equals: category, mode: 'insensitive' } }),
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      orderBy: { createdAt: 'desc' },
    });
    ```
- **Create Product:**
  - *Prisma:*
    ```typescript
    return prisma.product.create({
      data: {
        name: dto.name,
        description: dto.description,
        price: new Decimal(dto.price),
        category: dto.category,
        stock: Number(dto.stock),
        imageUrl,
      },
    });
    ```
- **Update & Delete:**
  - `prisma.product.update({ where: { id }, data: { ... } })`
  - `prisma.product.delete({ where: { id } })`

---

### 2.3 `OrderService` (`backend/src/modules/orders/order.service.ts`)
- **Create Retail Order (Atomic Transaction):**
  - *Mongoose:* `const order = new Order({ userId, items, totalAmount, address, paymentId }); await order.save();`
  - *Prisma Nested Write:*
    ```typescript
    return prisma.order.create({
      data: {
        userId,
        totalAmount: new Decimal(dto.totalAmount),
        paymentId: dto.paymentId || 'MOCK_PAYMENT_' + Date.now(),
        shippingFullName: dto.address.fullName,
        shippingStreet: dto.address.street,
        shippingCity: dto.address.city,
        shippingPostalCode: dto.address.postalCode,
        shippingCountry: dto.address.country,
        items: {
          create: dto.items.map((item) => ({
            productId: item.productId,
            qty: item.qty,
            price: new Decimal(item.price),
          })),
        },
      },
      include: {
        items: {
          include: { product: true },
        },
      },
    });
    ```
- **Get User Orders:**
  - *Prisma:*
    ```typescript
    return prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    ```

---

### 2.4 `StudioService` (`backend/src/modules/studio/studio.service.ts`)
- **Create Studio Order with Files & Photos:**
  - *Prisma Nested Write:*
    ```typescript
    return prisma.studioOrder.create({
      data: {
        userId,
        serviceType: mapServiceTypeEnum(dto.serviceType),
        printType: dto.printType ? (dto.printType.toUpperCase() as PrintType) : null,
        totalPages: Number(dto.totalPages) || 0,
        quantity: Number(dto.quantity) || 0,
        laminationType: dto.laminationType ? (dto.laminationType.toUpperCase() as LaminationType) : null,
        totalPrice: new Decimal(dto.totalPrice),
        status: StudioOrderStatus.PENDING,
        files: {
          create: files.map((f) => ({
            originalName: f.originalName,
            filename: f.filename,
            path: f.path,
            size: BigInt(f.size || 0),
            mimetype: f.mimetype,
            pages: f.pages || 0,
            pdfUrl: f.pdfUrl || '',
            imageUrl: f.imageUrl || '',
            publicId: f.publicId || '',
          })),
        },
        photos: {
          create: photos.map((p) => ({
            size: p.size,
            combo: p.combo || '',
            quantity: p.quantity,
            price: new Decimal(p.price),
            fileName: p.fileName || '',
          })),
        },
      },
      include: {
        files: true,
        photos: true,
      },
    });
    ```

---

### 2.5 `AlbumService` & `AlbumOrderService`
- **Album Catalog:**
  - `prisma.album.findMany({ orderBy: { isRecommended: 'desc' } })`
- **Album Order:**
  - `prisma.albumOrder.create({ data: { userId, albumId, images, totalImages, sheets, pricePerSheet, totalPrice } })`
  - In queries, include album relation: `include: { album: true }`.

---

### 2.6 `AnalyticsService` (`backend/src/modules/analytics/analytics.service.ts`)
- **High-Performance Aggregations:**
  - *Mongoose:* `Order.aggregate([{ $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } }])`
  - *Prisma:*
    ```typescript
    const [totalOrders, totalProducts, totalUsers, revenueAggregate] = await Promise.all([
      prisma.order.count(),
      prisma.product.count(),
      prisma.user.count({ where: { role: Role.CUSTOMER } }),
      prisma.order.aggregate({
        _sum: { totalAmount: true },
      }),
    ]);

    const totalRevenue = revenueAggregate._sum.totalAmount
      ? Number(revenueAggregate._sum.totalAmount)
      : 0;

    return { totalOrders, totalProducts, totalUsers, totalRevenue };
    ```
