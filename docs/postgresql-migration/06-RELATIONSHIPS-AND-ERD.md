# 06 - RELATIONSHIP ARCHITECTURE & MERMAID ER DIAGRAM

**Document ID:** SN-PG-06  
**Project:** StudioNest  
**Diagram Notation:** Crow's Foot Entity-Relationship Notation  

---

## 1. Complete Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ orders : "places (1:N)"
    users ||--o{ studio_orders : "submits (1:N)"
    users ||--o{ album_orders : "customizes (1:N)"
    users ||--o{ reviews : "writes (1:N)"

    categories ||--o{ products : "classifies (1:N)"

    products ||--o{ order_items : "included_in (1:N)"
    products ||--o{ reviews : "receives (1:N)"

    orders ||--|{ order_items : "contains (1:N)"

    studio_orders ||--o{ studio_order_files : "has_uploaded (1:N)"
    studio_orders ||--o{ studio_order_photos : "specifies (1:N)"

    albums ||--o{ album_orders : "ordered_as (1:N)"

    users {
        string id PK
        string name
        string email UK
        string password
        role_type role
        datetime created_at
        datetime updated_at
    }

    categories {
        string id PK
        string name UK
        string slug UK
        string description
        datetime created_at
        datetime updated_at
    }

    products {
        string id PK
        string name
        string description
        decimal price
        string category
        string category_id FK
        int stock
        string image_url
        decimal ratings
        int num_reviews
        datetime created_at
        datetime updated_at
    }

    orders {
        string id PK
        string user_id FK
        decimal total_amount
        order_status_type status
        string payment_id
        string shipping_full_name
        string shipping_street
        string shipping_city
        string shipping_postal_code
        string shipping_country
        datetime created_at
        datetime updated_at
    }

    order_items {
        string id PK
        string order_id FK
        string product_id FK
        int qty
        decimal price
        datetime created_at
    }

    studio_orders {
        string id PK
        string user_id FK
        studio_service_type service_type
        print_type print_type
        int total_pages
        int quantity
        lamination_type lamination_type
        decimal total_price
        studio_order_status_type status
        datetime order_date_time
        datetime created_at
        datetime updated_at
    }

    studio_order_files {
        string id PK
        string studio_order_id FK
        string original_name
        string filename
        string path
        bigint size
        string mimetype
        int pages
        string pdf_url
        string image_url
        string public_id
        datetime created_at
    }

    studio_order_photos {
        string id PK
        string studio_order_id FK
        string size
        string combo
        int quantity
        decimal price
        string file_name
        datetime created_at
    }

    albums {
        string id PK
        string name
        string type
        string album_type
        string description
        int images_per_sheet
        decimal price_per_sheet
        boolean is_recommended
        int folder_id
        string_array preview_images
        string_array sample_images
        string_array images
        datetime created_at
        datetime updated_at
    }

    album_orders {
        string id PK
        string user_id FK
        string album_id FK
        string_array images
        int total_images
        int sheets
        decimal price_per_sheet
        decimal total_price
        studio_order_status_type status
        datetime created_at
        datetime updated_at
    }

    reviews {
        string id PK
        string product_id FK
        string user_id FK
        string name
        int rating
        string comment
        datetime created_at
        datetime updated_at
    }
```

---

## 2. Cardinality & Dependency Analysis

### 2.1 User Centric Relationships (1:N)
- **`users` ➔ `orders` (1:N):**
  A registered customer may place zero, one, or multiple retail product orders. Each retail order belongs to exactly one registered user (`user_id NOT NULL`).
- **`users` ➔ `studio_orders` (1:N):**
  A customer can request multiple document printing, photocopying, lamination, or photo jobs. Each job requires authentication.
- **`users` ➔ `album_orders` (1:N Optional):**
  Customers can order custom photo albums. Guest ordering or administrative generation is supported via `user_id NULLABLE` (`ON DELETE SET NULL`).
- **`users` ➔ `reviews` (1:N):**
  A customer can write reviews for purchased merchandise. Enforced via unique composite constraint `(product_id, user_id)` to prevent review spamming.

### 2.2 Order & Line-Item Composition (1:N Composite)
- **`orders` ➔ `order_items` (1:N Mandatory):**
  A retail order must have at least one line item. When an order is deleted, all child line items cascade-delete (`ON DELETE CASCADE`).
- **`products` ➔ `order_items` (1:N Restrictive):**
  Products are referenced by line items. Deleting a product that is referenced in historical order items is prohibited (`ON DELETE RESTRICT`) to preserve accounting and tax audit trails.

### 2.3 Studio Order Composition (1:N Composite)
- **`studio_orders` ➔ `studio_order_files` (1:N):**
  A document order (e.g. notes printing) contains 1 or more uploaded PDF files. When the studio job is purged, associated file records cascade-delete (`ON DELETE CASCADE`).
- **`studio_orders` ➔ `studio_order_photos` (1:N):**
  A photo printing order contains 1 or more photo size/combo line items with quantities and snapshot prices.
