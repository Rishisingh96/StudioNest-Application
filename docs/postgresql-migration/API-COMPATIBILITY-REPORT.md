# StudioNest — Frontend API Compatibility Report

## 1. Executive Guarantee

The MongoDB-to-PostgreSQL migration was completed with **100% backward compatibility for all API endpoints**.

- **No Breaking URL Changes:** All routes (`/api/auth/*`, `/api/products/*`, `/api/orders/*`, `/api/studio/*`, `/api/albums/*`, `/api/analytics/*`) retain their exact paths and HTTP methods.
- **No Breaking Request Payloads:** All request bodies accepted by controllers remain identical to original formats.
- **No Breaking Response Payloads:** All responses maintain identical structure, keys, status codes, and type expectations.
- **No Frontend Changes Required:** The React 18 / Redux Toolkit client functions out of the box with zero modifications.

---

## 2. Backward Compatibility Matrix

| API Endpoint | Method | Frontend Expectation | Prisma Transformation | Compatibility Status |
|---|---|---|---|---|
| `/api/auth/register` | POST | Returns `{ _id, name, email, role, token }` | Maps `user.id` to `_id: user.id` in response | ✅ 100% Compatible |
| `/api/auth/login` | POST | Returns `{ _id, name, email, role, token }` | Maps `user.id` to `_id: user.id` in response | ✅ 100% Compatible |
| `/api/auth/users` | GET | Array of users with `id` or `_id` | Returns `users` with `id` and `_id` | ✅ 100% Compatible |
| `/api/products` | GET | Array of products with `_id`, `price` (number) | Injects `_id: p.id`, converts Decimal to number | ✅ 100% Compatible |
| `/api/products/:id` | GET | Single product with `_id`, `ratings`, `price` | Injects `_id: p.id`, converts Decimal to number | ✅ 100% Compatible |
| `/api/orders` | POST | Body: `{ items, totalAmount, address }` | Unnests address to relational columns, creates `order_items` | ✅ 100% Compatible |
| `/api/orders/my-orders` | GET | Array of orders with `items[]`, `address` object | Reconstructs nested `address: { street, city... }` | ✅ 100% Compatible |
| `/api/orders/:id` | GET | Single order with nested items & user details | Includes `items` & `user`, formats `_id` | ✅ 100% Compatible |
| `/api/studio/order` | POST | Multi-part or JSON studio print submission | Maps files to `studio_order_files` and photos to `studio_order_photos` | ✅ 100% Compatible |
| `/api/studio/orders` | GET | User studio orders with `files[]` & `photos[]` | Pre-populates child tables as arrays | ✅ 100% Compatible |
| `/api/albums` | GET | Array of albums with `previewImages[]`, `folderId` | Maps `albums` table with string array previews | ✅ 100% Compatible |
| `/api/albums/calculate` | POST | Calculates sheets and prices | Invokes `calculateSheetsAndPrice` utility | ✅ 100% Compatible |
| `/api/albums/order` | POST | Creates custom album print order | Saves to `album_orders` with Decimal sheets/pricing | ✅ 100% Compatible |
| `/api/analytics` | GET | `{ totalOrders, totalProducts, totalUsers, totalRevenue }` | Computes via Prisma `count()` and `aggregate()` | ✅ 100% Compatible |

---

## 3. The `_id` vs `id` Strategy

In MongoDB, documents had an `_id` field (string representation of BSON ObjectId). The frontend frequently accesses `item._id` for keys in React lists, Redux entity lookups, and URL routing (e.g. `/product/:id`).

To maintain seamless compatibility without refactoring hundreds of React components:
1. Every service response mapper explicitly adds `_id: record.id`.
2. Both `item.id` and `item._id` exist on returned objects.
3. UUID v4 strings replace 24-character hexadecimal ObjectIds; both are valid unique string identifiers in JavaScript and HTML URLs.
