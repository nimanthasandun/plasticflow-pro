-- PlasticFlow Pro - Consolidated Complete Database Schema (MySQL 5.7+ Compatible)
-- Run this file to create all required tables

-- ============================================
-- 1. USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'manager', 'operator', 'user') DEFAULT 'user',
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role),
  INDEX idx_status (status),
  INDEX idx_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================
-- 2. BUSINESS PARTNERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS business_partners (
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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_name (name),
  INDEX idx_is_supplier (is_supplier),
  INDEX idx_is_customer (is_customer),
  INDEX idx_supplier_status (supplier_status),
  INDEX idx_customer_status (customer_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================
-- 3. MATERIALS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  type ENUM('raw_material', 'semi_product', 'finished_product') DEFAULT 'raw_material',
  unit VARCHAR(20) NOT NULL,
  reorder_level DECIMAL(10, 2) DEFAULT 0.00,
  description TEXT DEFAULT NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_code (code),
  INDEX idx_type (type),
  INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================
-- 4. MATERIAL TRANSACTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS material_transactions (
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
  reference_type VARCHAR(50) DEFAULT NULL,
  reference_id INT DEFAULT NULL,
  FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE,
  FOREIGN KEY (supplier_id) REFERENCES business_partners(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_material_id (material_id),
  INDEX idx_transaction_type (transaction_type),
  INDEX idx_supplier_id (supplier_id),
  INDEX idx_transaction_date (transaction_date),
  INDEX idx_payment_method (payment_method)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================
-- 5. MACHINES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS machines (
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
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_machine_code (machine_code),
  INDEX idx_status (status),
  INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================
-- 6. MOLDS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS molds (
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
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_mold_code (mold_code),
  INDEX idx_status (status),
  INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================
-- 7. FINISHED PRODUCTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS finished_products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  product_code VARCHAR(50) DEFAULT NULL UNIQUE,
  mold_id INT DEFAULT NULL,
  total_produced INT DEFAULT 0,
  available_stock INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (mold_id) REFERENCES molds(id) ON DELETE SET NULL,
  INDEX idx_product_code (product_code),
  INDEX idx_mold_id (mold_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 8. OPERATORS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS operators (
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
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_operator_code (operator_code),
  INDEX idx_status (status),
  INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================
-- 9. PRODUCTION JOBS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS production_jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  job_number VARCHAR(50) NOT NULL UNIQUE,
  job_date DATE NOT NULL,
  machine_id INT NOT NULL,
  mold_id INT NOT NULL,
  operator_id INT DEFAULT NULL,
  material_id INT NOT NULL,
  product_name VARCHAR(200) NOT NULL,
  good_qty INT DEFAULT 0,
  damage_qty INT DEFAULT 0,
  finished_product_id INT DEFAULT NULL,
  target_quantity INT NOT NULL,
  produced_quantity INT DEFAULT 0,
  good_quantity INT DEFAULT 0,
  rejected_quantity INT DEFAULT 0,
  start_time DATETIME DEFAULT NULL,
  end_time DATETIME DEFAULT NULL,
  status ENUM('pending', 'in_progress', 'completed', 'cancelled') DEFAULT 'pending',
  shift ENUM('day', 'night') DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  damage_stock_used INT DEFAULT 0,
  FOREIGN KEY (machine_id) REFERENCES machines(id),
  FOREIGN KEY (mold_id) REFERENCES molds(id),
  FOREIGN KEY (operator_id) REFERENCES operators(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (finished_product_id) REFERENCES finished_products(id) ON DELETE SET NULL,
  INDEX idx_job_number (job_number),
  INDEX idx_status (status),
  INDEX idx_machine_id (machine_id),
  INDEX idx_mold_id (mold_id),
  INDEX idx_operator_id (operator_id),
  INDEX idx_start_time (start_time),
  INDEX idx_shift (shift)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================
-- 10. PRODUCTION MATERIALS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS production_materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  production_job_id INT NOT NULL,
  material_id INT NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (production_job_id) REFERENCES production_jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (material_id) REFERENCES materials(id),
  INDEX idx_production_job_id (production_job_id),
  INDEX idx_material_id (material_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 11. RECYCLE RECORDS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS recycle_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  damage_qty_kg DECIMAL(10, 2) NOT NULL,
  damage_qty_units INT NOT NULL DEFAULT 0,
  material_id INT NOT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  recycle_type VARCHAR(50) DEFAULT 'material',
  FOREIGN KEY (material_id) REFERENCES materials(id),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_product_name (product_name),
  INDEX idx_date (date),
  INDEX idx_material_id (material_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 12. PRODUCT ASSEMBLIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS product_assemblies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assembly_date DATE NOT NULL,
  assembled_product_id INT NOT NULL,
  quantity_assembled INT NOT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assembled_product_id) REFERENCES finished_products(id),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_assembly_date (assembly_date),
  INDEX idx_assembled_product (assembled_product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 13. PRODUCT ASSEMBLY COMPONENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS product_assembly_components (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assembly_id INT NOT NULL,
  component_product_id INT NOT NULL,
  quantity_used INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assembly_id) REFERENCES product_assemblies(id) ON DELETE CASCADE,
  FOREIGN KEY (component_product_id) REFERENCES finished_products(id),
  INDEX idx_assembly_id (assembly_id),
  INDEX idx_component_product (component_product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 14. PACKING COSTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS packing_costs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  cost_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  material_id INT DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (material_id) REFERENCES materials(id),
  INDEX idx_date (date),
  INDEX idx_material_id (material_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 15. PACKING COST MATERIALS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS packing_cost_materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  packing_cost_id INT NOT NULL,
  material_id INT NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (packing_cost_id) REFERENCES packing_costs(id) ON DELETE CASCADE,
  FOREIGN KEY (material_id) REFERENCES materials(id),
  INDEX idx_packing_cost_id (packing_cost_id),
  INDEX idx_material_id (material_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 16. SALES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS sales (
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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES business_partners(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_sale_date (sale_date),
  INDEX idx_customer_id (customer_id),
  INDEX idx_payment_method (payment_method)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 17. SALE ITEMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS sale_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  total DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES finished_products(id),
  INDEX idx_sale_id (sale_id),
  INDEX idx_product_id (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 18. CUSTOMER PAYMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS customer_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT NOT NULL,
  customer_id INT DEFAULT NULL,
  payment_date DATE NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_method VARCHAR(50) DEFAULT 'cash',
  reference_number VARCHAR(100) DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES business_partners(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_sale_id (sale_id),
  INDEX idx_customer_id (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 19. SUPPLIER PAYMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS supplier_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  supplier_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_method ENUM('cash', 'bank_transfer', 'cheque') DEFAULT 'cash',
  reference_number VARCHAR(100) DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id) REFERENCES business_partners(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_supplier_id (supplier_id),
  INDEX idx_payment_date (payment_date),
  INDEX idx_payment_method (payment_method)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================
-- 20. PAYMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS payments (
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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (partner_id) REFERENCES business_partners(id),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_payment_date (payment_date),
  INDEX idx_partner (partner_id, partner_type),
  INDEX idx_payment_type (payment_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 21. PRODUCTION OUTPUTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS production_outputs (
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
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_date (date),
  INDEX idx_packing_material (packing_material_id),
  INDEX idx_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 22. MAINTENANCE RECORDS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS maintenance_records (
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
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_machine_id (machine_id),
  INDEX idx_maintenance_date (maintenance_date),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
