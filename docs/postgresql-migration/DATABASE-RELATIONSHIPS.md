# StudioNest — Database Entity Relationships & Integrity Design

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    users ||--o{ orders : places
    users ||--o{ studio_orders : submits
    users ||--o{ album_orders : commissions
    users ||--o{ reviews : writes

    categories ||--o{ products : classifies

    products ||--o{ order_items : "referenced in"
    products ||--o{ reviews : receives

    orders ||--|{ order_items : contains

    studio_orders ||--o{ studio_order_files : attaches
    studio_orders ||--o{ studio_order_photos : includes

    albums ||--o{ album_orders : "ordered as"

    users {
        string id PK
        string name
        string email UK
        string password
        enum role
        datetime created_at
        datetime updated_at
    }

    categories {
        string id PK
        string name UK
        string slug UK
        string description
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
    }

    orders {
        string id PK
        string user_id FK
        decimal total_amount
        enum status
        string payment_id
        string shipping_full_name
        string shipping_street
        string shipping_city
        string shipping_postal_code
        string shipping_country
    }

    order_items {
        string id PK
        string order_id FK
        string product_id FK
        int qty
        decimal price
    }

    studio_orders {
        string id PK
        string user_id FK
        enum service_type
        enum print_type
        int total_pages
        int quantity
        enum lamination_type
        decimal total_price
        enum status
        datetime order_date_time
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
    }

    studio_order_photos {
        string id PK
        string studio_order_id FK
        string size
        string combo
        int quantity
        decimal price
        string file_name
    }

    albums {
        string id PK
        string name
        string album_type
        int images_per_sheet
        decimal price_per_sheet
        int folder_id
        string_array preview_images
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
        enum status
    }

    reviews {
        string id PK
        string user_id FK
        string product_id FK
        int rating
        string comment
    }
```

---

## 2. Foreign Key & Referential Actions Matrix

| Child Table | Foreign Key Column | Target Table | Target Column | `onDelete` Action | `onUpdate` Action | Business Rationale |
|---|---|---|---|---|---|---|
| `products` | `category_id` | `categories` | `id` | `SetNull` | `Cascade` | Deleting a product category does not destroy products; products become uncategorized. |
| `orders` | `user_id` | `users` | `id` | `Restrict` | `Cascade` | **Critical:** Financial records and completed transactions must never be deleted when a user is deactivated. |
| `order_items` | `order_id` | `orders` | `id` | `Cascade` | `Cascade` | Order line items belong exclusively to their parent order. |
| `order_items` | `product_id` | `products` | `id` | `Restrict` | `Cascade` | Products that were purchased in historical orders cannot be hard-deleted, protecting order line item integrity. |
| `studio_orders` | `user_id` | `users` | `id` | `Restrict` | `Cascade` | Prevents losing studio order production logs. |
| `studio_order_files` | `studio_order_id`| `studio_orders` | `id` | `Cascade` | `Cascade` | Files uploaded for a studio job are bound to that order lifecycle. |
| `studio_order_photos`| `studio_order_id`| `studio_orders` | `id` | `Cascade` | `Cascade` | Photo print items belong to the studio job. |
| `album_orders` | `user_id` | `users` | `id` | `Restrict` | `Cascade` | Album print orders are financial transactions preserved against user deletion. |
| `album_orders` | `album_id` | `albums` | `id` | `Restrict` | `Cascade` | Custom album types tied to active or historical orders cannot be hard-deleted. |
| `reviews` | `user_id` | `users` | `id` | `Restrict` | `Cascade` | User reviews preserved for audit or marked inactive. |
| `reviews` | `product_id` | `products` | `id` | `Cascade` | `Cascade` | Product reviews are deleted if the product itself is purged. |

---

## 3. Unique Constraints & Composite Keys

1. **`users.email`**: `UNIQUE` constraint guarantees single account per email address.
2. **`categories.name` & `categories.slug`**: `UNIQUE` constraint prevents duplicate taxonomy entries and guarantees unique URLs.
3. **`reviews(user_id, product_id)`**: `UNIQUE` composite constraint enforces that each user can submit at most one verified review per product.
