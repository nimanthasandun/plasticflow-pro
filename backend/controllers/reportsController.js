const db = require('../config/db');

// @desc    Get production summary report
// @route   GET /api/reports/production
// @access  Private
exports.getProductionReport = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        let query = `
      SELECT 
        DATE(job_date) as date,
        COUNT(*) as total_jobs,
        SUM(good_qty) as total_good,
        SUM(damage_qty) as total_damage,
        SUM(good_qty + damage_qty) as total_produced
      FROM production_jobs
      WHERE 1=1
    `;

        const params = [];

        if (start_date) {
            query += ' AND job_date >= ?';
            params.push(start_date);
        }

        if (end_date) {
            query += ' AND job_date <= ?';
            params.push(end_date);
        }

        query += ' GROUP BY DATE(job_date) ORDER BY date DESC';

        const [report] = await db.query(query, params);

        res.status(200).json({
            success: true,
            data: report
        });

    } catch (error) {
        console.error('Get production report error:', error);
        res.status(500).json({
            success: false,
            message: 'Error generating production report'
        });
    }
};

// @desc    Get sales summary report
// @route   GET /api/reports/sales
// @access  Private
exports.getSalesReport = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        let query = `
      SELECT 
        DATE(sale_date) as date,
        COUNT(*) as total_sales,
        SUM(CASE WHEN payment_method = 'cash' THEN total_amount ELSE 0 END) as cash_sales,
        SUM(CASE WHEN payment_method = 'credit' THEN total_amount ELSE 0 END) as credit_sales,
        SUM(total_amount) as total_amount
      FROM sales
      WHERE 1=1
    `;

        const params = [];

        if (start_date) {
            query += ' AND sale_date >= ?';
            params.push(start_date);
        }

        if (end_date) {
            query += ' AND sale_date <= ?';
            params.push(end_date);
        }

        query += ' GROUP BY DATE(sale_date) ORDER BY date DESC';

        const [report] = await db.query(query, params);

        res.status(200).json({
            success: true,
            data: report
        });

    } catch (error) {
        console.error('Get sales report error:', error);
        res.status(500).json({
            success: false,
            message: 'Error generating sales report'
        });
    }
};

// @desc    Get inventory summary report
// @route   GET /api/reports/inventory
// @access  Private
exports.getInventoryReport = async (req, res) => {
    try {
        const [rawMaterials] = await db.query(`
      SELECT 
        'raw' as type,
        COUNT(*) as total_items,
        SUM(current_stock) as total_stock,
        SUM(CASE WHEN current_stock < reorder_level THEN 1 ELSE 0 END) as low_stock_items
      FROM (
        SELECT 
          m.id,
          m.reorder_level,
          COALESCE(
            (SELECT SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE -quantity END)
             FROM material_transactions WHERE material_id = m.id), 0
          ) as current_stock
        FROM materials m
        WHERE m.type = 'raw'
      ) as material_stocks
    `);

        const [packingMaterials] = await db.query(`
      SELECT 
        'packing' as type,
        COUNT(*) as total_items,
        SUM(current_stock) as total_stock,
        SUM(CASE WHEN current_stock < reorder_level THEN 1 ELSE 0 END) as low_stock_items
      FROM (
        SELECT 
          m.id,
          m.reorder_level,
          COALESCE(
            (SELECT SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE -quantity END)
             FROM material_transactions WHERE material_id = m.id), 0
          ) as current_stock
        FROM materials m
        WHERE m.type = 'packing'
      ) as material_stocks
    `);

        const [finishedProducts] = await db.query(`
      SELECT 
        COUNT(*) as total_products,
        SUM(available_stock) as total_stock,
        SUM(total_produced) as total_produced
      FROM finished_products
    `);

        res.status(200).json({
            success: true,
            data: {
                rawMaterials: rawMaterials[0] || {},
                packingMaterials: packingMaterials[0] || {},
                finishedProducts: finishedProducts[0] || {}
            }
        });

    } catch (error) {
        console.error('Get inventory report error:', error);
        res.status(500).json({
            success: false,
            message: 'Error generating inventory report'
        });
    }
};

// @desc    Get financial summary
// @route   GET /api/reports/financial
// @access  Private
exports.getFinancialSummary = async (req, res) => {
    try {
        const [salesSummary] = await db.query(`
      SELECT 
        SUM(total_amount) as total_sales,
        SUM(CASE WHEN payment_method = 'cash' THEN total_amount ELSE 0 END) as cash_sales,
        SUM(CASE WHEN payment_method = 'credit' THEN total_amount ELSE 0 END) as credit_sales
      FROM sales
    `);

        const [maintenanceCost] = await db.query(`
      SELECT SUM(cost) as total FROM maintenance_records
    `);

        const [packingCost] = await db.query(`
      SELECT SUM(cost_amount) as total FROM packing_costs
    `);

        res.status(200).json({
            success: true,
            data: {
                sales: salesSummary[0],
                maintenanceCost: maintenanceCost[0].total || 0,
                packingCost: packingCost[0].total || 0
            }
        });

    } catch (error) {
        console.error('Get financial summary error:', error);
        res.status(500).json({
            success: false,
            message: 'Error generating financial summary'
        });
    }
};
