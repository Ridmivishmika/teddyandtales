# 🧸 Teddy & Tales - Fullstack Next.js + MongoDB E-Commerce Platform

A complete, unified fullstack e-commerce web application built entirely with **Next.js 14 (App Router)** and **MongoDB (Mongoose)**.

---

## ✨ Features

- **Storefront & Catalog**:
  - Live product showcase with category filtering, search, pricing ranges, and sorting.
  - Interactive product detail modal and dedicated product page (`/products/[id]`).
  - Customer review and 5-star rating system.
  - Responsive mobile drawer cart & slide-out navigation.

- **Unified Backend API (Next.js App Router)**:
  - **Auth API** (`/api/auth`): Register, login, and JWT-authenticated profile endpoints.
  - **Products API** (`/api/products`): Full CRUD, image management, filtering, and stock deduction.
  - **Categories API** (`/api/categories`): Dynamic categories with image badges.
  - **Orders API** (`/api/orders`): Seamless checkout, guest & authenticated orders, automatic tracking codes.
  - **Tracking API** (`/api/orders/track/[code]`): Real-time customer order tracking.
  - **Admin Dashboard API** (`/api/admin/dashboard`): Sales metrics, order summaries, and low-stock alerts.
  - **Payments API** (`/api/payments/stripe`): Stripe Checkout integration with verification.
  - **Upload API** (`/api/upload`): Image uploads via Cloudinary or local base64 fallback.
  - **Seed API** (`/api/seed`): One-click database initializer.

- **Admin Portal (`/admin`)**:
  - Manage products, categories, stock levels, variants, and order statuses.
  - Update shipping carrier, tracking numbers, and view business analytics.

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Your MongoDB Connection
Open `.env.local` and paste your MongoDB connection string:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/teddyandtales?retryWrites=true&w=majority
```

### 3. Initialize & Seed Database
You can seed default categories, demo products, and an admin user:
```bash
npm run seed
```
*(Or navigate to `http://localhost:3000/api/seed` in your browser)*

Default Admin Login:
- **Email:** `admin@teddyandtales.com`
- **Password:** `Admin123!`

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the storefront!

---

## 📦 Production Build
```bash
npm run build
npm start
```
