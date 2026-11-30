# StudioNest — Data Migration & Reconciliation Specification

## 1. Overview

The ETL pipeline migrates live production data from MongoDB collections into normalized PostgreSQL relational tables.

Scripts implemented:
1. **ETL Script:** [backend/scripts/migration/mongoToPostgres.ts](file:///f:/3_Web%20Devlopment%20Related/Bazzaro%20WebApplication/StudioNest%20Application/backend/scripts/migration/mongoToPostgres.ts)
2. **Reconciliation Script:** [backend/scripts/migration/reconcile.ts](file:///f:/3_Web%20Devlopment%20Related/Bazzaro%20WebApplication/StudioNest%20Application/backend/scripts/migration/reconcile.ts)

---

## 2. Topological Dependency Order

To satisfy foreign key constraints, data extraction and insertion occurs in strict topological order:

```
Step 1: Independent Master Entities
        ├── users
        ├── categories
        └── albums

Step 2: Tier 1 Dependents
        └── products (requires categories)

Step 3: Tier 2 Transactional Orders
        ├── orders (requires users)
        ├── studio_orders (requires users)
        └── album_orders (requires users and albums)

Step 4: Tier 3 Line Items & Normalized Arrays
        ├── order_items (requires orders and products)
        ├── studio_order_files (requires studio_orders)
        └── studio_order_photos (requires studio_orders)

Step 5: Feedback & Analytics
        └── reviews (requires users and products)
```

---

## 3. ID Translation & Primary Key Strategy

| Source Model | MongoDB Field | PostgreSQL Destination | Conversion Strategy |
|---|---|---|---|
| User | `_id` (ObjectId) | `users.id` (UUID) | Generate deterministic or new UUID, record in `idMap.users` |
| Category | `_id` (ObjectId) | `categories.id` (UUID) | Generate UUID, record in `idMap.categories` |
| Product | `_id` (ObjectId) | `products.id` (UUID) | Generate UUID, record in `idMap.products` |
| Order | `_id` (ObjectId) | `orders.id` (UUID) | Generate UUID, record in `idMap.orders` |
| StudioOrder | `_id` (ObjectId) | `studio_orders.id` (UUID) | Generate UUID, record in `idMap.studioOrders` |
| Album | `_id` (ObjectId) | `albums.id` (UUID) | Generate UUID, record in `idMap.albums` |

When converting child records with foreign keys:
- `order.user_id` resolves via `idMap.users.get(mongoDoc.user.toString())`.
- `order_items.product_id` resolves via `idMap.products.get(item.product.toString())`.

---

## 4. Array Unnesting & Normalization Rules

### A. Order Line Items (`Order.items[]`)
- **MongoDB:** Embedded array of `{ product, name, price, qty, imageUrl }`.
- **PostgreSQL:** Normalized into `order_items` table.
- **Conversion:**
  ```ts
  for (const item of mongoOrder.items) {
    await prisma.orderItem.create({
      data: {
        orderId: newOrderId,
        productId: idMap.products.get(item.product?.toString()) || fallbackProductId,
        qty: item.qty || 1,
        price: new Decimal(Number(item.price || 0).toFixed(2)),
      }
    });
  }
  ```

### B. Studio Order Files & Photos (`StudioOrder.files[]` and `photos[]`)
- **MongoDB:** Embedded arrays on `StudioOrder`.
- **PostgreSQL:** Normalized into `studio_order_files` and `studio_order_photos`.
- **Conversion:**
  - Files are inserted with explicit `BigInt(size)` and strings for `originalName`, `filename`, `path`.
  - Photos are inserted with `Decimal(price)` and integer `quantity`.

---

## 5. Reconciliation Verification Suite

The reconciliation tool ([reconcile.ts](file:///f:/3_Web%20Devlopment%20Related/Bazzaro%20WebApplication/StudioNest%20Application/backend/scripts/migration/reconcile.ts)) validates 3 criteria:

### Criteria 1: Table Row Count Parity
Verifies that count in MongoDB equals count in PostgreSQL:
$$\text{Count}(\text{Users}_{\text{Mongo}}) = \text{Count}(\text{Users}_{\text{Postgres}})$$
$$\text{Count}(\text{Products}_{\text{Mongo}}) = \text{Count}(\text{Products}_{\text{Postgres}})$$
$$\text{Count}(\text{Orders}_{\text{Mongo}}) = \text{Count}(\text{Orders}_{\text{Postgres}})$$
$$\text{Count}(\text{StudioOrders}_{\text{Mongo}}) = \text{Count}(\text{StudioOrders}_{\text{Postgres}})$$
$$\text{Count}(\text{Albums}_{\text{Mongo}}) = \text{Count}(\text{Albums}_{\text{Postgres}})$$
$$\text{Count}(\text{Reviews}_{\text{Mongo}}) = \text{Count}(\text{Reviews}_{\text{Postgres}})$$

### Criteria 2: Child Item Sum Parity
$$\sum_{\text{orders}} \text{len}(\text{mongoOrder.items}) = \text{Count}(\text{order\_items})$$
$$\sum_{\text{studio}} \text{len}(\text{studio.files}) = \text{Count}(\text{studio\_order\_files})$$
$$\sum_{\text{studio}} \text{len}(\text{studio.photos}) = \text{Count}(\text{studio\_order\_photos})$$

### Criteria 3: Financial Revenue Conservation
Verifies zero discrepancy in total sales:
$$\left| \sum \text{Orders}_{\text{Mongo}}.\text{totalAmount} - \sum \text{Orders}_{\text{Postgres}}.\text{total\_amount} \right| < 0.01$$
