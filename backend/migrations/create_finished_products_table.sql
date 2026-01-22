-- Create finished_products table if it doesn't exist
CREATE TABLE IF NOT EXISTS finished_products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  product_code VARCHAR(50) UNIQUE,
  mold_id INT,
  total_produced INT DEFAULT 0,
  available_stock INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (mold_id) REFERENCES molds(id) ON DELETE SET NULL,
  INDEX idx_product_code (product_code),
  INDEX idx_mold_id (mold_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
