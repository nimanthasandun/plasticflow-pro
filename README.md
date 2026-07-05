# 🏭 PlasticFlow Pro: Enterprise ERP & MES

**PlasticFlow Pro** is an industrial-grade Enterprise Resource Planning (ERP) and Manufacturing Execution System (MES) designed specifically for plastic injection molding and extrusion manufacturing operations. 

It manages the entire lifecycle of plastics production—from raw polymer and packing material inventory tracking to machine and mold cycle times, maintenance, operator shifts, scrap recycling, point of sale (POS) billing, and business partner ledger accounting.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons, Recharts |
| **Backend** | Node.js, Express.js, JWT (JSON Web Tokens), CORS, Body-Parser |
| **Database** | MySQL (5.7+ / 8.0+) |
| **Dependencies** | `mysql2` (Connection Pool & Promises), `bcryptjs` (Password hashing) |

---

## 📂 Project Directory Structure

```
plasticflow-pro/
├── backend/                       # Node.js + Express.js API Server
│   ├── config/                    # DB connection pool (db.js)
│   ├── controllers/               # Business logic controllers (14 controllers)
│   ├── middleware/                # Auth verification & role authorization
│   ├── migrations/                # Database SQL schemas & execution script
│   ├── routes/                    # REST API route mappings (13 route files)
│   ├── scripts/                   # Seeds or utilities scripts
│   ├── .env                       # Environment configuration
│   ├── server.js                  # Express application entry point
│   └── package.json
├── frontend/                      # React SPA (Vite + TypeScript)
│   ├── public/                    # Static assets
│   ├── src/
│   │   ├── components/            # Reusable UI components & layouts
│   │   ├── contexts/              # Auth & Theme context providers
│   │   ├── hooks/                 # Custom React hooks
│   │   ├── lib/                   # Utility libraries (cn, api client)
│   │   ├── pages/                 # Full screen view components (20 pages)
│   │   ├── App.tsx                # Client-side router & App structure
│   │   ├── main.tsx               # App mounting point
│   │   └── index.css              # Global styles (Tailwind variables)
│   ├── package.json
│   ├── tailwind.config.ts
│   └── tsconfig.json
└── SYSTEM_REPORT_DOCUMENTATION.md # Detailed 15-module system report
```

---

## 🗄️ Database Architecture

PlasticFlow Pro features a fully relational, highly indexed **22-table MySQL schema** designed to handle concurrency and preserve strict referential integrity.

```mermaid
erDiagram
    users ||--o{ business_partners : "created_by"
    users ||--o{ materials : "created_by"
    users ||--o{ machines : "created_by"
    users ||--o{ molds : "created_by"
    users ||--o{ operators : "created_by"
    users ||--o{ production_jobs : "created_by"
    users ||--o{ sales : "created_by"
    
    materials ||--o{ material_transactions : "tracks IN/OUT"
    business_partners ||--o{ material_transactions : "purchases"
    
    machines ||--o{ production_jobs : "allocates"
    molds ||--o{ production_jobs : "allocates"
    operators ||--o{ production_jobs : "assigns"
    
    finished_products ||--o{ production_jobs : "increases stock"
    finished_products ||--o{ sale_items : "sold via"
    
    sales ||--o{ sale_items : "contains"
    business_partners ||--o{ sales : "billed to (customer)"
    
    sales ||--o{ customer_payments : "repayment logs"
    business_partners ||--o{ supplier_payments : "payment logs"
    business_partners ||--o{ payments : "general ledgers"
    
    finished_products ||--o{ product_assemblies : "assembled"
    product_assemblies ||--o{ product_assembly_components : "uses parts"
    
    materials ||--o{ recycle_records : "reground weight"
    machines ||--o{ maintenance_records : "serviced"
```

### Table Descriptions & Relationships
1. **`users`**: Factory personnel credentials, roles (`admin`, `manager`, `operator`, `user`), and activation states.
2. **`business_partners`**: Ledger accounts for suppliers (Payables) and customers (Receivables).
3. **`materials`**: Inventory definition for polymers, chemicals, masterbatches, and packaging materials.
4. **`material_transactions`**: Logs all material movements (`IN` via purchase, `OUT` via manufacturing consumption).
5. **`machines`**: Registers injection/extrusion lines, capacities, running hours, and operational status.
6. **`molds`**: Tracks mold codes, cavity count, shot weight, cycle times, and lifetime production limits.
7. **`finished_products`**: Catalog of items manufactured, tracking cumulative outputs, sales, and current stocks.
8. **`operators`**: Worker shifts, skill ratings (`trainee` to `expert`), and contact directories.
9. **`production_jobs`**: Job logs documenting targets, shift codes, machine/mold schedules, and yields.
10. **`production_materials`**: Junction mapping exact weights of raw materials consumed by a specific job.
11. **`recycle_records`**: Tracks regrind weights restored to material stocks from defective plastics.
12. **`product_assemblies`**: Wizard tracking assembly of individual parts into sets (e.g. Buckets + Lids + Handles).
13. **`product_assembly_components`**: Part inventory deducted to support product assemblies.
14. **`packing_costs`**: General ledger tracking packaging material expenditures.
15. **`packing_cost_materials`**: Materials stock consumed to fulfill packing runs.
16. **`sales`**: Invoices capturing billing variables, totals, tax weights, paid quantities, and payment terms.
17. **`sale_items`**: Junction mapping finished product counts and rates onto an invoice.
18. **`customer_payments`**: Direct cash logs against credit sales invoices.
19. **`supplier_payments`**: Direct checkout logs reducing supplier payables.
20. **`payments`**: Flat ledger consolidating cash payables/receivables transactions.
21. **`production_outputs`**: Packing material overheads associated with completed production lines.
22. **`maintenance_records`**: Machine breakdowns log, routine checklists, maintenance costs, and schedules.

---

## ⚡ Quickstart Guide

### Prerequisite Setup
*   Install **Node.js** (v16+)
*   Install **MySQL Server** (v5.7+ or v8.0) and run it on port `3306`

### 1. Database Setup
Log into your MySQL command-line or client (like phpMyAdmin, DBeaver) and run:
```sql
CREATE DATABASE plasticflow_db;
```

Navigate to the `backend` folder and run the migration script:
```sh
cd backend
npm install
node migrations/run_complete_migration.js
```
*This migration script will compile the 22 tables and seed default users, machines, and initial mock data.*

### 2. Backend Configuration
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD_HERE
DB_NAME=plasticflow_db

# Security
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d

# CORS
FRONTEND_URL=http://localhost:5173
```
Start the API Server:
```sh
npm run dev
# The API will be available at http://localhost:5000
```

### 3. Frontend Configuration
Navigate to the `frontend` folder:
```sh
cd ../frontend
npm install
npm run dev
# The UI will launch at http://localhost:5173
```

---

## 📡 API Endpoints Registry

All routes listed below require a valid bearer JWT in the request header (`Authorization: Bearer <token>`), except for the public login endpoint.

### 🔑 Authentication (`/api/auth`)
*   `POST /login` - User login (Public)
*   `GET /me` - Get current session user profile (Protected)
*   `POST /register` - Register a new system user (Admin Only)

### 📦 Materials & Stock (`/api/materials`)
*   `GET /` - List all inventory items
*   `POST /` - Create a new material item
*   `GET /all-transactions` - List all inventory stock ledger transactions
*   `GET /supplier-ledger` - Summary ledger of supplier transactions
*   `GET /:id` - Get specific material details
*   `PUT /:id` - Edit specific material details
*   `DELETE /:id` - Remove material from catalog (Admin Only)
*   `POST /:id/add-stock` - Log stock addition (creates `IN` transaction)
*   `POST /:id/remove-stock` - Log manual stock removal (creates `OUT` transaction)
*   `GET /:id/transactions` - Audit trail of stock transactions for a specific material
*   `PUT /transactions/:id` - Edit stock transaction details
*   `DELETE /transactions/:id` - Remove stock transaction (Admin Only, reverses inventory change)

### 🏗️ Production Jobs & Outputs (`/api/production`)
*   `GET /` - List all production jobs
*   `POST /` - Register a new production job output (deducts raw material stock, increases product stock)
*   `GET /stats` - Production KPIs, quality yield ratios, and historical daily rates
*   `GET /damage-report` - Consolidated defect summary
*   `GET /damage-stock` - Damaged stock totals available for recycling
*   `GET /recycle-records` - History of recycling operations
*   `POST /recycle-damage` - Recycles damaged units into raw weight (regrind kg)
*   `GET /finished-products` - Catalog of manufactured products and stock
*   `POST /finished-products` - Create new finished product profile
*   `GET /assemblies` - List all product assemblies
*   `POST /assemblies` - Create product assembly (collates items, deducts components, adds composite product stock)
*   `GET /assemblies/:id` - Fetch assembly breakdown details
*   `GET /:id` - Get single job audit record
*   `PUT /:id` - Edit production job log
*   `DELETE /:id` - Cancel production job (Admin Only, restores raw materials, deducts finished stocks)

### 🚜 Machines & Molds (`/api/machines`, `/api/molds`)
*   **Machines**:
    *   `GET /` - List active machines
    *   `POST /` - Register a new factory machine
    *   `GET /stats` - Live counts of active, stopped, breakdown, or maintenance machines
    *   `POST /reset-daily-production` - Resets current day's output counter (Admin Only)
    *   `GET /:id` - Fetch single machine details
    *   `PUT /:id` - Update machine configurations
    *   `PATCH /:id/status` - Update machine running status (`active`, `breakdown`, `maintenance`, `inactive`)
    *   `DELETE /:id` - Delete machine from registry (Admin Only)
*   **Molds**:
    *   `GET /` - List active molds
    *   `POST /` - Register a new mold configuration
    *   `GET /stats` - Mold usage totals and alerts
    *   `GET /:id` - Fetch single mold configuration
    *   `PUT /:id` - Update mold details
    *   `DELETE /:id` - Delete mold configuration (Admin Only)

### 🔧 Maintenance (`/api/maintenance`)
*   `GET /` - List maintenance history records
*   `POST /` - Register a machine maintenance/repair record
*   `GET /stats` - Fetch aggregate maintenance costs and scheduled checks
*   `PUT /:id` - Edit maintenance record details

### 👥 Business Partners (`/api/partners`, `/api/operators`)
*   **Business Partners**:
    *   `GET /` - List all suppliers and customers
    *   `POST /` - Register a new business partner
    *   `GET /:id` - Get specific partner details
    *   `PUT /:id` - Edit partner details
    *   `DELETE /:id` - Delete partner (if no transactions exist)
    *   `POST /:id/payment` - Log manual credit transaction checkout
    *   `GET /:id/payments` - Ledger records for a specific partner
*   **Operators**:
    *   `GET /` - List operators
    *   `POST /` - Create operator profile
    *   `PUT /:id` - Update operator shifts/status

### 💰 Accounts & Billing (`/api/accounts`, `/api/sales`)
*   **Sales & Invoices**:
    *   `GET /` - List invoices history
    *   `POST /` - Submit POS invoice (validates stock, deducts products, updates accounts)
    *   `GET /stats` - Total revenues, receivables, cash vs. credit percentages
    *   `GET /customer/:customerId/ledger` - Flat ledger of customer sales and payments
    *   `GET /customer/:customerId/payments` - List customer receipts
    *   `GET /:id` - Get specific invoice details and items
    *   `PUT /:id` - Update invoice properties
    *   `GET /:id/pdf` - Generate invoice PDF receipt
    *   `POST /:id/payments` - Record customer repayment receipt against a specific credit invoice
*   **Accounts**:
    *   `GET /suppliers` - Suppliers outstanding payable balances
    *   `GET /customers` - Customers outstanding receivable balances
    *   `GET /suppliers/transactions/all` - Unified transaction statement for suppliers
    *   `GET /customers/transactions/all` - Unified transaction statement for customers
    *   `GET /suppliers/:supplierId/transactions` - Specific supplier payment/invoice ledger
    *   `GET /customers/:customerId/transactions` - Specific customer invoice/receipt ledger
    *   `POST /payment` - Record supplier payout (reduces payable balance)
    *   `POST /receipt` - Record customer receipt (reduces receivable balance)

### 📦 Packing Overhead (`/api/packing`)
*   `GET /materials` - Packaging materials inventory list
*   `GET /costs` - Packaging runtime cost logs
*   `POST /costs` - Submit package packing run cost (deducts packing materials)
*   `GET /finished-products` - Catalog of products for packaging
*   `GET /production-outputs` - Packing outputs logs
*   `POST /production-outputs` - Map finished units to packaging runs

### 📊 Reports & Settings (`/api/reports`, `/api/settings`)
*   **Reports**:
    *   `GET /production` - Production efficiency reports (good vs. defect ratios)
    *   `GET /sales` - Monthly/weekly sales stats & outstanding credit analysis
    *   `GET /inventory` - Current material valuation and stock alert counts
    *   `GET /financial` - Cash flow summaries, operating expenses (maintenance + packing costs) vs. sales income
*   **Settings**:
    *   `GET /profile` - Get logged-in user profile details
    *   `PUT /profile` - Update profile name and email
    *   `PUT /password` - Change user password

---

For further details on functional rules and workflows, refer to the full [SYSTEM_REPORT_DOCUMENTATION.md](file:///e:/plastic%20system/plasticflow-pro/SYSTEM_REPORT_DOCUMENTATION.md).
