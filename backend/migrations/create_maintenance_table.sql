-- Create maintenance_records table
CREATE TABLE IF NOT EXISTS maintenance_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  machine_id INT NOT NULL,
  maintenance_date DATE NOT NULL,
  maintenance_type ENUM('routine', 'repair', 'emergency') NOT NULL,
  description TEXT NOT NULL,
  cost DECIMAL(10, 2) DEFAULT 0,
  performed_by VARCHAR(255),
  next_maintenance_date DATE,
  status ENUM('completed', 'pending', 'in_progress') DEFAULT 'completed',
  notes TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (machine_id) REFERENCES machines(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_machine_id (machine_id),
  INDEX idx_maintenance_date (maintenance_date),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
