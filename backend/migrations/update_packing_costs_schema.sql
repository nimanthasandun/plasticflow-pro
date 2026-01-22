-- Add cost_amount column to packing_costs table
ALTER TABLE packing_costs 
ADD COLUMN cost_amount DECIMAL(10, 2) NOT NULL DEFAULT 0 AFTER date;

-- Add material_id to packing_costs table to specify which packing material to deduct from
ALTER TABLE packing_costs
ADD COLUMN material_id INT AFTER cost_amount,
ADD FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE RESTRICT;
