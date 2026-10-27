# Navale Fruits & Vegetables — Full-Stack Website (React + Tailwind CSS + Node.js + MySQL)

A full-stack storefront and admin dashboard for **Navale Fruits & Vegetables (Ulwe, Navi Mumbai)**.
Preserves the exact original storefront UI and WhatsApp Cash-on-Delivery checkout flow while adding:
- **5 Category Filters** under *Shop what you love.* (`Fruits`, `Vegetables`, `Grains`, `Rice`, `Amrut Bakery`, plus `All products`)
- **MySQL Database** (`navaleFruits`) with automatic table creation and initial product seeding
- **Admin Panel (`/admin`)** to:
  - **Add, Edit, and Delete** products
  - **Add, Replace, and Delete** product images (supports both **file upload** from your computer/phone and **image URL**)
  - **Toggle Product Availability** (`Available` vs `Unavailable / Out of Stock`)

---

## Project Structure

- `backend/` — Node.js + Express + MySQL2 + Multer API server
  - `server.js` — REST API endpoints (`/api/products`, `/api/admin/login`, image uploads & deletion)
  - `db.js` — MySQL database connection pool, auto-schema initialization, and initial 12-product seed
  - `.env` — Database credentials (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) and `ADMIN_PASSWORD`
- `frontend/` — React 18 + Vite + Tailwind CSS + React Router application
  - `src/pages/Storefront.jsx` — Exact customer storefront UI with 5 category filters, search, cart drawer, and WhatsApp checkout
  - `src/pages/AdminPanel.jsx` — Admin panel (`/admin`) for full product, availability, and image management

---

## Running the Project

### 1. Start the Backend Server (Port 5000)
```bash
cd backend
npm install
npm start
```

### 2. Start the React Frontend (Port 5173)
```bash
cd frontend
npm install
npm run dev
```

- **Customer Storefront**: `http://localhost:5173/`
- **Admin Panel**: `http://localhost:5173/admin` (Default password: `navale123`, configurable in `backend/.env`)
