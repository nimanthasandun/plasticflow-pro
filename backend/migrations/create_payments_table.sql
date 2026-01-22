-- Create payments table to track all payments and receipts
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  payment_date DATE NOT NULL,
  partner_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_type ENUM('payment', 'receipt') NOT NULL,
  reference_type ENUM('purchase', 'sale', 'other') DEFAULT 'other',
  reference_id INT,
  payment_method ENUM('cash', 'bank_transfer', 'cheque') DEFAULT 'cash',
  notes TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (partner_id) REFERENCES business_partners(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_payment_date (payment_date),
  INDEX idx_partner_id (partner_id),
  INDEX idx_payment_type (payment_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
