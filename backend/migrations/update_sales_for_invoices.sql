-- Update sales table to support invoice features
-- Add invoice number, discount, tax, and payment tracking fields

-- Add new columns to sales table
ALTER TABLE sales 
ADD COLUMN invoice_number VARCHAR(50) UNIQUE AFTER id,
ADD COLUMN discount_amount DECIMAL(10, 2) DEFAULT 0 AFTER total_amount,
ADD COLUMN tax_amount DECIMAL(10, 2) DEFAULT 0 AFTER discount_amount,
ADD COLUMN grand_total DECIMAL(10, 2) NOT NULL AFTER tax_amount,
ADD COLUMN paid_amount DECIMAL(10, 2) DEFAULT 0 AFTER grand_total,
ADD COLUMN balance_due DECIMAL(10, 2) DEFAULT 0 AFTER paid_amount;

-- Add index for invoice number lookup
CREATE INDEX idx_invoice_number ON sales(invoice_number);

-- Add index for balance due to quickly find unpaid invoices
CREATE INDEX idx_balance_due ON sales(balance_due);

-- Update existing records to set grand_total = total_amount and balance_due based on payment_status
UPDATE sales 
SET grand_total = total_amount,
    paid_amount = CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END,
    balance_due = CASE WHEN payment_status = 'paid' THEN 0 ELSE total_amount END
WHERE grand_total IS NULL OR grand_total = 0;
