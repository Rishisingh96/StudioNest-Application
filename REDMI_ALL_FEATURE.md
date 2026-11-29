# StudioNest - Complete Feature Documentation

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [E-commerce Features](#e-commerce-features)
3. [Printing & Studio Services](#printing--studio-services)
4. [Photo Album Services](#photo-album-services)
5. [Authentication & Authorization](#authentication--authorization)
6. [Admin Features](#admin-features)
7. [Payment Integration](#payment-integration)
8. [AI Chat Integration](#ai-chat-integration)
9. [File Upload & Storage](#file-upload--storage)
10. [Email Notifications](#email-notifications)
11. [API Routes Reference](#api-routes-reference)

---

## 🌟 Project Overview

**StudioNest** is a comprehensive full-stack MERN application that combines traditional e-commerce functionality with specialized printing and studio services. The platform serves as a multi-service solution for:

- **E-commerce**: Product sales, shopping cart, order management
- **Document Services**: Notes printing, photocopying, lamination
- **Photo Services**: Photo printing, album creation, event printing
- **Gift Services**: Custom gift printing
- **AI Integration**: Intelligent customer support via Google Gemini

### Tech Stack
- **Frontend**: React.js (CRA), Redux Toolkit, React Router
- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Payment**: Razorpay + QR Code based payments
- **Cloud Storage**: Cloudinary for images
- **AI**: Google Gemini 1.5 Flash
- **Email**: Nodemailer

---

## 🛒 E-commerce Features

### 1. Product Management

#### Feature Overview
Complete CRUD operations for product management with image upload capabilities using Cloudinary integration.

#### Data Model (Product Schema)
```javascript
{
  name: String (required),
  description: String (required),
  price: Number (required),
  category: String (required),
  stock: Number (required),
  imageUrl: String (required),
  ratings: Number (default: 0),
  numReviews: Number (default: 0),
  timestamps: true
}
```

#### API Routes

**GET /api/products**
- **Description**: Retrieve all products
- **Access**: Public
- **Response**: Array of product objects

**GET /api/products/:id**
- **Description**: Get single product by ID
- **Access**: Public
- **Response**: Single product object

**POST /api/products**
- **Description**: Create new product
- **Access**: Admin only (protected)
- **Request Body**: Product details + image file
- **Middleware**: Multer for image upload, Cloudinary integration
- **Response**: Created product object

**PUT /api/products/:id**
- **Description**: Update existing product
- **Access**: Admin only (protected)
- **Request Body**: Updated product details + optional image file
- **Response**: Updated product object

**DELETE /api/products/:id**
- **Description**: Delete product
- **Access**: Admin only (protected)
- **Response**: Success message

#### Working Flow
1. Admin accesses product management dashboard
2. Uploads product image (stored on Cloudinary)
3. Fills product details (name, description, price, category, stock)
4. Product is saved to MongoDB with Cloudinary image URL
5. Product becomes available in shop for users

---

### 2. Shopping Cart

#### Feature Overview
Client-side shopping cart managed via Redux Toolkit for state management. Cart persists in local storage.

#### Cart Features
- Add products to cart
- Update quantities
- Remove items from cart
- Calculate total price
- Persist cart state across sessions

#### Data Structure
```javascript
{
  cartItems: [
    {
      _id: String,
      name: String,
      price: Number,
      quantity: Number,
      imageUrl: String
    }
  ],
  itemsPrice: Number,
  shippingPrice: Number,
  totalPrice: Number
}
```

#### Working Flow
1. User browses products in shop
2. Clicks "Add to Cart" on product
3. Product added to Redux cart state
4. Cart automatically saved to localStorage
5. User can view cart, update quantities, or remove items
6. Cart totals calculated automatically

---

### 3. Order Management

#### Feature Overview
Complete order lifecycle management from creation to delivery status tracking.

#### Data Model (Order Schema)
```javascript
{
  userId: ObjectId (ref: User),
  items: [
    {
      productId: ObjectId (ref: Product),
      qty: Number,
      price: Number
    }
  ],
  totalAmount: Number,
  address: {
    fullName: String,
    street: String,
    city: String,
    postalCode: String,
    country: String
  },
  paymentId: String,
  status: String (enum: ['Pending', 'Shipped', 'Delivered']),
  timestamps: true
}
```

#### API Routes

**POST /api/orders**
- **Description**: Create new order
- **Access**: Protected (authenticated users)
- **Request Body**: 
  ```javascript
  {
    items: Array,
    totalAmount: Number,
    address: Object,
    paymentId: String
  }
  ```
- **Response**: Created order object
- **Additional**: Sends order confirmation email

**GET /api/orders/myorders**
- **Description**: Get current user's orders
- **Access**: Protected
- **Response**: Array of user's orders

**GET /api/orders**
- **Description**: Get all orders (admin)
- **Access**: Admin only
- **Response**: Array of all orders with user details

**PUT /api/orders/:id/status**
- **Description**: Update order status
- **Access**: Admin only
- **Request Body**: `{ status: String }`
- **Response**: Updated order object

#### Working Flow
1. User proceeds to checkout from cart
2. Fills shipping address details
3. Completes payment process
4. Order created in database with user ID, items, and payment ID
5. Order confirmation email sent to user
6. Admin can view all orders and update status
7. User can track their order status in profile

---

## 🖨️ Printing & Studio Services

### 1. Document Services

#### Feature Overview
Comprehensive document printing services including notes printing, photocopying, and lamination.

#### Service Types

**A. Notes Printing**
- Upload PDF/Document files
- Calculate total pages automatically
- Choose print type (B&W or Color)
- Price calculation based on pages and print type

**B. Photocopy**
- Specify quantity
- Choose print type (B&W or Color)
- Simple quantity-based pricing

**C. Lamination**
- Choose lamination type (Glossy or Matte)
- Specify quantity
- Price based on lamination type and quantity

**D. Photo Printing**
- Upload photos with specifications
- Choose photo size
- Combo pricing options
- Quantity-based pricing

#### Data Model (DocumentOrder Schema)
```javascript
{
  userId: ObjectId (ref: User),
  serviceType: String (enum: ['notes-printing', 'photocopy', 'lamination', 'photo-printing']),
  printType: String (enum: ['bw', 'color']),
  totalPages: Number,
  quantity: Number,
  laminationType: String (enum: ['glossy', 'matte']),
  totalPrice: Number,
  files: [
    {
      originalName: String,
      filename: String,
      path: String,
      size: Number,
      mimetype: String,
      pages: Number,
      pdfUrl: String,
      imageUrl: String
    }
  ],
  photos: [
    {
      size: String,
      combo: String,
      quantity: Number,
      price: Number,
      fileName: String
    }
  ],
  status: String (enum: ['pending', 'processing', 'completed', 'cancelled']),
  timestamps: true
}
```

#### API Routes

**POST /api/upload/calculate-pages**
- **Description**: Upload files and calculate pages
- **Access**: Public (no auth required for calculation)
- **Request**: Multi-part form data with files
- **Middleware**: Multer for multiple file upload
- **Response**: Page count and file details

**POST /api/orders/document**
- **Description**: Create document service order
- **Access**: Protected
- **Request Body**: Service details based on service type
- **Response**: Created order object

**GET /api/orders/document**
- **Description**: Get user's document orders
- **Access**: Protected
- **Response**: Array of user's document orders

**GET /api/orders/document/admin**
- **Description**: Get all document orders (admin)
- **Access**: Admin only
- **Response**: Array of all document orders

**GET /api/orders/document/:id**
- **Description**: Get single document order
- **Access**: Protected
- **Response**: Single order object

**PUT /api/orders/document/:id/status**
- **Description**: Update order status
- **Access**: Admin only
- **Request Body**: `{ status: String }`
- **Response**: Updated order object

#### Working Flow (Notes Printing)
1. User selects "Notes Printing" service
2. Uploads PDF/document files
3. System automatically calculates total pages using pdf-parse
4. User selects print type (B&W or Color)
5. Price calculated based on pages × print type rate
6. User completes payment
7. Order created with file details and specifications
8. Admin processes order and updates status

#### Working Flow (Photo Printing)
1. User selects "Photo Printing" service
2. Uploads photos with size specifications
3. Selects combo options if available
4. Specifies quantity for each photo
5. Price calculated based on size, combo, and quantity
6. Order created with photo details
7. Admin processes printing order

---

### 2. Event Printing Services

#### Feature Overview
Specialized printing services for events including banners, posters, invitations, and promotional materials.

#### Features
- Multiple event printing categories
- Size customization
- Quantity-based pricing
- File upload for custom designs
- Order tracking

#### API Routes
Uses document order infrastructure with custom service types.

#### Working Flow
1. User selects event printing service
2. Chooses event type (wedding, birthday, corporate, etc.)
3. Uploads design files or provides specifications
4. Selects size and quantity
5. Price calculated based on specifications
6. Order created and processed

---

### 3. Gift Printing Services

#### Feature Overview
Custom gift printing including mugs, t-shirts, keychains, and personalized items.

#### Features
- Multiple gift categories
- Image upload for customization
- Size and color options
- Quantity pricing
- Order management

#### Working Flow
1. User selects gift item category
2. Uploads custom image/design
3. Selects size, color, and quantity
4. Price calculated based on item and customization
5. Order created and processed

---

## 📸 Photo Album Services

### 1. Album Types & Configuration

#### Feature Overview
Multiple album types with different specifications and pricing structures.

#### Album Types Available

**A. Karizma Album**
- Images per sheet: 3
- Price per sheet: ₹100
- Premium quality album

**B. Normal Photo Album**
- Images per sheet: 6
- Price per sheet: ₹40
- Standard photo album

**C. Digital Photo Album**
- Images per sheet: 4
- Price per sheet: ₹70
- Digital print album

**D. Matte Album**
- Images per sheet: 4
- Price per sheet: ₹80
- Matte finish album

**E. Glossy Album**
- Images per sheet: 4
- Price per sheet: ₹75
- Glossy finish album

**F. Canvera Album**
- Images per sheet: 3
- Price per sheet: ₹120
- Premium Canvera album

**G. Flush Mount Album**
- Images per sheet: 2
- Price per sheet: ₹150
- High-end flush mount album

**H. Mini Album**
- Images per sheet: Varies
- Price per sheet: Varies
- Compact pocket-sized album

#### Data Model (Album Schema)
```javascript
{
  name: String,
  type: String,
  description: String,
  imagesPerSheet: Number,
  pricePerSheet: Number,
  isRecommended: Boolean (default: false),
  sampleImages: [String],
  timestamps: true
}
```

#### API Routes

**GET /api/albums**
- **Description**: Get all available albums
- **Access**: Public
- **Response**: Array of album configurations

**GET /api/albums/:id**
- **Description**: Get specific album by ID
- **Access**: Public
- **Response**: Single album object

**POST /api/albums/calculate**
- **Description**: Calculate price for album
- **Access**: Public
- **Request Body**: 
  ```javascript
  {
    albumId: String,
    totalImages: Number
  }
  ```
- **Response**: 
  ```javascript
  {
    albumName: String,
    totalImages: Number,
    imagesPerSheet: Number,
    sheets: Number,
    pricePerSheet: Number,
    totalPrice: Number
  }
  ```

**POST /api/albums**
- **Description**: Create new album type (admin)
- **Access**: Admin only
- **Request Body**: Album configuration
- **Response**: Created album object

**PUT /api/albums/:id**
- **Description**: Update album configuration
- **Access**: Admin only
- **Response**: Updated album object

**DELETE /api/albums/:id**
- **Description**: Delete album type
- **Access**: Admin only
- **Response**: Success message

#### Working Flow
1. User browses available album types
2. Views sample images for each album type
3. Selects desired album type
4. Specifies total number of images
5. System calculates required sheets and total price
6. User proceeds to upload images and place order

---

### 2. Album Image Upload

#### Feature Overview
Bulk image upload system for album creation with support for up to 1000 images.

#### API Routes

**POST /api/album-images/upload**
- **Description**: Upload multiple album images
- **Access**: Protected
- **Request**: Multi-part form data with images array
- **Middleware**: Multer with custom storage
- **Limits**: 5MB per file, max 1000 files
- **File Types**: JPEG, JPG, PNG, WebP
- **Response**: 
  ```javascript
  {
    message: String,
    success: Boolean,
    data: {
      totalImages: Number,
      uploadedFiles: [
        {
          filename: String,
          originalName: String,
          path: String,
          size: Number,
          mimetype: String,
          url: String
        }
      ]
    }
  }
  ```

**GET /api/album-images**
- **Description**: Get uploaded album images
- **Access**: Protected
- **Response**: Array of uploaded images with metadata

**DELETE /api/album-images/:filename**
- **Description**: Delete specific uploaded image
- **Access**: Protected
- **Response**: Success message

#### Working Flow
1. User selects album type
2. Uploads multiple images (up to 1000)
3. Images stored in `uploads/album-images/` directory
4. Each image gets unique filename with timestamp
5. User can view uploaded images
6. User can delete specific images if needed
7. Final image list used for album order creation

---

### 3. Album Order Management

#### Feature Overview
Complete album order system with automatic price calculation and order tracking.

#### Data Model (AlbumOrder Schema)
```javascript
{
  albumId: ObjectId (ref: Album),
  userId: ObjectId (ref: User),
  images: [String],
  totalImages: Number,
  sheets: Number,
  pricePerSheet: Number,
  totalPrice: Number,
  timestamps: true
}
```

#### API Routes

**POST /api/album-orders**
- **Description**: Create album order
- **Access**: Protected
- **Request Body**: 
  ```javascript
  {
    albumId: String,
    images: [String]
  }
  ```
- **Response**: Created album order with populated album details

**GET /api/album-orders**
- **Description**: Get user's album orders
- **Access**: Protected
- **Response**: Array of user's album orders

**GET /api/album-orders/:id**
- **Description**: Get specific album order
- **Access**: Protected
- **Response**: Single album order with album details

**PUT /api/album-orders/:id**
- **Description**: Update album order
- **Access**: Protected
- **Request Body**: Updated order details
- **Response**: Updated album order

**DELETE /api/album-orders/:id**
- **Description**: Delete album order
- **Access**: Protected
- **Response**: Success message

**GET /api/album-orders/admin/all**
- **Description**: Get all album orders (admin)
- **Access**: Admin only
- **Response**: Array of all album orders with user details

#### Working Flow
1. User uploads images for album
2. Selects album type
3. System calculates sheets and price automatically
4. User confirms order
5. Album order created with image URLs and calculations
6. Admin can view all album orders
7. Order processed and delivered

---

### 4. JSON-based Album Orders

#### Feature Overview
Alternative album order creation using JSON data instead of file uploads.

#### API Routes

**POST /api/album-json/calculate-json**
- **Description**: Calculate price with JSON image data
- **Access**: Public
- **Request Body**: 
  ```javascript
  {
    albumId: String,
    images: [String]
  }
  ```
- **Response**: Price calculation details

**POST /api/album-json/create-json**
- **Description**: Create album order with JSON images
- **Access**: Protected
- **Request Body**: Album details with image URLs
- **Response**: Created album order

#### Working Flow
1. User provides image URLs in JSON format
2. System validates and calculates price
3. Order created using provided image URLs
4. Useful for images already hosted elsewhere

---

## 🔐 Authentication & Authorization

### Feature Overview
JWT-based authentication system with role-based access control (user/admin).

### Data Model (User Schema)
```javascript
{
  name: String (required),
  email: String (required, unique),
  password: String (required, hashed),
  role: String (enum: ['user', 'admin'], default: 'user'),
  timestamps: true
}
```

### API Routes

**POST /api/auth/register**
- **Description**: Register new user
- **Access**: Public
- **Request Body**: 
  ```javascript
  {
    name: String,
    email: String,
    password: String
  }
  ```
- **Response**: 
  ```javascript
  {
    _id: String,
    name: String,
    email: String,
    role: String,
    token: String (JWT)
  }
  ```
- **Additional**: Sends welcome email with OTP

**POST /api/auth/login**
- **Description**: Login user
- **Access**: Public
- **Request Body**: 
  ```javascript
  {
    email: String,
    password: String
  }
  ```
- **Response**: User object with JWT token

**GET /api/auth/users**
- **Description**: Get all users (admin)
- **Access**: Admin only
- **Response**: Array of users (without passwords)

### Middleware

**authMiddleware (protect)**
- Validates JWT token from Authorization header
- Attaches user object to request
- Protects routes from unauthorized access

**adminMiddleware**
- Checks if user has admin role
- Protects admin-only routes
- Used in combination with authMiddleware

### Working Flow

**Registration**
1. User provides name, email, password
2. System checks if email already exists
3. Password hashed using bcryptjs (salt rounds: 10)
4. User created in database
5. JWT token generated (expires in 30 days)
6. Welcome email sent with OTP
7. Token returned to client

**Login**
1. User provides email and password
2. System finds user by email
3. Password compared using bcryptjs
4. If valid, JWT token generated
5. User object and token returned
6. Client stores token for subsequent requests

**Protected Routes**
1. Client includes JWT token in Authorization header
2. Middleware validates token
3. User extracted from token
4. Request proceeds if valid
5. 401 error if invalid or missing

---

## 👨‍💼 Admin Features

### 1. Admin Dashboard

#### Feature Overview
Centralized admin interface for managing all aspects of the platform.

#### Features
- Overview statistics
- Quick access to all admin functions
- User management
- Product management
- Order management
- Analytics and reports

#### API Routes

**GET /api/analytics**
- **Description**: Get admin statistics
- **Access**: Admin only
- **Response**: 
  ```javascript
  {
    totalUsers: Number,
    totalOrders: Number,
    totalProducts: Number,
    totalRevenue: Number,
    recentOrders: Array,
    recentUsers: Array
  }
  ```

#### Working Flow
1. Admin logs in with admin credentials
2. Dashboard displays key metrics
3. Quick navigation to management sections
4. Real-time statistics from database

---

### 2. Product Management (Admin)

#### Features
- Add new products
- Edit existing products
- Delete products
- View all products
- Upload product images

#### API Routes
(See Product Management section)

#### Working Flow
1. Admin accesses product management
2. Views list of all products
3. Can add, edit, or delete products
4. Image uploads handled via Cloudinary
5. Changes reflected immediately in shop

---

### 3. Order Management (Admin)

#### Features
- View all orders
- Update order status
- View order details
- Filter orders by status
- User information with orders

#### API Routes
(See Order Management section)

#### Working Flow
1. Admin views all orders
2. Can filter by status
3. Updates order status (Pending → Shipped → Delivered)
4. Users can track status changes
5. Complete order history maintained

---

### 4. User Management (Admin)

#### Features
- View all users
- View user details
- Manage user roles
- User activity tracking

#### API Routes

**GET /api/auth/users**
- **Description**: Get all users
- **Access**: Admin only
- **Response**: Array of users (without passwords)

#### Working Flow
1. Admin views user list
2. Can see user registration details
3. Monitor user activity
4. Manage user roles if needed

---

### 5. Album Management (Admin)

#### Features
- Create new album types
- Edit album configurations
- Delete album types
- Set recommended albums
- Manage sample images

#### API Routes
(See Album Types section)

#### Working Flow
1. Admin manages album catalog
2. Can add new album types
3. Update pricing and specifications
4. Set featured/recommended albums
5. Changes reflected in album selection

---

## 💳 Payment Integration

### Feature Overview
Dual payment system supporting both Razorpay integration and QR code-based UPI payments.

### Payment Methods

**A. Razorpay Integration**
- Standard Razorpay checkout
- Order creation and verification
- Payment completion handling
- Order ID tracking

**B. QR Code UPI Payments**
- QR code generation for UPI payments
- Payment verification simulation
- Order completion after payment
- Mobile-friendly payment option

### API Routes

**POST /api/payment/order**
- **Description**: Create payment order
- **Access**: Public
- **Request Body**: 
  ```javascript
  {
    amount: Number
  }
  ```
- **Response**: 
  ```javascript
  {
    id: String (order ID),
    amount: Number,
    currency: String,
    qr_code_url: String,
    status: String,
    created_at: String
  }
  ```

**POST /api/payment/verify**
- **Description**: Verify payment
- **Access**: Public
- **Request Body**: 
  ```javascript
  {
    orderId: String,
    amount: Number
  }
  ```
- **Response**: 
  ```javascript
  {
    message: String,
    payment_id: String,
    order_id: String,
    status: String,
    amount: Number,
    paid_at: String
  }
  ```

**POST /api/payment/complete/:orderId**
- **Description**: Complete payment after QR scan
- **Access**: Public
- **Response**: Payment completion confirmation

### Working Flow (QR Code Payment)
1. User proceeds to checkout
2. System generates unique order ID
3. QR code URL generated with UPI details
4. QR code displayed to user
5. User scans QR code with UPI app
6. Payment completed
7. System verifies payment
8. Order created with payment ID
9. User redirected to success page

### Working Flow (Razorpay)
1. User selects Razorpay payment
2. Razorpay order created
3. Razorpay checkout opened
4. User completes payment
5. Payment verified with Razorpay
6. Order created with payment details
7. User redirected to success page

---

## 🤖 AI Chat Integration

### Feature Overview
Intelligent customer support powered by Google Gemini 1.5 Flash AI model.

### Features
- Natural language processing
- Context-aware responses
- StudioNest-specific assistance
- Real-time chat interface

### API Routes

**POST /api/chat/chat**
- **Description**: Send message to AI
- **Access**: Public
- **Request Body**: 
  ```javascript
  {
    message: String
  }
  ```
- **Response**: 
  ```javascript
  {
    reply: String (AI response)
  }
  ```

### Working Flow
1. User opens chat interface
2. Types question or message
3. Message sent to backend
4. Custom prompt constructed with StudioNest context
5. Google Gemini processes request
6. AI response generated
7. Response sent back to client
8. Displayed in chat interface

### AI Configuration
- **Model**: Gemini 1.5 Flash
- **Context**: StudioNest marketplace assistant
- **Capabilities**: Product recommendations, pricing help, general assistance

---

## 📁 File Upload & Storage

### Feature Overview
Comprehensive file upload system supporting multiple file types and use cases.

### Upload Types

**A. Product Images**
- Single file upload
- Stored on Cloudinary
- Used for product catalog
- Automatic optimization

**B. Album Images**
- Bulk upload (up to 1000 files)
- Stored in local `uploads/album-images/` directory
- Supported formats: JPEG, JPG, PNG, WebP
- File size limit: 5MB per file
- Unique filename generation

**C. Document Files**
- Multiple file upload
- PDF parsing for page count
- Stored in local uploads directory
- Used for document services

### Middleware Configuration

**Product Upload**
```javascript
multer({
  dest: 'uploads/',
  single file upload
})
```

**Album Images Upload**
```javascript
multer({
  storage: diskStorage,
  limits: {
    fileSize: 5MB,
    files: 1000
  },
  fileFilter: image types only
})
```

**Document Upload**
```javascript
multer({
  multiple file upload,
  PDF processing
})
```

### Working Flow
1. User selects files for upload
2. Files validated (type, size)
3. Unique filenames generated
4. Files stored in designated location
5. File metadata saved to database
6. URLs/paths returned to client
7. Files accessible via static routes

---

## 📧 Email Notifications

### Feature Overview
Automated email system for user communication using Nodemailer.

### Email Types

**A. Welcome Email**
- Sent on user registration
- Contains user's name
- Includes verification OTP
- Professional welcome message

**B. Order Confirmation**
- Sent on successful order placement
- Contains order ID
- Includes order details
- Shipping address information
- Total amount paid

### Email Configuration
- **Service**: Nodemailer
- **Templates**: HTML email templates
- **Content**: Dynamic based on context

### Working Flow
1. Trigger event (registration, order)
2. Email content constructed
3. HTML template populated
4. Email sent via Nodemailer
5. User receives notification
6. Error handling for failed deliveries

---

## 📡 API Routes Reference

### Complete API Endpoint List

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/users` - Get all users (admin)

#### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get single product
- `POST /api/products` - Create product (admin)
- `PUT /api/products/:id` - Update product (admin)
- `DELETE /api/products/:id` - Delete product (admin)

#### Orders
- `POST /api/orders` - Create order
- `GET /api/orders/myorders` - Get user's orders
- `GET /api/orders` - Get all orders (admin)
- `PUT /api/orders/:id/status` - Update order status (admin)

#### Payments
- `POST /api/payment/order` - Create payment order
- `POST /api/payment/verify` - Verify payment
- `POST /api/payment/complete/:orderId` - Complete payment

#### Albums
- `GET /api/albums` - Get all albums
- `GET /api/albums/:id` - Get single album
- `POST /api/albums/calculate` - Calculate album price
- `POST /api/albums` - Create album (admin)
- `PUT /api/albums/:id` - Update album (admin)
- `DELETE /api/albums/:id` - Delete album (admin)

#### Album Orders
- `POST /api/album-orders` - Create album order
- `GET /api/album-orders` - Get user's album orders
- `GET /api/album-orders/:id` - Get single album order
- `PUT /api/album-orders/:id` - Update album order
- `DELETE /api/album-orders/:id` - Delete album order
- `GET /api/album-orders/admin/all` - Get all album orders (admin)

#### Album Images
- `POST /api/album-images/upload` - Upload album images
- `GET /api/album-images` - Get uploaded images
- `DELETE /api/album-images/:filename` - Delete image

#### Album JSON
- `POST /api/album-json/calculate-json` - Calculate price with JSON
- `POST /api/album-json/create-json` - Create order with JSON

#### Document Orders
- `POST /api/upload/calculate-pages` - Calculate pages from upload
- `POST /api/orders/document` - Create document order
- `GET /api/orders/document` - Get user's document orders
- `GET /api/orders/document/admin` - Get all document orders (admin)
- `GET /api/orders/document/:id` - Get single document order
- `PUT /api/orders/document/:id/status` - Update status (admin)

#### Analytics
- `GET /api/analytics` - Get admin statistics

#### Chat
- `POST /api/chat/chat` - Chat with AI

#### Static Files
- `GET /uploads/*` - Serve uploaded files

---

## 🎯 Frontend Routes

### Public Routes
- `/` - Home page
- `/shop` - Product shop
- `/product/:id` - Product details
- `/about` - About page
- `/disclaimer` - Disclaimer
- `/return` - Return policy

### Authentication Routes
- `/login` - Login page
- `/register` - Registration page

### User Routes
- `/cart` - Shopping cart
- `/checkout` - Checkout page
- `/profile` - User profile
- `/ordersuccess` - Order success

### Studio Routes
- `/studio` - Studio main page
- `/studio/document` - Document services
- `/studio/document/notes-printing` - Notes printing
- `/studio/document/photocopy` - Photocopy service
- `/studio/document/photo-printing` - Photo printing
- `/studio/photo-album` - Photo album services
- `/studio/photo-album/album-creation` - Album creation
- `/studio/event-printing` - Event printing
- `/studio/gift-printing` - Gift printing

### Admin Routes
- `/admin` - Admin dashboard
- `/admin/add-product` - Add product
- `/admin/products` - Manage products
- `/admin/edit-product/:id` - Edit product
- `/admin/orders` - Manage orders
- `/admin/users` - Manage users

---

## 🔧 Configuration & Environment

### Backend Environment Variables
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/StudioNest
JWT_SECRET=super_secret_key
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
FRONTEND_URL=http://localhost:3000
```

### Frontend Configuration
- **Proxy**: `http://localhost:5000`
- **Port**: 3000
- **Build**: React Scripts (CRA)

---

## 🚀 Deployment

### Development
```bash
# Install dependencies
npm install

# Seed database
npm run seed

# Start development servers
npm run dev
```

### Production
```bash
# Build for production
npm run build

# Start production server
npm start
```

### Render Deployment
- Single-node deployment
- Backend serves static frontend
- Environment variables configured
- Automatic build process

---

## 📊 Database Models Summary

### User
- Authentication and authorization
- Role-based access (user/admin)
- Order association

### Product
- E-commerce product catalog
- Image storage via Cloudinary
- Category and stock management

### Order
- E-commerce order management
- Payment tracking
- Status workflow

### Album
- Photo album configurations
- Pricing and specifications
- Sample images

### AlbumOrder
- Album order management
- Image tracking
- Price calculations

### DocumentOrder
- Document service orders
- File management
- Service type handling

### Studio
- Studio service orders
- Multi-service support
- Status tracking

---

## 🎨 Frontend Components

### Main Components
- **Navbar** - Navigation and user menu
- **Footer** - Site information and links
- **Home** - Landing page
- **Shop** - Product listing
- **ProductDetail** - Individual product view
- **Cart** - Shopping cart management
- **Checkout** - Order checkout process
- **Profile** - User profile and orders

### Admin Components
- **AdminDashboard** - Admin overview
- **AddProduct** - Product creation
- **AdminProducts** - Product management
- **EditProduct** - Product editing
- **AdminOrders** - Order management
- **AdminUsers** - User management

### Studio Components
- **Studio** - Studio main page
- **DocumentService** - Document services overview
- **NotesPrinting** - Notes printing service
- **Photocopy** - Photocopy service
- **PhotoPrinting** - Photo printing service
- **PhotoAlbumService** - Photo album services
- **AlbumCreation** - Album creation interface
- **EventPrintingService** - Event printing
- **GiftPrintingService** - Gift printing

---

## 🔒 Security Features

### Authentication
- JWT token-based authentication
- Password hashing with bcryptjs
- Token expiration (30 days)
- Protected routes middleware

### Authorization
- Role-based access control
- Admin-only routes
- User-specific data access

### File Upload Security
- File type validation
- File size limits
- Malicious file filtering
- Secure filename generation

### API Security
- CORS configuration
- Request size limits
- Input validation
- Error handling

---

## 📈 Analytics & Reporting

### Admin Statistics
- Total users count
- Total orders count
- Total products count
- Total revenue
- Recent orders
- Recent users

### Data Tracking
- Order creation timestamps
- User registration dates
- Order status changes
- Payment tracking

---

## 🎯 Key Features Summary

### E-commerce
✅ Product management with image upload
✅ Shopping cart with Redux state
✅ Order management and tracking
✅ Payment integration (Razorpay + QR)
✅ User profiles and order history

### Printing Services
✅ Notes printing with PDF upload
✅ Photocopy services
✅ Lamination services
✅ Photo printing with size options
✅ Event printing services
✅ Gift printing services

### Photo Albums
✅ Multiple album types (8+ configurations)
✅ Bulk image upload (1000 images)
✅ Automatic price calculation
✅ Album order management
✅ JSON-based order creation

### Admin Features
✅ Admin dashboard with analytics
✅ Product management (CRUD)
✅ Order management and status updates
✅ User management
✅ Album configuration management

### Additional Features
✅ AI chat integration (Google Gemini)
✅ Email notifications
✅ File upload and storage
✅ JWT authentication
✅ Role-based authorization
✅ Responsive design

---

## 📝 Notes

### Default Admin Credentials
- **Email**: admin@StudioNest.com
- **Password**: password123

### Database Seeding
Run `npm run seed` to populate database with:
- Sample products
- Admin user
- Album configurations

### Image Storage
- Product images: Cloudinary
- Album images: Local storage (`uploads/album-images/`)
- Document files: Local storage

### Payment Modes
- Razorpay (production-ready)
- QR Code UPI (simulation mode)

---

## 🛠️ Technical Implementation Details

### State Management
- **Cart**: Redux Toolkit
- **Auth**: Context API + localStorage
- **User Data**: Context API

### API Communication
- **HTTP Client**: Axios/Fetch
- **Base URL**: Configured via proxy
- **Error Handling**: Global error interceptors

### File Handling
- **Upload**: Multer middleware
- **Storage**: Cloudinary + Local
- **Validation**: File type and size checks

### Database Operations
- **ORM**: Mongoose
- **Validation**: Schema validation
- **Relationships**: References and population

---

## 📞 Support & Contact

For issues or questions about the platform:
- Email: support@studionest.com
- AI Chat: Available in-app

---

## 📄 License

This project is proprietary and confidential.

---

*Last Updated: July 2026*
*Version: 1.0.0*
*Author: Shivansh Vasu*
