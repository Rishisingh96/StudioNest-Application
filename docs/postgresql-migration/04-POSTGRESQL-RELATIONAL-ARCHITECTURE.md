# 04 - POSTGRESQL RELATIONAL ARCHITECTURE & DDL SPECIFICATION

**Document ID:** SN-PG-04  
**Project:** StudioNest  
**Database Engine:** PostgreSQL 15+  
**Design Standard:** ANSI SQL:2016 Compliant / Third Normal Form (3NF)  

---

## 1. PostgreSQL Schema & Table Specifications

The relational schema organizes the StudioNest domain into 9 core tables:

1. `users`: Customer and administrator authentication and identity.
2. `categories`: Product taxonomies and slugs.
3. `products`: Retail merchandise, inventory, and ratings.
4. `orders`: Retail purchase orders and flattened immutable shipping snapshots.
5. `order_items`: Line items of retail orders referencing products.
6. `studio_orders`: Digital print studio job headers.
7. `studio_order_files`: Uploaded customer files (PDFs, docs) associated with studio orders.
8. `studio_order_photos`: Photo print job specifications, combos, and quantities.
9. `albums`: Master catalog of custom photo albums and pricing tiers.
10. `album_orders`: Customer-created photo album print jobs.
11. `reviews`: Customer feedback and ratings on products.

---

## 2. Complete Relational DDL (Data Definition Language)

```sql
-- =============================================================================
-- STUDIONEST POSTGRESQL SCHEMA INITIALIZATION
-- =============================================================================

-- Enable UUID extension for cryptographically random identifier generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- ENUM TYPES
-- =============================================================================

CREATE TYPE role_type AS ENUM ('CUSTOMER', 'ADMIN');
CREATE TYPE order_status_type AS ENUM ('PENDING', 'SHIPPED', 'DELIVERED', 'CANCELLED');
CREATE TYPE studio_order_status_type AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'CANCELLED');
CREATE TYPE studio_service_type AS ENUM ('NOTES_PRINTING', 'PHOTOCOPY', 'LAMINATION', 'PHOTO_PRINTING');
CREATE TYPE print_type AS ENUM ('BW', 'COLOR');
CREATE TYPE lamination_type AS ENUM ('GLOSSY', 'MATTE');

-- =============================================================================
-- TABLE: users
-- =============================================================================

CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role role_type NOT NULL DEFAULT 'CUSTOMER',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- =============================================================================
-- TABLE: categories
-- =============================================================================

CREATE TABLE categories (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name VARCHAR(255) NOT NULL UNIQUE,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_categories_slug ON categories(slug);

-- =============================================================================
-- TABLE: products
-- =============================================================================

CREATE TABLE products (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    category VARCHAR(100) NOT NULL,
    category_id VARCHAR(36) REFERENCES categories(id) ON DELETE SET NULL,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    image_url VARCHAR(1000) NOT NULL,
    ratings DECIMAL(3, 2) NOT NULL DEFAULT 0.00 CHECK (ratings >= 0 AND ratings <= 5),
    num_reviews INTEGER NOT NULL DEFAULT 0 CHECK (num_reviews >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_created_at ON products(created_at DESC);
CREATE INDEX idx_products_category_id ON products(category_id);

-- =============================================================================
-- TABLE: orders
-- =============================================================================

CREATE TABLE orders (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount >= 0),
    status order_status_type NOT NULL DEFAULT 'PENDING',
    payment_id VARCHAR(255),
    shipping_full_name VARCHAR(255) NOT NULL,
    shipping_street VARCHAR(255) NOT NULL,
    shipping_city VARCHAR(100) NOT NULL,
    shipping_postal_code VARCHAR(20) NOT NULL,
    shipping_country VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_orders_user_created ON orders(user_id, created_at DESC);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_payment_id ON orders(payment_id);

-- =============================================================================
-- TABLE: order_items
-- =============================================================================

CREATE TABLE order_items (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    order_id VARCHAR(36) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id VARCHAR(36) NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    qty INTEGER NOT NULL CHECK (qty >= 1),
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

-- =============================================================================
-- TABLE: studio_orders
-- =============================================================================

CREATE TABLE studio_orders (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    service_type studio_service_type NOT NULL,
    print_type print_type,
    total_pages INTEGER NOT NULL DEFAULT 0 CHECK (total_pages >= 0),
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    lamination_type lamination_type,
    total_price DECIMAL(10, 2) NOT NULL CHECK (total_price >= 0),
    status studio_order_status_type NOT NULL DEFAULT 'PENDING',
    order_date_time TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_studio_orders_user_created ON studio_orders(user_id, created_at DESC);
CREATE INDEX idx_studio_orders_status ON studio_orders(status);
CREATE INDEX idx_studio_orders_service ON studio_orders(service_type);

-- =============================================================================
-- TABLE: studio_order_files
-- =============================================================================

CREATE TABLE studio_order_files (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    studio_order_id VARCHAR(36) NOT NULL REFERENCES studio_orders(id) ON DELETE CASCADE,
    original_name VARCHAR(500) NOT NULL DEFAULT '',
    filename VARCHAR(500) NOT NULL DEFAULT '',
    path VARCHAR(1000) NOT NULL DEFAULT '',
    size BIGINT NOT NULL DEFAULT 0 CHECK (size >= 0),
    mimetype VARCHAR(100) NOT NULL DEFAULT '',
    pages INTEGER NOT NULL DEFAULT 0 CHECK (pages >= 0),
    pdf_url VARCHAR(1000) DEFAULT '',
    image_url VARCHAR(1000) DEFAULT '',
    public_id VARCHAR(255) DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_studio_files_order ON studio_order_files(studio_order_id);

-- =============================================================================
-- TABLE: studio_order_photos
-- =============================================================================

CREATE TABLE studio_order_photos (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    studio_order_id VARCHAR(36) NOT NULL REFERENCES studio_orders(id) ON DELETE CASCADE,
    size VARCHAR(255) NOT NULL DEFAULT '',
    combo VARCHAR(255) DEFAULT '',
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00 CHECK (price >= 0),
    file_name VARCHAR(500) DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_studio_photos_order ON studio_order_photos(studio_order_id);

-- =============================================================================
-- TABLE: albums
-- =============================================================================

CREATE TABLE albums (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(100),
    album_type VARCHAR(100),
    description TEXT DEFAULT '',
    images_per_sheet INTEGER NOT NULL CHECK (images_per_sheet >= 1),
    price_per_sheet DECIMAL(10, 2) NOT NULL CHECK (price_per_sheet >= 0),
    is_recommended BOOLEAN NOT NULL DEFAULT FALSE,
    folder_id INTEGER,
    preview_images TEXT[] NOT NULL DEFAULT '{}',
    sample_images TEXT[] NOT NULL DEFAULT '{}',
    images TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_albums_recommended ON albums(is_recommended);

-- =============================================================================
-- TABLE: album_orders
-- =============================================================================

CREATE TABLE album_orders (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    user_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
    album_id VARCHAR(36) NOT NULL REFERENCES albums(id) ON DELETE RESTRICT,
    images TEXT[] NOT NULL DEFAULT '{}',
    total_images INTEGER NOT NULL CHECK (total_images >= 0),
    sheets INTEGER NOT NULL CHECK (sheets >= 0),
    price_per_sheet DECIMAL(10, 2) NOT NULL CHECK (price_per_sheet >= 0),
    total_price DECIMAL(10, 2) NOT NULL CHECK (total_price >= 0),
    status studio_order_status_type NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_album_orders_user ON album_orders(user_id, created_at DESC);
CREATE INDEX idx_album_orders_album ON album_orders(album_id);
CREATE INDEX idx_album_orders_status ON album_orders(status);

-- =============================================================================
-- TABLE: reviews
-- =============================================================================

CREATE TABLE reviews (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    product_id VARCHAR(36) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_product_user_review UNIQUE (product_id, user_id)
);

CREATE INDEX idx_reviews_product ON reviews(product_id);
CREATE INDEX idx_reviews_user ON reviews(user_id);
```

---

## 3. Referential Action Matrix

| Parent Table | Child Table | Foreign Key Column | On Delete Action | On Update Action | Rationale |
|---|---|---|---|---|---|
| `users` | `orders` | `user_id` | `CASCADE` | `CASCADE` | User deletion purges associated order history (or soft-deleted via status). |
| `products` | `order_items`| `product_id` | `RESTRICT` | `CASCADE` | Prevents deleting a product that has been sold and recorded in past orders. |
| `orders` | `order_items`| `order_id` | `CASCADE` | `CASCADE` | Deleting an order cascades and removes its child line items. |
| `users` | `studio_orders`| `user_id` | `CASCADE` | `CASCADE` | User deletion purges personal studio print jobs. |
| `studio_orders` | `studio_order_files`| `studio_order_id`| `CASCADE`| `CASCADE`| Deleting a studio order purges its uploaded file manifests. |
| `studio_orders` | `studio_order_photos`| `studio_order_id`| `CASCADE`| `CASCADE`| Deleting a studio order purges its photo print specifications. |
| `albums` | `album_orders` | `album_id` | `RESTRICT` | `CASCADE` | Prevents deleting master album specifications that customers have ordered. |
| `users` | `album_orders` | `user_id` | `SET NULL` | `CASCADE` | Preserves custom album manufacturing jobs even if user account closes. |
| `products` | `reviews` | `product_id` | `CASCADE` | `CASCADE` | Deleting a product removes all its reviews. |
| `users` | `reviews` | `user_id` | `CASCADE` | `CASCADE` | Deleting a user removes their posted reviews. |
