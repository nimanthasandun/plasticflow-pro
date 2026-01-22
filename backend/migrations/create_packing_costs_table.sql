-- Create packing_costs table
CREATE TABLE IF NOT EXISTS packing_costs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  notes TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_date (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create packing_cost_materials table
CREATE TABLE IF NOT EXISTS packing_cost_materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  packing_cost_id INT NOT NULL,
  material_id INT NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (packing_cost_id) REFERENCES packing_costs(id) ON DELETE CASCADE,
  FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE RESTRICT,
  INDEX idx_packing_cost_id (packing_cost_id),
  INDEX idx_material_id (material_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
