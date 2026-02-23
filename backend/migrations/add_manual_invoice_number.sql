-- Add manual invoice number support to sales table
-- This allows users to enter custom invoice numbers alongside auto-generated ones

-- Add manual_invoice_number column
ALTER TABLE sales 
ADD COLUMN manual_invoice_number VARCHAR(50) UNIQUE AFTER invoice_number;

-- Add index for faster lookups
CREATE INDEX idx_manual_invoice_number ON sales(manual_invoice_number);

-- Add comment to document the column
ALTER TABLE sales 
MODIFY COLUMN manual_invoice_number VARCHAR(50) UNIQUE COMMENT 'Optional user-entered invoice number, takes precedence over auto-generated invoice_number';
