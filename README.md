# Full-Stack E-Commerce Website

React + Vite + Tailwind frontend · Node/Express REST API · Prisma ORM · MySQL.
Orders are placed on the site and shared via **WhatsApp Click-to-Chat**; there is **no payment gateway**.
The admin contacts the customer to agree payment.

---------------------------------------------------------------------

## 1. Setup (about 10 minutes)

**You need:** Node.js 18+ (20 recommended) and MySQL 8 (or MariaDB 10.6+) running locally.

### Step 1 – Create the database
```sql
CREATE DATABASE ecommerce CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Step 2 – Backend
```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
Open `backend/.env` and set:
- `DATABASE_URL` – your MySQL user, password and database name
- `JWT_SECRET` – generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` – your first admin login (password: 10+ characters)

Then create the tables and the admin account:
```bash
npx prisma migrate dev --name init   # creates tables (also generates the Prisma client)
npm run db:seed                      # creates roles, the admin user and default settings
npm run dev                          # API on http://localhost:5000
```

### Step 3 – Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev                          # website on http://localhost:5173
```

### Step 4 – First use
1. Open **http://localhost:5173/admin/login** and sign in with the admin email/password from `.env`.
2. **Website settings** → set business name, phone, address and your **WhatsApp number** (digits with country code, e.g. `919876543210`). Upload a logo and hero image.
3. **Categories** → create some. **Products** → add products and tick one or more categories.
4. In a private window register as a customer and place a test order.

Password-reset links are printed in the **backend terminal** (no email provider is configured yet).

---------------------------------------------------------------------

## 2. Architecture

```
Browser (React)  ──/api/*──►  Express API  ──Prisma──►  MySQL
     │                           │
     └──/uploads/*───────────────┘  (images saved in backend/uploads)
```
- The Vite dev server proxies `/api` and `/uploads` to port 5000, so the browser talks to **one origin** and cookies work without CORS problems.
- The browser never holds the login token in JavaScript: it lives in an **HTTP-only cookie**.
- All prices, stock checks and permissions are decided **on the server**.

### Folder structure
```
backend/
  prisma/            schema.prisma, seed.js
  src/
    config/          env + Prisma client
    middleware/      auth (login + roles), csrf, rate limits, uploads, errors
    validators/      zod schemas (server-side validation)
    controllers/     auth, catalog (public), customer, admin
    services/        orderService (transactions), invoiceService (PDF), settingsService
    routes/          every URL in one readable file
    utils/           helpers, mailer
frontend/src/
  components/        Navbar, Footer, ProductCard, ui.jsx (Loader, Pagination, …), forms
  context/           Auth, Cart, Settings, Toast
  hooks/             useFetch, useAddToCart
  layouts/           Public, Account, Admin
  pages/             public pages, account/*, admin/*
  services/api.js    Axios + CSRF handling
  utils/             money/date helpers, WhatsApp message builder, invoice download
```

---------------------------------------------------------------------

## 3. Database design (see `backend/prisma/schema.prisma`)

| Table | Purpose |
|---|---|
| Role, User | Roles `ADMIN` / `CUSTOMER`. Add `MANAGER` etc. later by inserting a role – no schema change. |
| Address | A user has many addresses (cascade delete with user). |
| Category, Product | Catalogue. |
| **ProductCategory** | Join table → **many-to-many** (a product in many categories, a category with many products). |
| ProductImage | Many images per product (ordered). |
| Cart, CartItem | **One cart per user** (`userId` unique); one row per product (`cartId+productId` unique). |
| Order, OrderItem | Order header + lines. |
| OrderStatusLog | Timeline of status changes. |
| Invoice | One slip/invoice record per order. |
| Review | One per customer per product; only allowed after a DELIVERED order. |
| WebsiteSetting | Key/value store for homepage text, contact info, policies. |
| PasswordResetToken | Hashed, expiring, single-use reset tokens. |

**How history is protected**
- `OrderItem` stores `productName` and `unitPrice` as a **snapshot**. Editing a product never changes old orders.
- Deleting a product sets `OrderItem.productId = NULL` (`onDelete: SetNull`); the snapshot stays.
- `Order → User` is `onDelete: Restrict` – customers are **deactivated, not deleted**, so orders can never vanish.
- `Order` also stores a text snapshot of name, phone, email and delivery address.
- Deleting a category only removes the link rows; products remain.

---------------------------------------------------------------------

## 4. How checkout works (server side, one DB transaction)
1. Customer clicks **Place order** (the browser sends an `idempotencyKey`, so a double-click returns the same order).
2. Server loads the cart from the DB and re-reads **current prices and stock** (nothing price-related is trusted from the browser).
3. Stock is reduced with an atomic `UPDATE … WHERE stock >= qty`; if any line fails, the whole transaction rolls back.
4. Order number (`ORD-YYYYMMDD-XXXXXX`), order items, invoice record and status log are created; the cart is emptied.
5. Confirmation page shows **Share order on WhatsApp** (prefilled message) and a **separate** **Download invoice** button.

> WhatsApp Click-to-Chat can only prefill text. It **cannot attach the PDF**; the page tells customers to attach the downloaded invoice manually. `frontend/src/utils/whatsapp.js` is isolated so the WhatsApp Business API can replace it later.

Cancelling an order (by the customer while PENDING, or by the admin before delivery) returns stock to inventory.
Delivered and cancelled orders are final. Payment is only marked **PAID** when the admin explicitly confirms it.

The PDF is an **order confirmation slip**, clearly labelled as payment pending and *not* a GST tax invoice. Add your GSTIN and edit the footer note under *Website settings* once verified.

---------------------------------------------------------------------

## 5. Security summary
| Area | What is implemented |
|---|---|
| Passwords | bcrypt (cost 12); min 8 chars with letter + number; timing-safe login |
| Sessions | JWT in **HTTP-only, SameSite=Lax cookie** (`Secure` in production), 7-day expiry; deactivated users are locked out immediately |
| CSRF | Double-submit token (`X-CSRF-Token` header vs cookie) on every POST/PUT/PATCH/DELETE |
| RBAC | `requireRole('ADMIN')` on every `/api/admin/*` route; `requireRole('CUSTOMER')` on `/api/me/*`; there is **no** admin registration endpoint; admins log in at a separate endpoint |
| Data isolation | Every customer query filters by `req.user.id`; another customer's order returns **404** |
| Validation | Zod on all inputs; `<` `>` stripped; Prisma parameterised queries (no SQL injection) |
| Rate limiting | 10 failed auth attempts / 15 min / IP; 600 API requests / 15 min / IP |
| Uploads | JPG/PNG/WebP only, 5 MB max, random file names, magic-byte check |
| Headers / CORS | Helmet; CORS limited to `CLIENT_URL` |
| Errors | Safe JSON messages, no stack traces in production |
| Secrets | `.env` only (git-ignored); app refuses to start without a strong `JWT_SECRET` |

---------------------------------------------------------------------

## 6. Test checklist

**Customer:** register → log in → browse/search/filter → product page → add to cart → change quantity → checkout (add address) → place order → download invoice → WhatsApp button → My orders → order details → cancel a PENDING order.

**Admin:** `/admin/login` → create category → add product in **2+ categories** with images → edit price/stock → toggle active → view customers → view order → change status → mark paid → download invoice → edit website settings.

**Security (try these):**
- Visit `/admin` while logged out → redirected to admin login.
- Log in as a customer, open `/admin` → redirected away; `GET /api/admin/dashboard` → **403**.
- As customer A request `/api/me/orders/<B's id>` → **404**.
- Add more than the available stock → error; out-of-stock product → button disabled.
- Wrong password 11 times → rate-limited.
- Send a POST without the `X-CSRF-Token` header → **403**.
- Upload a `.exe` renamed to `.jpg` → rejected.

---------------------------------------------------------------------

## 7. Business decisions to confirm
1. **Delivery charges** – currently `total = subtotal`; the admin agrees delivery charges with the customer. Tell me if you want a flat/area-based fee in the system.
2. **GST** – the slip is not a tax invoice. Confirm GSTIN, HSN codes and tax rates, then the invoice can be extended.
3. **Email** – password reset links are logged to the console. Choose an email provider (SMTP, Resend, SES…) before launch; plug it into `backend/src/utils/mailer.js`.
4. **Reviews** – only verified buyers (DELIVERED orders) can review; reviews appear immediately (no moderation).
5. **Currency / region** – ₹ and India defaults are used for addresses.

## 8. Going live
- Set `NODE_ENV=production`, `CLIENT_URL=https://yourdomain`, a strong `JWT_SECRET`, and use `npx prisma migrate deploy`.
- Build the frontend (`npm run build`) and serve `frontend/dist` from the same domain as the API (e.g. Nginx proxying `/api` and `/uploads`). The cookies are SameSite=Lax, so keep both on the **same site**.
- Use HTTPS, back up MySQL and `backend/uploads`, and run the API with a process manager such as PM2.

## 9. Not included (by design for v1)
Online payments, automatic WhatsApp notifications, coupons, wishlist, variants, advanced analytics. The schema and code are structured so these can be added later (e.g. `PaymentStatus`, the `Role` table, the isolated WhatsApp util).

## 10. Status
All five areas of the brief are implemented. The frontend builds successfully, every backend file passes a syntax check, and the PDF generator was tested separately. This package was assembled in an environment **without MySQL access**, so the first `prisma migrate dev` and the checklist above are your first real end-to-end run. Send me any error message and I will fix it.
