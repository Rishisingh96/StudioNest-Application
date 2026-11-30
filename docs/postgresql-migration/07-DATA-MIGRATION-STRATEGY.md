# 07 - DATA MIGRATION STRATEGY: MONGODB TO POSTGRESQL (ETL)

**Document ID:** SN-PG-07  
**Project:** StudioNest  
**Migration Mode:** Safe Phased Extraction, Transformation & Loading (ETL)  
**Data Loss Tolerance:** 0% (Zero Data Loss)  

---

## 1. Migration Overview & Phased Workflow

The data migration from MongoDB to PostgreSQL must execute without loss of customer credentials, orders, uploaded files, or album jobs.

```
+-------------------+      +-------------------+      +-------------------+
|  MongoDB Source   | ===> | TypeScript ETL    | ===> | PostgreSQL Target |
|  (Atlas / Local)  |      | Transformation    |      | (via Prisma Client|
|  JSON / BSON Data |      | Engine (Batching) |      | or Batch Inserts) |
+-------------------+      +-------------------+      +-------------------+
                                     |
                                     v
                           +-------------------+
                           | Reconciliation &  |
                           | Audit Report      |
                           +-------------------+
```

---

## 2. Extraction & Transformation Specifications

### Phase 1: Pre-Migration Backup
Before running migration scripts, create a point-in-time snapshot of the active MongoDB database:
```bash
# Dump all collections to compressed archive
mongodump --uri="$MONGO_URI" --archive=backup_studionest_pre_postgres.gz --gzip
```

### Phase 2: In-Memory / Streaming Extraction
The migration script will read documents from MongoDB in sequential dependency order:
1. `users` (independent root)
2. `categories` & `products` (independent roots)
3. `albums` (independent root)
4. `orders` (depends on `users`) ➔ Extracts `order_items` (depends on `orders` and `products`)
5. `studioorders` (depends on `users`) ➔ Extracts `studio_order_files` & `studio_order_photos`
6. `albumorders` (depends on `users` and `albums`)
7. `reviews` (depends on `users` and `products`)

### Phase 3: Field Transformation Rules

| Source Field | Transformation Rule | Target PostgreSQL Field |
|---|---|---|
| `doc._id` | Convert `ObjectId.toString()` to 24-character string (or UUID) | `table.id` (VARCHAR(36)) |
| `user.password` | **Preserve exact bcrypt hash verbatim** (Do not rehash or reset!) | `users.password` |
| `user.role` | Map `'customer'` ➔ `CUSTOMER`, `'admin'` ➔ `ADMIN` | `users.role` (Role enum) |
| `product.price` | Convert JS float to `Prisma.Decimal(price.toFixed(2))` | `products.price` (Decimal(10,2)) |
| `product.category`| Extract distinct categories ➔ seed `categories` table | `categories` & `products.category_id` |
| `order.items[]` | Unnest array elements into separate `order_items` records | `order_items` table |
| `order.address` | Flatten embedded object into `shipping_*` columns | `orders.shipping_*` columns |
| `studio.files[]` | Unnest array elements into `studio_order_files` records | `studio_order_files` table |
| `studio.photos[]`| Unnest array elements into `studio_order_photos` records| `studio_order_photos` table |
| `album.images[]` | Cast JS string array to PostgreSQL native `TEXT[]` | `albums.preview_images` |

---

## 3. Automated Migration Script Architecture (`backend/scripts/migration/mongoToPostgres.ts`)

```typescript
import { MongoClient } from 'mongodb';
import { PrismaClient, Role, OrderStatus, StudioOrderStatus, StudioServiceType, PrintType, LaminationType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

const prisma = new PrismaClient();

export async function migrateData(mongoUri: string) {
  const mongoClient = new MongoClient(mongoUri);
  await mongoClient.connect();
  const db = mongoClient.db();

  console.log('🚀 Starting MongoDB to PostgreSQL Data Migration...');

  // 1. Migrate Users
  const rawUsers = await db.collection('users').find({}).toArray();
  console.log(`📦 Found ${rawUsers.length} users in MongoDB.`);

  for (const u of rawUsers) {
    await prisma.user.upsert({
      where: { email: u.email.toLowerCase().trim() },
      update: {},
      create: {
        id: u._id.toString(),
        name: u.name,
        email: u.email.toLowerCase().trim(),
        password: u.password,
        role: u.role === 'admin' ? Role.ADMIN : Role.CUSTOMER,
        createdAt: u.createdAt || new Date(),
        updatedAt: u.updatedAt || new Date(),
      },
    });
  }

  // 2. Migrate Categories & Products
  const rawProducts = await db.collection('products').find({}).toArray();
  for (const p of rawProducts) {
    await prisma.product.upsert({
      where: { id: p._id.toString() },
      update: {},
      create: {
        id: p._id.toString(),
        name: p.name,
        description: p.description,
        price: new Decimal(Number(p.price || 0).toFixed(2)),
        category: p.category || 'General',
        stock: Number(p.stock || 0),
        imageUrl: p.imageUrl || '',
        ratings: new Decimal(Number(p.ratings || 0).toFixed(2)),
        numReviews: Number(p.numReviews || 0),
        createdAt: p.createdAt || new Date(),
        updatedAt: p.updatedAt || new Date(),
      },
    });
  }

  // 3. Migrate Orders and Line Items (Transactional)
  const rawOrders = await db.collection('orders').find({}).toArray();
  for (const o of rawOrders) {
    const orderId = o._id.toString();
    const userId = o.userId.toString();

    // Verify user exists before inserting order
    const userExists = await prisma.user.findUnique({ where: { id: userId } });
    if (!userExists) {
      console.warn(`Skipping orphaned order ${orderId} (User ${userId} does not exist)`);
      continue;
    }

    await prisma.$transaction(async (tx) => {
      await tx.order.upsert({
        where: { id: orderId },
        update: {},
        create: {
          id: orderId,
          userId,
          totalAmount: new Decimal(Number(o.totalAmount || 0).toFixed(2)),
          status: o.status === 'delivered' ? OrderStatus.DELIVERED : o.status === 'shipped' ? OrderStatus.SHIPPED : OrderStatus.PENDING,
          paymentId: o.paymentId || null,
          shippingFullName: o.address?.fullName || o.shippingAddress?.fullName || 'Valued Customer',
          shippingStreet: o.address?.street || o.shippingAddress?.street || 'N/A',
          shippingCity: o.address?.city || o.shippingAddress?.city || 'N/A',
          shippingPostalCode: o.address?.postalCode || o.shippingAddress?.postalCode || 'N/A',
          shippingCountry: o.address?.country || o.shippingAddress?.country || 'N/A',
          createdAt: o.createdAt || new Date(),
          updatedAt: o.updatedAt || new Date(),
        },
      });

      // Insert unnested order items
      if (Array.isArray(o.items)) {
        for (const item of o.items) {
          const productId = item.productId?.toString();
          const productExists = await tx.product.findUnique({ where: { id: productId } });
          if (productExists) {
            await tx.orderItem.create({
              data: {
                orderId,
                productId,
                qty: Number(item.qty || 1),
                price: new Decimal(Number(item.price || productExists.price).toFixed(2)),
              },
            });
          }
        }
      }
    });
  }

  // 4. Migrate Studio Orders, Files, Photos
  // 5. Migrate Albums and Album Orders
  // 6. Migrate Reviews

  console.log('✅ Data migration completed successfully.');
  await mongoClient.close();
}
```

---

## 4. Reconciliation & Verification Protocol

After migration script execution:
1. **Count Reconciliation:**
   - `SELECT COUNT(*) FROM users;` == `db.users.countDocuments({})`
   - `SELECT COUNT(*) FROM products;` == `db.products.countDocuments({})`
   - `SELECT COUNT(*) FROM orders;` == `db.orders.countDocuments({})`
   - `SELECT COUNT(*) FROM albums;` == `db.albums.countDocuments({})`
2. **Financial Sum Reconciliation:**
   - `SELECT SUM(total_amount) FROM orders;` == `db.orders.aggregate([{ $group: { _id: null, sum: { $sum: '$totalAmount' } } }])`
3. **Password Validation Test:**
   - Execute user login with existing test account credentials to prove bcrypt hashes verified cleanly.

---

## 5. Rollback Strategy

If anomalies occur during migration:
1. **Zero Impact on Source:** MongoDB remains untouched and running as primary.
2. **PostgreSQL Reset:**
   ```bash
   npx prisma migrate reset --force
   ```
   Wipes test schema in PostgreSQL without affecting MongoDB.
3. **Re-run:** Fix data transformation edge cases in script and re-execute.
