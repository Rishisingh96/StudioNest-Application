# 09 - TESTING & VALIDATION PLAN: POSTGRESQL + PRISMA ORM

**Document ID:** SN-PG-09  
**Project:** StudioNest  
**Quality Assurance Framework:** Regression, Referential Integrity, Financial Accuracy & Concurrency  

---

## 1. Quality Assurance Verification Gates

The PostgreSQL migration must pass 5 formal verification gates before acceptance:

```
[Gate 1: Schema Syntax] ➔ [Gate 2: DB Migrations] ➔ [Gate 3: Data Integrity] ➔ [Gate 4: API Contracts] ➔ [Gate 5: Concurrency]
```

### Gate 1: Prisma Schema & Generator Validation
- **Command:** `npx prisma validate` & `npx prisma format`
- **Criteria:** Prisma schema parses without warnings; relation fields are reciprocal and foreign keys explicitly specified.

### Gate 2: Migration Generation & DDL Execution
- **Command:** `npx prisma migrate dev --name init_studionest_postgres`
- **Criteria:** PostgreSQL tables, foreign key constraints, indexes, and enums create cleanly without SQL syntax errors.

### Gate 3: Data Migration & Reconciliation Gate
- **Criteria:**
  - Row count match: `PostgreSQL.count == MongoDB.count` for all models.
  - Zero orphaned foreign keys (all `order_items` point to existing `products`; all `orders` point to valid `users`).
  - Financial total match: `SUM(orders.total_amount) == MongoDB.aggregate.sum`.

### Gate 4: API & Behavioral Regression Gate
- **Criteria:**
  - All 30 HTTP endpoints produce identical JSON response shapes.
  - User login succeeds using existing passwords.
  - Admin dashboard renders accurate metrics.
  - File uploads save and link properly.

### Gate 5: Transactional Concurrency & Stress Gate
- **Criteria:**
  - Simultaneous order checkouts decrement product stock atomically without negative inventory or race conditions.

---

## 2. Automated Test Suite Specifications

### 2.1 Financial Precision Test Case
```typescript
test('Financial Decimal Precision - No Float Rounding Inaccuracy', async () => {
  // Test case: 3 items priced at 19.99
  const price = new Decimal('19.99');
  const qty = 3;
  const total = price.mul(qty);

  expect(total.toString()).toBe('59.97'); // Exact! Never 59.970000000000006
});
```

### 2.2 Foreign Key Cascading & Restrict Test Case
```typescript
test('Foreign Key Restrict - Cannot delete product in active order', async () => {
  // Create product
  const product = await prisma.product.create({ data: { ... } });
  // Create order with order_item referencing product
  const order = await prisma.order.create({ data: { items: { create: [{ productId: product.id, ... }] } } });

  // Attempt to delete product
  await expect(prisma.product.delete({ where: { id: product.id } }))
    .rejects.toThrow(); // Must be blocked by RESTRICT constraint
});
```

### 2.3 Studio Order File Cascade Test Case
```typescript
test('Foreign Key Cascade - Deleting StudioOrder cascades to files and photos', async () => {
  const studioOrder = await prisma.studioOrder.create({
    data: {
      userId,
      serviceType: 'NOTES_PRINTING',
      totalPrice: new Decimal('150.00'),
      files: { create: [{ originalName: 'notes.pdf', filename: 'n1.pdf', path: 'uploads/n1.pdf' }] },
    },
  });

  // Delete studio order
  await prisma.studioOrder.delete({ where: { id: studioOrder.id } });

  // Verify child files are deleted
  const remainingFiles = await prisma.studioOrderFile.findMany({ where: { studioOrderId: studioOrder.id } });
  expect(remainingFiles).toHaveLength(0);
});
```

---

## 3. Performance Benchmark Targets

| Metric | MongoDB Baseline | PostgreSQL + Prisma Target | Acceptance Threshold |
|---|---|---|---|
| **User Login (`findUnique`)** | ~15 ms | ~5 ms | < 20 ms |
| **Product Catalog (`findMany` + index)**| ~35 ms | ~12 ms | < 50 ms |
| **Order Create (Nested Transaction)** | ~80 ms | ~40 ms | < 100 ms |
| **Analytics Dashboard Aggregation** | ~120 ms | ~25 ms | < 80 ms |
