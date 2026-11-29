# 03 - FRONTEND ARCHITECTURE & COMPONENT AUDIT

**Project:** StudioNest — Frontend Application  
**Audit Author:** Principal Software Architect & Migration Specialist  
**Date:** November 2026  
**Status:** Complete Architectural Inspection & TypeScript Redesign  

---

## 1. Current Frontend Architecture Analysis

The StudioNest frontend is a single-page application (SPA) created with Create React App (react-scripts 5.0.1) using React 18, React Router v6, Redux Toolkit, and React Context. It provides retail shopping interfaces, an administrative back-office, multi-step printing customization studios, and an AI chat assistant.

### 1.1 Tooling & Build Configuration

- **Framework & Runtime:** React `18.2.0`, React DOM `18.2.0`.
- **Build Harness:** `react-scripts 5.0.1` (Create React App 5).
- **Styling:** Vanilla CSS with custom property definitions (`:root` variables) imported per-page or globally (`global.css`, `studio.css`, `product.css`, `albumCreation.css`, `cart.css`, `auth.css`, `navbar.css`, `Chatbot.css`).
- **Proxy Configuration:** `"proxy": "http://localhost:5000"` in `frontend/package.json`. In development mode, relative fetches (e.g. `/api/products`) are forwarded to the local backend.
- **CRA TypeScript Compatibility Evaluation:**
  - Create React App 5 has **built-in, native support for TypeScript**.
  - Adding TypeScript requires: `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/jest`.
  - When CRA starts and detects a `tsconfig.json`, it automatically configures Babel and Webpack for TypeScript.
  - **Migration Recommendation:** Do **NOT** migrate from CRA to Vite simultaneously with the JavaScript-to-TypeScript migration. Keeping CRA 5 as the build system isolates language migration from bundler migration, reducing risk to zero. Vite can be evaluated as an independent future optimization.

### 1.2 State Management Architecture

The application utilizes two distinct global state layers alongside component-level React state:

```
+-----------------------------------------------------------------------------+
|                               FRONTEND STATE LAYERS                         |
+-----------------------------------------------------------------------------+
| 1. Redux Toolkit Store (`src/redux/store.js`)                               |
|    - Slice: `cartSlice.js`                                                  |
|    - State: `cartItems` array                                               |
|    - Actions: `addToCart`, `removeFromCart`, `clearCart`                    |
|    - Persistence: Synchronized with `localStorage.getItem('cartItems')`      |
+-----------------------------------------------------------------------------+
| 2. React Context API (`src/context/AuthContext.jsx`)                        |
|    - Context: `AuthContext`                                                 |
|    - State: `user` object (`_id`, `name`, `email`, `role`, `token`)          |
|    - Actions: `login(userData)`, `logout()`                                 |
|    - Persistence: Synchronized with `localStorage.getItem('userInfo')`       |
+-----------------------------------------------------------------------------+
| 3. Local Component State (`useState`, `useRef`, `useMemo`)                  |
|    - Form inputs, file uploads, live calculators, modal states              |
+-----------------------------------------------------------------------------+
```

---

## 2. Comprehensive Component-by-Component Inventory

### 2.1 Core Pages & Views

| Component | File Path | Props | State | Context / Redux | API Calls | Child Components |
|---|---|---|---|---|---|---|
| **App** | `src/App.jsx` | None | None | None | None | `Navbar`, `Footer`, all routed page components |
| **Home** | `src/pages/Home.jsx` | None | `products`, `loading` | None | `GET /api/products` | `ProductCard`, `Chatbot`, `Link` |
| **Shop** | `src/pages/Shop.jsx` | None | `products`, `loading`, `search` | None | `GET /api/products` | `ProductCard` |
| **ProductDetail** | `src/pages/ProductDetail.jsx` | None | `product`, `loading` | `useDispatch` (`addToCart`) | `GET /api/products/:id` | `Link` |
| **Cart** | `src/pages/Cart.jsx` | None | None | `useSelector` (`cartItems`), `useDispatch` (`removeFromCart`, `addToCart`) | None | `Link` |
| **Checkout** | `src/pages/Checkout.jsx` | None | `address`, `showQR`, `orderData`, `processing` | `AuthContext` (`user`), `useSelector` (`cartItems`), `useDispatch` (`clearCart`) | `POST /api/payment/order`, `POST /api/payment/complete/:id`, `POST /api/orders` | None |
| **OrderSuccess** | `src/pages/OrderSuccess.jsx` | None | None | None | None | `Link` |
| **Login** | `src/pages/Login.jsx` | None | `email`, `password` | `AuthContext` (`login`) | `POST /api/auth/login` | `Link` |
| **Register** | `src/pages/Register.jsx` | None | `name`, `email`, `password` | `AuthContext` (`login`) | `POST /api/auth/register` | `Link` |
| **Profile** | `src/pages/Profile.jsx` | None | `orders`, `documentOrders`, `loading` | `AuthContext` (`user`, `logout`) | `GET /api/orders/myorders`, `GET /api/orders/document` | `Link` |
| **About** | `src/pages/About.jsx` | None | None | None | None | None |
| **Disclaimer** | `src/pages/Disclaimer.jsx` | None | None | None | None | None |
| **ReturnPolicy** | `src/pages/ReturnPolicy.jsx` | None | None | None | None | None |
| **Studio** | `src/pages/Studio.jsx` | None | None | None | None | Uses `servicesData.js` |

### 2.2 Service Hub & Studio Pages

| Component | File Path | Props | State | Context / Redux | API Calls | Status & Behavior |
|---|---|---|---|---|---|---|
| **DocumentService** | `src/pages/services/DocumentService.jsx` | None | None | None | None | Functional router hub for Notes, Photocopy, and PhotoPrinting. |
| **PhotoAlbumService** | `src/pages/services/PhotoAlbumService.jsx` | None | None | None | None | Functional hub for AlbumCreation. Digital Restoration click is unrouted. |
| **EventPrintingService** | `src/pages/services/EventPrintingService.jsx` | None | None | None | None | Incomplete: subservice buttons execute only `console.log`. |
| **GiftPrintingService** | `src/pages/services/GiftPrintingService.jsx` | None | None | None | None | Incomplete: subservice buttons execute only `console.log`. |
| **NotesPrinting** | `src/pages/studio/document/NotesPrinting.jsx` | None | `files`, `uploadedFiles`, `printType`, `totalPages`, `totalPrice`, `uploading`, `orderPlaced` | `AuthContext` (`user`) | `POST http://localhost:5000/api/upload/calculate-pages`, `POST http://localhost:5000/api/orders/document` | Functional. Has hardcoded localhost URLs. |
| **Photocopy** | `src/pages/studio/document/Photocopy.jsx` | None | `files`, `uploadedFiles`, `quantity`, `printType`, `totalPages`, `totalPrice`, `orderPlaced`, `uploading` | `AuthContext` (`user`) | `POST http://localhost:5000/api/upload/calculate-pages`, `POST http://localhost:5000/api/orders/document` | Functional. Has hardcoded localhost URLs. |
| **PhotoPrinting** | `src/pages/studio/document/PhotoPrinting.jsx` | None | `sections`, `uploading`, `orderPlaced`, `errors` | `AuthContext` (`user`) | `POST http://localhost:5000/api/orders/document` | Highly complex (672 lines): multi-section upload, combo matrices. Has hardcoded localhost URL. |
| **AlbumCreation** | `src/pages/studio/Photo and Album Service/AlbumCreation.jsx` | None | `albums`, `selectedAlbum`, `uploadedFiles`, `submitting`, `error`, `orderResult`, `previewModal` | None | `POST /api/order` | Highly complex (560 lines): image carousel, sheet calculations. Does NOT upload images or persist orders in DB. |
| **DigitalRestoration** | `src/pages/studio/Photo and Album Service/DigitalRestoration.jsx` | None | None | None | None | **STUB**: 181-byte placeholder, unrouted. |
| **BannerPoster** | `src/pages/studio/Custom Design and Event Printing/BannerPoster.jsx` | None | None | None | None | **EMPTY**: 0-byte file, unrouted. |
| **EventMaterials** | `src/pages/studio/Custom Design and Event Printing/EventMaterials.jsx` | None | None | None | None | **STUB**: 169-byte placeholder, unrouted. |
| **InvitationCard** | `src/pages/studio/Custom Design and Event Printing/InvitationCard.jsx` | None | None | None | None | **STUB**: 171-byte placeholder, unrouted. |
| **CustomMugs** | `src/pages/studio/Custom Gift Printing/CustomMugs.jsx` | None | None | None | None | **STUB**: 165-byte placeholder, unrouted. |
| **TShirtPrinting** | `src/pages/studio/Custom Gift Printing/TShirtPrinting.jsx` | None | None | None | None | **STUB**: 169-byte placeholder, unrouted. |

### 2.3 Administrative Back-Office Pages

| Component | File Path | Props | State | Context / Redux | API Calls | Guard / Security |
|---|---|---|---|---|---|---|
| **AdminDashboard** | `src/admin/AdminDashboard.jsx` | None | `stats` | `AuthContext` (`user`) | `GET /api/analytics` | Redirects to `/` if `!user || user.role !== 'admin'`. |
| **AdminOrders** | `src/admin/AdminOrders.jsx` | None | `orders`, `documentOrders` | `AuthContext` (`user`) | `GET /api/orders`, `GET /api/orders/document/admin`, `PUT /api/orders/:id/status`, `PUT /api/orders/document/:id/status` | Admin protected via backend Bearer token. |
| **AdminProducts** | `src/admin/AdminProducts.jsx` | None | `products` | `AuthContext` (`user`) | `GET /api/products`, `DELETE /api/products/:id` | Admin protected via backend Bearer token. |
| **AdminUsers** | `src/admin/AdminUsers.jsx` | None | `users` | `AuthContext` (`user`) | `GET /api/auth/users` | Admin protected via backend Bearer token. |
| **AddProduct** | `src/admin/AddProduct.jsx` | None | `formData`, `image`, `loading` | `AuthContext` (`user`) | `POST /api/products` (Multipart FormData) | Guard redirects to `/` if not admin. |
| **EditProduct** | `src/admin/EditProduct.jsx` | None | `formData`, `image`, `loading` | `AuthContext` (`user`) | `GET /api/products/:id`, `PUT /api/products/:id` (Multipart FormData) | Guarded via useParams and auth token. |

### 2.4 Shared UI Components & Services

| Component | File Path | Purpose |
|---|---|---|
| **Navbar** | `src/components/Navbar.jsx` | Global navigation bar; shows cart counter and dynamic auth links (Login/Profile/Admin). |
| **Footer** | `src/components/Footer.jsx` | Global footer with static links to policies, studio, and shop. |
| **ProductCard** | `src/components/ProductCard.jsx` | Card displaying product image, name, price, and link to details. |
| **Chatbot** | `src/components/Chatbot.jsx` | Floating Gemini AI chat widget on Home page; calls `http://localhost:5000/api/chat/chat`. |
| **servicesData** | `src/data/servicesData.js` | Static catalog of studio categories, subservices, and icons. |
| **categoryService** | `src/services/categoryService.js` | **ORPHANED**: Unused service attempting to fetch `/api/categories`. |

---

## 3. Frontend-Backend Integration Gaps

1. **Hardcoded Origin Breakdown:**
   ```javascript
   // NotesPrinting.jsx, Photocopy.jsx, PhotoPrinting.jsx, Chatbot.jsx
   fetch('http://localhost:5000/api/...')
   ```
   This breaks whenever the application is accessed from another network IP, production domain, or port. All API calls must use an abstracted API service with relative paths or environment variables.
2. **Missing Album Order History:**
   - In `Profile.jsx`, the user dashboard queries `/api/orders/myorders` (retail) and `/api/orders/document` (studio). It **never queries `/api/album-orders`**. Album orders are invisible to the user after placement.
   - In `AdminOrders.jsx`, the admin views retail and document orders, but `/api/album-orders/admin/all` is **never queried**. Album orders are invisible to administrators.
3. **Album Order Placement Illusion:**
   - In `AlbumCreation.jsx`, the order submit action calls `/api/order` which only returns a price calculation. No order document is created in MongoDB, and the user's uploaded images are lost upon page reload.
4. **Unrouted Custom Printing Subservices:**
   - `BannerPoster.jsx`, `EventMaterials.jsx`, `InvitationCard.jsx`, `CustomMugs.jsx`, `TShirtPrinting.jsx`, and `DigitalRestoration.jsx` exist in the repository but have no `<Route>` entries in `App.jsx` and cannot be accessed.

---

## 4. Professional Target TypeScript Frontend Architecture

The target architecture organizes the frontend into clean, maintainable, domain-driven feature modules while preserving CRA compatibility:

```
frontend/
├── src/
│   ├── assets/                     # Static images, logos, icons
│   │
│   ├── components/                 # Reusable cross-feature UI components
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Spinner.tsx
│   │   │   └── Alert.tsx
│   │   └── layout/
│   │       ├── Navbar.tsx
│   │       ├── Footer.tsx
│   │       └── PageLayout.tsx
│   │
│   ├── context/                    # Strongly typed React Contexts
│   │   └── AuthContext.tsx         # AuthProvider & useAuth hook
│   │
│   ├── features/                   # Domain-driven feature modules
│   │   ├── auth/
│   │   │   ├── pages/Login.tsx
│   │   │   ├── pages/Register.tsx
│   │   │   └── types/auth.types.ts
│   │   │
│   │   ├── products/
│   │   │   ├── components/ProductCard.tsx
│   │   │   ├── pages/Shop.tsx
│   │   │   ├── pages/ProductDetail.tsx
│   │   │   └── types/product.types.ts
│   │   │
│   │   ├── cart/
│   │   │   ├── pages/Cart.tsx
│   │   │   ├── slices/cartSlice.ts
│   │   │   └── types/cart.types.ts
│   │   │
│   │   ├── checkout/
│   │   │   ├── pages/Checkout.tsx
│   │   │   ├── pages/OrderSuccess.tsx
│   │   │   └── types/checkout.types.ts
│   │   │
│   │   ├── profile/
│   │   │   ├── pages/Profile.tsx
│   │   │   └── types/profile.types.ts
│   │   │
│   │   ├── studio/
│   │   │   ├── pages/StudioLanding.tsx
│   │   │   ├── pages/DocumentHub.tsx
│   │   │   ├── pages/PhotoAlbumHub.tsx
│   │   │   ├── pages/EventHub.tsx
│   │   │   ├── pages/GiftHub.tsx
│   │   │   ├── services/
│   │   │   │   ├── NotesPrinting.tsx
│   │   │   │   ├── Photocopy.tsx
│   │   │   │   ├── PhotoPrinting.tsx
│   │   │   │   └── AlbumCreation.tsx
│   │   │   └── types/studio.types.ts
│   │   │
│   │   ├── admin/
│   │   │   ├── pages/AdminDashboard.tsx
│   │   │   ├── pages/AdminOrders.tsx
│   │   │   ├── pages/AdminProducts.tsx
│   │   │   ├── pages/AdminUsers.tsx
│   │   │   ├── pages/AddProduct.tsx
│   │   │   ├── pages/EditProduct.tsx
│   │   │   └── types/admin.types.ts
│   │   │
│   │   └── chat/
│   │       ├── components/Chatbot.tsx
│   │       └── types/chat.types.ts
│   │
│   ├── hooks/                      # Typed Redux & utility hooks
│   │   ├── useAppDispatch.ts       # Typed Redux dispatch
│   │   ├── useAppSelector.ts       # Typed Redux selector
│   │   └── useDebounce.ts
│   │
│   ├── services/                   # Centralized API service layer
│   │   ├── apiClient.ts            # Abstracted fetch/axios client with JWT interceptor
│   │   ├── authApi.ts
│   │   ├── productApi.ts
│   │   ├── orderApi.ts
│   │   ├── studioApi.ts
│   │   └── chatApi.ts
│   │
│   ├── styles/                     # Existing & refactored CSS stylesheets
│   │
│   ├── types/                      # Global & ambient type definitions
│   │   ├── api.types.ts
│   │   └── domain.types.ts
│   │
│   ├── App.tsx                     # Main router configuration
│   ├── index.tsx                   # React 18 bootstrap
│   └── react-app-env.d.ts          # CRA type definitions
│
├── tsconfig.json                   # Strict TypeScript compiler configuration
└── package.json
```

---

## 5. Component Migration Strategy & Best Practices

1. **Typed Redux Store:**
   ```typescript
   export type RootState = ReturnType<typeof store.getState>;
   export type AppDispatch = typeof store.dispatch;
   export const useAppDispatch: () => AppDispatch = useDispatch;
   export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
   ```
2. **Abstracted API Client:** Eliminate all inline `fetch()` calls. Create a single `apiClient.ts` that automatically handles:
   - Base URL configuration (`process.env.REACT_APP_API_URL || ''`)
   - Automatic insertion of `Authorization: Bearer ${token}` from Redux/Context
   - Standardized error parsing and response typing
3. **Form State Validation:** Replace loose input objects with typed interfaces for forms (e.g. `IAddressForm`, `IProductForm`, `ILoginForm`).
4. **Prop Types:** Replace untyped function arguments with explicit component interfaces:
   ```typescript
   interface ProductCardProps {
     product: IProduct;
   }
   export const ProductCard: React.FC<ProductCardProps> = ({ product }) => { ... };
   ```
