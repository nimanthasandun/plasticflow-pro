# PlasticFlow Pro: Complete System Report & Documentation
This documentation serves as a comprehensive system report covering the core functional modules of the **PlasticFlow Pro** Enterprise Resource Planning (ERP) and Manufacturing Execution System (MES). It is structured into the nine requested sections, complete with user interfaces, data models, API mappings, business logic, and flowcharts.

---

## 🗺️ System Architecture & Data Flow Overview
The diagram below illustrates the unified data flow across all modules in the **PlasticFlow Pro** system, showing how raw materials flow through production, become finished products, generate waste for recycling, and are sold via invoices.

```mermaid
flowchart TD
    %% Inventory Section
    subgraph Materials & Inventory [3. Stock Overview]
        RM[(Raw Materials Stock)]
        PM[(Packing Materials Stock)]
    end

    %% Production Section
    subgraph Manufacturing [4. Production Entry & 5. History]
        PE[Production Entry Form]
        PJ[(Production Jobs Table)]
        PE -->|1. Deducts Stock| RM
        PE -->|2. Saves Job Details| PJ
    end

    %% Output & Damage
    subgraph Outputs & Waste [6. Production Output & 7. Damage & Recycling]
        FP[(Finished Products Stock)]
        DS[(Damage Product Stock)]
        REC[Recycle Damage Process]
        PE -->|3. Increases Good Qty| FP
        PE -->|4. Adds Waste Qty| DS
        REC -->|5. Deducts Damage Units| DS
        REC -->|6. Converts & Restores Raw Weight| RM
    end

    %% Sales & Billing
    subgraph Sales & Financials [8. Sales & Invoice & 9. Sales Records]
        POS[Sales & Invoice POS Screen]
        INV[(Sales Invoices Table)]
        POS -->|7. Deducts Sold Qty| FP
        POS -->|8. Generates Invoice| INV
    end

    %% Partner Accounts
    subgraph Ledger [2. Partners Accounts Ledger]
        PA[(Partners Credit Accounts)]
        POS -->|9. If Credit, Adds Receivable| PA
        RM -.->|0. If Credit Purchase, Adds Payable| PA
    end

    %% Dashboard System
    subgraph Analytics [1. Dashboard System Overview]
        DB[Dashboard UI]
        RM --->|Live stats| DB
        FP --->|Live stats| DB
        PJ --->|Live stats| DB
        INV --->|Live stats| DB
        PA --->|Outstanding Balances| DB
    end

    classDef stock fill:#e1f5fe,stroke:#0288d1,stroke-width:2px;
    classDef process fill:#efebe9,stroke:#5d4037,stroke-width:2px;
    classDef financial fill:#e8f5e9,stroke:#388e3c,stroke-width:2px;
    class RM,PM,FP,DS stock;
    class PE,REC,POS process;
    class PA,INV,DB financial;
```

---

## 1. Dashboard System Overview (පද්ධතිමය සමාලෝචනය සහ ප්‍රධාන සංඛ්‍යාලේඛන)
### 1.1 Purpose & Functionality
The Dashboard acts as the control center of the factory, compiling operations data from production, inventory, maintenance, sales, and accounts into clear, actionable KPI blocks and summaries. It provides managers with quick-access pathways and real-time operational health indicators.

### 1.2 Key UI Widgets & User Interface
*   **Top KPI Cards**:
    *   **Total Sales Revenue**: Displays cumulative invoice amounts (format: `Rs. XX,XXX.XX`) and the count of invoices.
    *   **Maintenance Cost**: Displays total expenditures on machine breakdowns and routine maintenance.
*   **Production Health Widget**:
    *   Summarizes the most recent production day's good vs. damaged outputs.
    *   Features a **Quality Rate Progress Bar** displaying `Good Units / (Good + Damaged Units) * 100`.
*   **Inventory Alert Widget**:
    *   Displays total stock counts for raw materials and finished products.
    *   Highlights **Low Stock Alerts** in amber/red when current stock falls below reorder levels.
*   **Machine Status Grid**:
    *   Lists factory machinery and their current states (`running` 🟢, `idle` 🟡, `stopped` 🔴, `maintenance` 🟠).
*   **Sales Cash vs. Credit Breakdown**:
    *   Differentiates liquid cash flow from credit balances due.
*   **7-Day Production History Table**:
    *   A tabular view of the past week's daily job count, good units, damaged units, and quality percentages.

### 1.3 Backend Integration & API Endpoints
To display this summary, the frontend concurrently queries the following endpoints on load:
*   `GET /api/sales/stats` - Retrieves sales volumes, cash/credit shares, and pending balances.
*   `GET /api/reports/inventory` - Summarizes raw material types and low-stock alerts.
*   `GET /api/maintenance/stats` - Compiles total cost and pending machine services.
*   `GET /api/machines` - Lists active machines and their status codes.
*   `GET /api/reports/production` - Fetches historical daily production rates.

---

## 2. Partners Accounts (ව්‍යාපාරික හවුල්කරුවන්ගේ ගිණුම්කරණය සහ බේරුම් කිරීම්)
### 2.1 Purpose & Functionality
This module manages credit relations with Business Partners. It tracks outstanding debts to raw material suppliers (**Payables**) and credit limits/debts of buyers/distributors (**Receivables**), enabling the recording of manual payments and receipts.

```mermaid
classDiagram
    class business_partners {
        +int id
        +string name
        +string contact_person
        +string phone
        +string email
        +tinyint is_supplier
        +tinyint is_customer
        +enum supplier_status
        +enum customer_status
    }
    class payments {
        +int id
        +date payment_date
        +int partner_id
        +enum partner_type
        +decimal amount
        +enum payment_type
        +enum payment_method
        +string reference_no
        +string notes
    }
    business_partners "1" --> "0..*" payments : has transactions
```

### 2.2 Functional Workflows
1.  **Supplier Payables (ණයහිමියන්)**: Credit purchases registered during raw material purchase entry add to the supplier's balance due. Recording a payment deducts from this debt.
2.  **Customer Receivables (ණයගැතියන්)**: Invoices created with the payment method "Credit" increase the customer's balance. Recording a receipt decreases it.
3.  **Settlement Dialog**: Users select a partner, specify the payment date, input the amount (recalculating the remaining balance in real-time), select the method (Cash, Bank Transfer, Cheque), and write descriptive notes.

### 2.3 Database Schemas
```sql
CREATE TABLE business_partners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  contact_person VARCHAR(100) DEFAULT NULL,
  phone VARCHAR(20) DEFAULT NULL,
  email VARCHAR(100) DEFAULT NULL,
  address TEXT DEFAULT NULL,
  city VARCHAR(100) DEFAULT NULL,
  is_supplier TINYINT(1) DEFAULT 0,
  is_customer TINYINT(1) DEFAULT 0,
  supplier_status ENUM('active', 'inactive') DEFAULT 'active',
  customer_status ENUM('active', 'inactive') DEFAULT 'active',
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  payment_date DATE NOT NULL,
  partner_id INT NOT NULL,
  partner_type ENUM('supplier', 'customer') NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_type ENUM('payment', 'receipt') NOT NULL,
  payment_method ENUM('cash', 'bank_transfer', 'cheque') DEFAULT 'cash',
  reference_no VARCHAR(100) DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (partner_id) REFERENCES business_partners(id),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### 2.4 Backend Integration & API Endpoints
*   `GET /api/accounts/suppliers` - Retrieves active suppliers and their net payable balances.
*   `GET /api/accounts/customers` - Retrieves active customers and their net receivable balances.
*   `GET /api/accounts/suppliers/transactions/all` - Retrieves a ledger of credit purchases and cash payments for suppliers.
*   `GET /api/accounts/customers/transactions/all` - Retrieves a ledger of credit sales invoices and receipts for customers.
*   `POST /api/accounts/payment` - Records a cash/bank checkout to a supplier, reducing the payable balance.
*   `POST /api/accounts/receipt` - Records a cash/bank collection from a customer, reducing the receivable balance.

---

## 3. Stock Overview (තොග සමාලෝචනය)
### 3.1 Purpose & Functionality
This module displays real-time inventory levels for raw materials (virgin polymers, recycled regrind, color masterbatches, chemical additives) and packing items. It flags low stock levels to prevent downtime in production.

### 3.2 Key UI Features
*   **Total Inventory Valuation**: Calculates total stock value as `SUM(current_stock * last_purchase_price)`.
*   **Low Stock Alerts**: Displays badge indications (🔴 Low Stock / 🟢 OK) by comparing `current_stock` with `reorder_level`.
*   **Reorder Level Control**: A settings gear triggers a modal where managers can update the safety thresholds per item.
*   **Export Component**: Exports the filtered stock table directly to CSV format for purchasing departments.

### 3.3 Database Schemas
```sql
CREATE TABLE materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  type ENUM('raw_material', 'semi_product', 'finished_product') DEFAULT 'raw_material',
  unit VARCHAR(20) NOT NULL,
  reorder_level DECIMAL(10, 2) DEFAULT 0.00,
  description TEXT DEFAULT NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tracks material movements (purchases & production consumption deductions)
CREATE TABLE material_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  material_id INT NOT NULL,
  transaction_type ENUM('IN', 'OUT') NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL,
  purchase_price DECIMAL(10, 2) DEFAULT 0.00,
  payment_method ENUM('cash', 'credit') DEFAULT 'cash',
  supplier_id INT DEFAULT NULL,
  transaction_date DATE NOT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE,
  FOREIGN KEY (supplier_id) REFERENCES business_partners(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 4. Production Entry (නිෂ්පාදන දත්ත ඇතුළත් කිරීම)
### 4.1 Purpose & Functionality
The Production Entry system records daily factory floor jobs. It tracks raw material consumption, machinery usage, mold utilization, operator hours, good product output, and scrap plastic generated.

```mermaid
flowchart LR
    RM_Stock[(Raw Material Stock)]
    PE_Form[Production Entry Form]
    PJ_Db[(Production Jobs DB)]
    PM_Db[(Production Materials DB)]
    FP_Stock[(Finished Product Stock)]

    PE_Form -->|1. Validate Availability| RM_Stock
    PE_Form -->|2. Deduct Qty| RM_Stock
    PE_Form -->|3. Insert Job Record| PJ_Db
    PE_Form -->|4. Map Material Qty| PM_Db
    PE_Form -->|5. Add Good Qty to Stock| FP_Stock
```

### 4.2 Step-by-Step Data Entry & Validation
1.  **Define General Metadata**: Enter job date, select the operator, and specify the injection/extrusion machine and mold.
2.  **Select Target Product**: The product dropdown dynamically filters options linked to the selected mold's design.
3.  **Specify Materials Used**:
    *   Add multiple material rows (e.g. 50 kg Virgin Polypropylene + 1 kg Blue Masterbatch).
    *   **Stock Validation**: The frontend checks the selected material's current stock. The form will block submission and show an error toast if requested quantities exceed available stock.
4.  **Enter Outcome Quantities**: Input **Good Quantity** and **Damage Quantity** (in units).
5.  **Submit & Save**: Upon saving:
    *   A unique job number is generated (e.g., `JOB-2026-0001`).
    *   The backend deducts material stock levels by writing `OUT` entries to the transaction ledger.
    *   The finished product's inventory increases by the `good_qty` amount.
    *   The product's damage register increases by the `damage_qty` amount.

### 4.3 Database Junction Schemas
```sql
CREATE TABLE production_jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  job_number VARCHAR(50) NOT NULL UNIQUE,
  job_date DATE NOT NULL,
  machine_id INT NOT NULL,
  mold_id INT NOT NULL,
  operator_id INT DEFAULT NULL,
  product_name VARCHAR(200) NOT NULL,
  good_qty INT DEFAULT 0,
  damage_qty INT DEFAULT 0,
  finished_product_id INT DEFAULT NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (machine_id) REFERENCES machines(id),
  FOREIGN KEY (mold_id) REFERENCES molds(id),
  FOREIGN KEY (operator_id) REFERENCES operators(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (finished_product_id) REFERENCES finished_products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Junction table for multiple materials used in one production job
CREATE TABLE production_materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  production_job_id INT NOT NULL,
  material_id INT NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (production_job_id) REFERENCES production_jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (material_id) REFERENCES materials(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 5. Production Jobs History (නිෂ්පාදන ඉතිහාසය සෙවීම සහ විශ්ලේෂණය)
### 5.1 Purpose & Functionality
Provides an audit log of all completed production jobs. This module allows staff to track material yield, review past shift notes, analyze raw material consumption, and delete erroneous entries (which restores deducted stock).

### 5.2 Filter Criteria & UI Layout
*   **Search Input**: Performs real-time fuzzy filtering on job numbers, products, machines, and operators.
*   **Date Range Selector**: Restricts logs to specific time periods using Start Date and End Date calendars.
*   **Machine Dropdown**: Isolates outputs from specific production lines/machinery.
*   **Yield Summary Metrics**: Displays Total Job Counts, Total Good Products, and Total Damage Units for the active filter set.
*   **Job Details Modal**: Clicking a job's eye icon displays:
    *   Machine, Mold, Shift, and Operator details.
    *   A nested table showing the exact types and quantities of raw materials used.
    *   Good vs. Damaged outcomes and qualitative factory notes.

### 5.3 Database Integrity & Deletion Business Logic
When deleting a production job:
*   The backend retrieves the material list from `production_materials`.
*   It deletes the corresponding transaction logs, restoring the deducted stock back to the `materials` inventory.
*   It deducts the corresponding `good_qty` from the finished product stock.
*   It removes the job record from `production_jobs`.

---

## 6. Production Output (නිෂ්පාදනය කරන ලද නිමි භාණ්ඩ තොගය)
### 6.1 Purpose & Functionality
This module tracks available finished product inventory. It displays stock levels for items ready for sale and supports product assembly processes (combining multiple finished units into sets or packages).

### 6.2 Key Features & UI Components
*   **Available Stock Table**: Shows Product Code, Product Name, associated Mold, Total Produced (All-Time), Sold Qty, and Available Stock (with a color-coded status badge).
*   **Stock Yield Indicator**: Calculates the stock remaining as a percentage of total units produced.
*   **Product Assembly Wizard**:
    *   Allows users to compile multiple finished goods into an assembled product (e.g. combining 1 Blue Bucket, 1 Blue Lid, and 1 Handle into a "Complete Blue Bucket Set").
    *   Deducts the individual component stock levels and increases the stock of the new assembled product.
    *   Verifies stock availability for components prior to assembly.

### 6.3 Database Schemas
```sql
CREATE TABLE finished_products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  product_code VARCHAR(50) DEFAULT NULL UNIQUE,
  mold_id INT DEFAULT NULL,
  total_produced INT DEFAULT 0,
  available_stock INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (mold_id) REFERENCES molds(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE product_assemblies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assembly_date DATE NOT NULL,
  assembled_product_id INT NOT NULL,
  quantity_assembled INT NOT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  FOREIGN KEY (assembled_product_id) REFERENCES finished_products(id),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE product_assembly_components (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assembly_id INT NOT NULL,
  component_product_id INT NOT NULL,
  quantity_used INT NOT NULL,
  FOREIGN KEY (assembly_id) REFERENCES product_assemblies(id) ON DELETE CASCADE,
  FOREIGN KEY (component_product_id) REFERENCES finished_products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 7. Damage & Recycling Management (හානි වූ ද්‍රව්‍ය ප්‍රතිචක්‍රීකරණය කිරීම)
### 7.1 Purpose & Functionality
Tracks scrap and damaged products from the factory floor and manages the recycling process, where damaged plastic units are reground into raw materials (recycled regrind) by weight (kg).

```mermaid
stateDiagram-v2
    [*] --> ProductionDamage : Good Qty / Damage Qty entered
    ProductionDamage --> AccumulatedDamageStock : Added to Product Damage Registry
    AccumulatedDamageStock --> RecyclingProcess : Triggered in Damage & Recycling UI
    RecyclingProcess --> RawMaterialStock : Deducts units, adds weight (kg) to Recycled Raw Material
```

### 7.2 Core UI Elements
*   **Damage Stock Dashboard**: Shows a summary of damaged units per product and calculates remaining scrap balances.
*   **Recycling Input Modal**:
    *   Users specify the number of damaged units to recycle (limited by the remaining damage balance).
    *   Users specify the weight of recycled material produced in kilograms (kg).
    *   Selects which raw material (e.g. "Recycled PP Grinds") receives the recycled weight.
*   **Deduction & Regrind Logs**: Displays a timeline of recycling operations, detailing the product, units recycled, and regrind weight produced.

### 7.3 Database Schemas
```sql
CREATE TABLE recycle_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  damage_qty_kg DECIMAL(10, 2) NOT NULL,
  damage_qty_units INT NOT NULL DEFAULT 0,
  material_id INT NOT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (material_id) REFERENCES materials(id),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 8. Sales & Invoice (POS පද්ධතිය සහ බිල්පත් නිකුත් කිරීම)
### 8.1 Purpose & Functionality
The Sales & Invoice screen acts as the Point of Sale (POS) system. It processes customer orders, validates finished goods inventory, reduces product stock levels upon transaction completion, and updates partner accounts.

### 8.2 Billing Process
1.  **Configure Invoice Header**: Set the invoice date and select a customer (Walk-In or Business Partner).
2.  **Add Products**:
    *   Select products from the available finished goods inventory.
    *   The system displays current stock levels to prevent overselling.
    *   Enter the quantity and unit price. The item total updates dynamically (`qty * unitPrice`).
3.  **Compute Totals**:
    *   **Subtotal**: Cumulative sum of line items.
    *   **Other Cost**: Manual input field for shipping or handling charges.
    *   **Grand Total**: `Subtotal + Other Cost`.
4.  **Set Payment Method**:
    *   **Cash**: Marks the invoice as `paid`.
    *   **Credit**: Marks the invoice as `pending` and adds the grand total to the customer's outstanding ledger.

### 8.3 Database Schemas
```sql
CREATE TABLE sales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_number VARCHAR(50) DEFAULT NULL,
  manual_invoice_number VARCHAR(50) DEFAULT NULL,
  sale_date DATE NOT NULL,
  customer_id INT DEFAULT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  discount_amount DECIMAL(10, 2) DEFAULT 0.00,
  tax_amount DECIMAL(10, 2) DEFAULT 0.00,
  grand_total DECIMAL(10, 2) DEFAULT 0.00,
  paid_amount DECIMAL(10, 2) DEFAULT 0.00,
  balance_due DECIMAL(10, 2) DEFAULT 0.00,
  payment_method ENUM('cash', 'credit') NOT NULL,
  payment_status ENUM('paid', 'pending') DEFAULT 'paid',
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES business_partners(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE sale_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  total DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES finished_products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 9. Sales Records (අලෙවි වාර්තා සහ ගනුදෙනු ඉතිහාසය)
### 9.1 Purpose & Functionality
The Sales Records module provides a transaction log of all issued invoices. It summarizes business metrics and allows users to search invoices, track payments, and review customer purchase histories.

### 9.2 Key Visual Layout
*   **Business KPI Panel**:
    *   **Total Sales Count**: Cumulative sales invoices generated.
    *   **Cash Sales Total**: Real-time total cash received.
    *   **Credit Sales Total**: Cumulative credit balances.
    *   **Pending Payments**: Real-time customer receivable balance.
*   **Sales History Table**:
    *   Columns: Date, Invoice Number (manual or auto-generated format like `INV-2026-0001`), Customer, Items Count, Total Amount, and Payment Method badge (green for cash, blue for credit).

### 9.3 Backend Integration & API Endpoints
*   `GET /api/sales` - Retrieves the list of sales invoices, including customer names and item counts.
*   `GET /api/sales/stats` - Compiles total invoice counts, cash/credit sales, and outstanding balances.
*   `POST /api/sales` - Saves new sales transactions, validates stock, reduces finished goods inventory, and updates customer balances.

---

## 10. Machine & Mold Management (යන්ත්‍ර සහ අච්චු කළමනාකරණය)
### 10.1 Purpose & Functionality
This module catalogs the physical assets of the factory floor: Injection/Extrusion Molding Machines and Molds. It tracks active capacities, machine running hours, mold cavity configurations, mold shot weights, and logs total cumulative outputs produced per mold and machine to forecast wear-and-tear.

### 10.2 Database Schemas
```sql
CREATE TABLE machines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  machine_code VARCHAR(50) NOT NULL,
  name VARCHAR(200) NOT NULL,
  type VARCHAR(100) DEFAULT NULL,
  manufacturer VARCHAR(100) DEFAULT NULL,
  model VARCHAR(100) DEFAULT NULL,
  serial_number VARCHAR(100) DEFAULT NULL,
  purchase_date DATE DEFAULT NULL,
  installation_date DATE DEFAULT NULL,
  capacity DECIMAL(10, 2) DEFAULT NULL,
  capacity_unit VARCHAR(20) DEFAULT NULL,
  status ENUM('active', 'maintenance', 'inactive', 'breakdown') DEFAULT 'active',
  today_production INT DEFAULT 0,
  location VARCHAR(100) DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  total_hours DECIMAL(10, 2) DEFAULT 0.00,
  last_maintenance DATE DEFAULT NULL,
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE molds (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  mold_code VARCHAR(50) NOT NULL,
  name VARCHAR(200) NOT NULL,
  product_type VARCHAR(100) DEFAULT NULL,
  cavity_count INT DEFAULT 1,
  material_type VARCHAR(100) DEFAULT NULL,
  weight_per_cavity DECIMAL(10, 3) DEFAULT NULL,
  cycle_time INT DEFAULT NULL COMMENT 'in seconds',
  status ENUM('active', 'maintenance', 'inactive', 'damaged') DEFAULT 'active',
  location VARCHAR(100) DEFAULT NULL,
  purchase_date DATE DEFAULT NULL,
  last_maintenance_date DATE DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  total_produced INT DEFAULT 0,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
```

### 10.3 Backend Integration & API Endpoints
*   `GET /api/machines` - Lists active machines.
*   `POST /api/machines` - Registers a new machine.
*   `GET /api/machines/stats` - Returns counts of machines by their operational state.
*   `GET /api/machines/:id` - Retrieves a single machine configuration.
*   `PUT /api/machines/:id` - Updates machine details.
*   `PATCH /api/machines/:id/status` - Updates machine status (`active`, `inactive`, `maintenance`, `breakdown`).
*   `POST /api/machines/reset-daily-production` - Resets current day's output counter (Admin only).
*   `DELETE /api/machines/:id` - Deletes a machine (Admin only).
*   `GET /api/molds` - Lists active molds.
*   `POST /api/molds` - Registers a new mold.
*   `GET /api/molds/stats` - Returns mold usage stats.
*   `GET /api/molds/:id` - Retrieves details of a single mold.
*   `PUT /api/molds/:id` - Updates mold settings.
*   `DELETE /api/molds/:id` - Deletes a mold (Admin only).

---

## 11. Maintenance Records & Scheduling (නඩත්තු වාර්තා සහ සැලසුම්කරණය)
### 11.1 Purpose & Functionality
This module schedules and logs physical servicing of production machinery. It allows floor managers to track machine breakdown incidents, catalog emergency repair costs, schedule upcoming routine maintenance checkups, and update machine statuses on completion.

### 11.2 Database Schemas
```sql
CREATE TABLE maintenance_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  machine_id INT NOT NULL,
  maintenance_date DATE NOT NULL,
  maintenance_type ENUM('routine', 'repair', 'emergency') NOT NULL,
  description TEXT NOT NULL,
  cost DECIMAL(10, 2) DEFAULT 0.00,
  performed_by VARCHAR(255) DEFAULT NULL,
  next_maintenance_date DATE DEFAULT NULL,
  status ENUM('completed', 'pending', 'in_progress') DEFAULT 'completed',
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (machine_id) REFERENCES machines(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 11.3 Backend Integration & API Endpoints
*   `GET /api/maintenance` - Retrieves full maintenance log records.
*   `POST /api/maintenance` - Creates a new maintenance schedule or repair record.
*   `GET /api/maintenance/stats` - Fetches total expenses spent on repairs and machine servicing.
*   `PUT /api/maintenance/:id` - Updates an existing maintenance record status (e.g. marking `pending` as `completed`).

---

## 12. Operators Management (ක්‍රියාකරුවන් කළමනාකරණය)
### 12.1 Purpose & Functionality
This module catalogs factory floor workers. It records active work status (`active`, `inactive`, `on_leave`), shift assignments (`morning`, `evening`, `night`, `rotating`), and skill ratings (`trainee`, `junior`, `senior`, `expert`), enabling correct assignment of operators on the Production Entry form.

### 12.2 Database Schemas
```sql
CREATE TABLE operators (
  id INT AUTO_INCREMENT PRIMARY KEY,
  operator_code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) DEFAULT NULL,
  email VARCHAR(100) DEFAULT NULL,
  hire_date DATE DEFAULT NULL,
  status ENUM('active', 'inactive', 'on_leave') DEFAULT 'active',
  shift ENUM('morning', 'evening', 'night', 'rotating') DEFAULT NULL,
  skill_level ENUM('trainee', 'junior', 'senior', 'expert') DEFAULT 'junior',
  notes TEXT DEFAULT NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
```

### 12.3 Backend Integration & API Endpoints
*   `GET /api/operators` - Lists operators.
*   `POST /api/operators` - Registers a new operator.
*   `PUT /api/operators/:id` - Updates operator status and shift details.

---

## 13. Packing & Production Outputs (ඇසිරීම් සහ නිෂ්පාදන නිමැවුම්)
### 13.1 Purpose & Functionality
This module manages packaging inventory and costs. It tracks packaging materials stock, logs expenses incurred during packaging runs, and maps completed production units to specific packaging batches (production outputs) to calculate gross material cost per unit.

### 13.2 Database Schemas
```sql
CREATE TABLE packing_costs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  cost_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  material_id INT DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (material_id) REFERENCES materials(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE packing_cost_materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  packing_cost_id INT NOT NULL,
  material_id INT NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (packing_cost_id) REFERENCES packing_costs(id) ON DELETE CASCADE,
  FOREIGN KEY (material_id) REFERENCES materials(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE production_outputs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  packing_material_id INT NOT NULL,
  product_id INT NOT NULL,
  product_quantity INT NOT NULL,
  cost DECIMAL(10, 2) NOT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (packing_material_id) REFERENCES materials(id),
  FOREIGN KEY (product_id) REFERENCES finished_products(id),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 13.3 Backend Integration & API Endpoints
*   `GET /api/packing/materials` - Fetches all packing materials stock levels.
*   `GET /api/packing/costs` - Returns a log of packaging expenses.
*   `POST /api/packing/costs` - Registers a new packing material run cost (deducts packing materials stock).
*   `GET /api/packing/finished-products` - Returns product catalog details for packing integration.
*   `GET /api/packing/production-outputs` - Fetches historical package output runs.
*   `POST /api/packing/production-outputs` - Logs a new package output mapping.

---

## 14. Reports & Financial Summaries (වාර්තා සහ මූල්‍ය සාරාංශ)
### 14.1 Purpose & Functionality
This analytical engine consolidates data from across the system into tabular reports. It supports date-range filtering and exports details for four domains: Production Efficiency (defects ratios), Sales Analytics (credit volumes vs cash share), Inventory Valuations, and Net Financial Summaries (operating costs vs sales revenues).

### 14.2 Backend Integration & API Endpoints
*   `GET /api/reports/production?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD` - Compiles daily output, defect, and yield statistics.
*   `GET /api/reports/sales?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD` - Compiles invoices totals, cash share, and outstanding customer debt logs.
*   `GET /api/reports/inventory` - Calculates active raw polymer valuation and flags low stock counts.
*   `GET /api/reports/financial` - Yields net operating profit/loss by subtracting maintenance costs and packaging costs from cumulative invoice revenue.

---

## 15. User Authentication, Role Management & System Settings (පරිශීලක සත්‍යාපනය, භූමිකා කළමනාකරණය සහ පද්ධති සැකසුම්)
### 15.1 Purpose & Functionality
This module enforces security controls. It performs JWT-based session checks and restricts access to administrative endpoints based on user roles (`admin`, `manager`, `operator`, `user`). It also facilitates personal profile management and secure password change configurations.

```mermaid
flowchart TD
    Req[Incoming Client Request]
    JWT[authMiddleware: protect]
    RoleCheck[authMiddleware: authorize]
    Route[Express Route Handler]
    DB[(MySQL DB)]

    Req -->|1. Bearer Token| JWT
    JWT -->|2. Decode & Verify JWT| RoleCheck
    RoleCheck -->|3. Check Role| Route
    Route -->|4. Database Operations| DB
```

### 15.2 Database Schemas
```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'manager', 'operator', 'user') DEFAULT 'user',
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
```

### 15.3 Backend Integration & API Endpoints
*   `POST /api/auth/login` - Authenticates user credentials, returning a signed JWT token.
*   `GET /api/auth/me` - Retrieves session details of the active logged-in user.
*   `POST /api/auth/register` - Registers a new user with specified role parameters (Admin only).
*   `GET /api/settings/profile` - Fetches profile details (name, email) for the active user.
*   `PUT /api/settings/profile` - Updates active user's profile details.
*   `PUT /api/settings/password` - Updates active user's password securely (hashes password via bcrypt).

