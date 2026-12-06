# PharmaPro Backend API — Setup & Postman Testing Guide

## 1. Setup & Run
1. Copy `.env.example` to `.env` and set your MySQL credentials and `JWT_KEY`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Seed default admin (`admin` / `admin123`), sections (`medical` SDG, `cosmetic` USD, `paramedical` SDG), categories, and settings (`usdPrice = 2500`):
   ```bash
   npm run seed
   ```
4. Start the server:
   ```bash
   npm run dev
   ```

## 2. Authentication (Postman)
- `POST /api/auth/login`
  Body: `{ "username": "admin", "password": "admin123" }`
  Returns `{ token, user }` and also sets an `httpOnly` cookie `token`.
  In Postman, you can either rely on cookies OR pass `Authorization: Bearer <token>`.
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/auth/users` (Admin)
- `POST /api/auth/users` (Admin)
- `PUT /api/auth/users/:userId` (Admin)
- `DELETE /api/auth/users/:userId` (Admin)

## 3. Sections & Automatic USD -> SDG Conversion
- `GET /api/sections`
- `POST /api/sections` `{ "name": "cosmetic", "currency": "USD" }`
- `PUT /api/sections/:id` `{ "currency": "USD" }`
- `GET /api/settings`
- `PUT /api/settings` `{ "usdPrice": 2600, "percentage": 20 }`
  - Updating `usdPrice` automatically recalculates `companyPrice` (SDG) and `sellingPrice` (SDG) for all products in `USD` sections.

## 4. Products (`/api/products`)
- `GET /api/products?section=cosmetic&search=nivea&lowStock=true`
- `GET /api/products/barcode/:barcode`
- `GET /api/products/:productId`
- `POST /api/products` (JSON or `multipart/form-data` with `image`)
  - Example (USD section `cosmetic` with `usdPrice = 2500`, `profitPercent = 25`):
    `{ "name": "Nivea Cream", "section": "cosmetic", "companyPrice": 2, "profitPercent": 25, "quantity": 10, "unit": "Tube", "skinType": "All", "volume": "200ml" }`
    -> Automatically stores `companyPriceUsd: 2`, `companyPrice: 5000` SDG, `sellingPrice: 6250` SDG.
- `POST /api/products/bulk` `{ "section": "cosmetic", "items": [...] }`
- `PUT /api/products/:productId`
- `DELETE /api/products/:productId`

## 5. Categories (`/api/categories`)
- `GET /api/categories?section=medical`
- `POST /api/categories`
- `PUT /api/categories/:id`
- `DELETE /api/categories/:id`

## 6. Purchases (`/api/purchases`)
- `GET /api/purchases`
- `GET /api/purchases/:id`
- `POST /api/purchases`
  Body: `{ "supplierName": "Omer", "sectionId": 1, "invoiceNumber": "INV-1001", "paidAmount": 5000, "items": [{ "name": "Panadol", "quantity": 10, "unitCost": 2800, "profitPercent": 20, "unitType": "Box", "expiry": "2027-11-25" }] }`

## 7. Sales / POS (`/api/sales`)
- `GET /api/sales/products`
- `GET /api/sales/invoices`
- `GET /api/sales/invoices/:id`
- `POST /api/sales/invoices`
  Body: `{ "saleType": "cash", "discount": 0, "items": [{ "productId": 1, "quantity": 2 }] }`

## 8. Accounts / Supplier Debts (`/api/accounts`)
- `GET /api/accounts/suppliers`
- `GET /api/accounts/suppliers/:id`
- `POST /api/accounts/suppliers`
- `POST /api/accounts/suppliers/:id/pay` `{ "amount": 2000, "note": "Partial payment" }`

## 9. Shifts (`/api/shifts`)
- `GET /api/shifts?from=2026-01-01&to=2026-12-31`
- `GET /api/shifts/current`
- `POST /api/shifts/start` `{ "openingCash": 10000 }`
- `POST /api/shifts/end` `{ "closingCash": 45000 }`

## 10. Reports & Dashboard
- `GET /api/reports/sales?period=month` (`week`, `month`, `year`, or `from` & `to`)
- `GET /api/reports/top-products`
- `GET /api/reports/purchases`
- `GET /api/dashboard/summary`
- `GET /api/dashboard/today-profits`
- `GET /api/dashboard/top-sales`
- `GET /api/dashboard/expired`
- `GET /api/dashboard/low-stock`
