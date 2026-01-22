-- Create production_outputs table to track production output costs from packing materials
-- This table links packing materials with finished products and tracks production costs

CREATE TABLE IF NOT EXISTS production_outputs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  packing_material_id INT NOT NULL,
  product_id INT NOT NULL,
  product_quantity INT NOT NULL,
  cost DECIMAL(10, 2) NOT NULL,
  notes TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (packing_material_id) REFERENCES materials(id) ON DELETE RESTRICT,
  FOREIGN KEY (product_id) REFERENCES finished_products(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_date (date),
  INDEX idx_packing_material_id (packing_material_id),
  INDEX idx_product_id (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
