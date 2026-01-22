-- Check if recycle_records table exists and show its structure
SHOW CREATE TABLE recycle_records;

-- If table doesn't exist, create it
CREATE TABLE IF NOT EXISTS recycle_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  damage_qty_kg DECIMAL(10, 2) NOT NULL,
  damage_qty_units INT NOT NULL DEFAULT 0,
  material_id INT NOT NULL,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_product_name (product_name),
  INDEX idx_date (date),
  INDEX idx_material_id (material_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
