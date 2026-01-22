-- Create product_assemblies table to track assembled products
CREATE TABLE IF NOT EXISTS product_assemblies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assembly_date DATE NOT NULL,
  assembled_product_id INT NOT NULL,
  quantity_assembled INT NOT NULL,
  notes TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assembled_product_id) REFERENCES finished_products(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_assembly_date (assembly_date),
  INDEX idx_assembled_product (assembled_product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create product_assembly_components table to track component products used
CREATE TABLE IF NOT EXISTS product_assembly_components (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assembly_id INT NOT NULL,
  component_product_id INT NOT NULL,
  quantity_used INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assembly_id) REFERENCES product_assemblies(id) ON DELETE CASCADE,
  FOREIGN KEY (component_product_id) REFERENCES finished_products(id) ON DELETE RESTRICT,
  INDEX idx_assembly_id (assembly_id),
  INDEX idx_component_product (component_product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
