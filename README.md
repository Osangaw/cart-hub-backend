# CartHub Backend API

RESTful API powering the **CartHub** multi-vendor e-commerce marketplace—handling role-based authentication (`user`, `seller`, `admin`), vendor storefront management, product catalogs, unified shopping carts, Paystack payment verification, and per-vendor order fulfillment.

⚙️ **Live Base URL:** [https://e-commerce-backend-r8j1.onrender.com](https://e-commerce-backend-r8j1.onrender.com)  
🌐 **Frontend Client:** [https://cart-hub-virid.vercel.app](https://cart-hub-virid.vercel.app)  
📦 **Frontend Repo:** [https://github.com/Osangaw/Cart-Hub](https://github.com/Osangaw/Cart-Hub)

---

## Core Capabilities

* **Role-Based Access Control (JWT):** Supports `user` (shopper), `seller` (vendor storefront), and `admin` roles with middleware-enforced ownership checks.
* **Vendor Storefront API:** Allows users to register as sellers or upgrade their accounts (`POST /api/become-seller`), exposes public vendor storefronts, and provides an admin seller directory (`GET /api/sellers`).
* **Product & Media Management:** Multi-image product creation/updates with Cloudinary/Multer integration and vendor-scoped catalog filtering.
* **Per-Item Multi-Vendor Order Fulfillment:** Orders link individual line items to their respective `seller` ObjectId, allowing each vendor to advance their own item status sequentially (`ordered` → `packed` → `shipped` → `delivered`) with automatic inventory restocking on cancellation.
* **Paystack Integration:** Server-side transaction verification and order confirmation emails.

---

## Tech Stack

* **Runtime & Framework:** Node.js, Express.js
* **Database:** MongoDB & Mongoose
* **Authentication & Security:** JSON Web Tokens (`jsonwebtoken`), `bcrypt`
* **Payments & Media:** Paystack API, Cloudinary / Multer, Nodemailer
* **Deployment:** Render

---

## Key API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/signup` | Public | Register a new shopper or seller account |
| `POST` | `/api/signin` | Public | Authenticate user and issue JWT |
| `POST` | `/api/become-seller` | Authenticated | Upgrade a buyer account to a seller storefront |
| `GET` | `/api/sellers` | Admin | List all registered seller storefronts with metrics |
| `GET` | `/api/product/getProducts` | Public | Retrieve all marketplace products (supports seller filtering) |
| `POST` | `/api/product/create` | Seller / Admin | Create a new product listing |
| `POST` | `/api/user/cart/addtocart` | Authenticated | Add or update items in the user's cart |
| `POST` | `/api/addOrder` | Authenticated | Place a new multi-vendor order |
| `GET` | `/api/seller/orders` | Seller | Retrieve orders containing the authenticated seller's items |
| `POST` | `/api/order/update` | Seller / Admin | Advance order or vendor item fulfillment status |

---

## Local Setup

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/Osangaw/cart-hub-backend.git](https://github.com/Osangaw/cart-hub-backend.git)
   cd cart-hub-backend
