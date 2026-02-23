const db = require('../config/db');

// @desc    Get packing materials
// @route   GET /api/packing/materials
// @access  Private
exports.getPackingMaterials = async (req, res) => {
    try {
        const [materials] = await db.query(`
      SELECT 
        m.id,
        m.code,
        m.name,
        m.unit,
        m.reorder_level,
        COALESCE(
          (SELECT SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE -quantity END)
           FROM material_transactions WHERE material_id = m.id), 0
        ) as current_stock,
        (SELECT purchase_price FROM material_transactions 
         WHERE material_id = m.id AND transaction_type = 'IN' 
         ORDER BY created_at DESC LIMIT 1) as last_purchase_price
      FROM materials m
      WHERE m.type = 'packing'
      ORDER BY m.name ASC
    `);

        res.status(200).json({
            success: true,
            count: materials.length,
            data: materials
        });

    } catch (error) {
        console.error('Get packing materials error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching packing materials'
        });
    }
};

// @desc    Get packing cost records
// @route   GET /api/packing/costs
// @access  Private
exports.getPackingCosts = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        let query = `
      SELECT 
        pc.*,
        m.name as material_name,
        m.code as material_code,
        m.unit as material_unit,
        u.name as created_by_name
      FROM packing_costs pc
      LEFT JOIN materials m ON pc.material_id = m.id
      LEFT JOIN users u ON pc.created_by = u.id
      WHERE 1=1
    `;

        const params = [];

        if (start_date) {
            query += ' AND pc.date >= ?';
            params.push(start_date);
        }

        if (end_date) {
            query += ' AND pc.date <= ?';
            params.push(end_date);
        }

        query += ' ORDER BY pc.date DESC, pc.created_at DESC LIMIT 50';

        const [costs] = await db.query(query, params);

        res.status(200).json({
            success: true,
            count: costs.length,
            data: costs
        });

    } catch (error) {
        console.error('Get packing costs error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching packing costs'
        });
    }
};

// @desc    Create packing cost record
// @route   POST /api/packing/costs
// @access  Private
exports.createPackingCost = async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const { date, cost_amount, material_id, notes } = req.body;

        // Validation
        if (!date || !cost_amount || !material_id) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Required fields: date, cost_amount, material_id'
            });
        }

        const costAmount = parseFloat(cost_amount);
        const materialIdInt = parseInt(material_id);

        if (costAmount <= 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Cost amount must be greater than 0'
            });
        }

        // Check if material exists and is a packing material
        const [materialCheck] = await connection.query(`
      SELECT 
        m.id, 
        m.type, 
        m.unit, 
        m.name,
        COALESCE(
          (SELECT SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE -quantity END)
           FROM material_transactions WHERE material_id = m.id), 0
        ) as current_stock
      FROM materials m 
      WHERE m.id = ?
    `, [materialIdInt]);

        if (materialCheck.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: `Material with ID ${materialIdInt} not found`
            });
        }

        if (materialCheck[0].type !== 'packing') {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: `Material is not a packing material`
            });
        }

        // Check if there's enough stock
        if (materialCheck[0].current_stock < costAmount) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: `Insufficient stock for ${materialCheck[0].name}. Available: ${materialCheck[0].current_stock} ${materialCheck[0].unit}`
            });
        }

        // Insert packing cost record
        const [costResult] = await connection.query(`
      INSERT INTO packing_costs (date, cost_amount, material_id, notes, created_by)
      VALUES (?, ?, ?, ?, ?)
    `, [date, costAmount, materialIdInt, notes || null, req.user.id]);

        const packingCostId = costResult.insertId;

        // Insert into packing_cost_materials for tracking
        await connection.query(`
      INSERT INTO packing_cost_materials (packing_cost_id, material_id, quantity)
      VALUES (?, ?, ?)
    `, [packingCostId, materialIdInt, costAmount]);

        // Create OUT transaction to deduct from stock
        await connection.query(`
      INSERT INTO material_transactions 
      (material_id, transaction_type, quantity, reference_type, reference_id, transaction_date, created_by)
      VALUES (?, 'OUT', ?, 'PACKING', ?, ?, ?)
    `, [materialIdInt, costAmount, packingCostId, date, req.user.id]);

        await connection.commit();

        // Get the created record
        const [newCost] = await connection.query(`
      SELECT 
        pc.*,
        m.name as material_name,
        m.code as material_code,
        m.unit as material_unit,
        u.name as created_by_name
      FROM packing_costs pc
      LEFT JOIN materials m ON pc.material_id = m.id
      LEFT JOIN users u ON pc.created_by = u.id
      WHERE pc.id = ?
    `, [packingCostId]);

        res.status(201).json({
            success: true,
            message: 'Packing cost recorded successfully',
            data: newCost[0]
        });

    } catch (error) {
        await connection.rollback();
        console.error('Create packing cost error:', error);
        res.status(500).json({
            success: false,
            message: 'Error recording packing cost',
            error: error.message
        });
    } finally {
        connection.release();
    }
};

// @desc    Get finished products for production output
// @route   GET /api/packing/finished-products
// @access  Private
exports.getFinishedProducts = async (req, res) => {
    try {
        const [products] = await db.query(`
      SELECT 
        id,
        product_code,
        name,
        available_stock
      FROM finished_products
      WHERE available_stock > 0
      ORDER BY name ASC
    `);

        res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });

    } catch (error) {
        console.error('Get finished products error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching finished products'
        });
    }
};

// @desc    Get production output records
// @route   GET /api/packing/production-outputs
// @access  Private
exports.getProductionOutputs = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        let query = `
      SELECT 
        po.*,
        m.name as packing_material_name,
        m.code as packing_material_code,
        m.unit as packing_material_unit,
        fp.name as product_name,
        fp.product_code,
        u.name as created_by_name
      FROM production_outputs po
      LEFT JOIN materials m ON po.packing_material_id = m.id
      LEFT JOIN finished_products fp ON po.product_id = fp.id
      LEFT JOIN users u ON po.created_by = u.id
      WHERE 1=1
    `;

        const params = [];

        if (start_date) {
            query += ' AND po.date >= ?';
            params.push(start_date);
        }

        if (end_date) {
            query += ' AND po.date <= ?';
            params.push(end_date);
        }

        query += ' ORDER BY po.date DESC, po.created_at DESC LIMIT 100';

        const [outputs] = await db.query(query, params);

        res.status(200).json({
            success: true,
            count: outputs.length,
            data: outputs
        });

    } catch (error) {
        console.error('Get production outputs error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching production outputs'
        });
    }
};

// @desc    Create production output record
// @route   POST /api/packing/production-outputs
// @access  Private
exports.createProductionOutput = async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const { date, packing_material_id, product_id, product_quantity, cost, notes } = req.body;

        // Validation
        if (!date || !packing_material_id || !product_id || !product_quantity || !cost) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Required fields: date, packing_material_id, product_id, product_quantity, cost'
            });
        }

        const packingMaterialId = parseInt(packing_material_id);
        const productId = parseInt(product_id);
        const productQty = parseInt(product_quantity);
        const costAmount = parseFloat(cost);

        if (productQty <= 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Product quantity must be greater than 0'
            });
        }

        if (costAmount <= 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Cost must be greater than 0'
            });
        }

        // Check if packing material exists and is a packing type
        const [materialCheck] = await connection.query(`
      SELECT 
        m.id, 
        m.type, 
        m.unit, 
        m.name,
        COALESCE(
          (SELECT SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE -quantity END)
           FROM material_transactions WHERE material_id = m.id), 0
        ) as current_stock
      FROM materials m 
      WHERE m.id = ?
    `, [packingMaterialId]);

        if (materialCheck.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: `Packing material with ID ${packingMaterialId} not found`
            });
        }

        if (materialCheck[0].type !== 'packing') {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: `Material is not a packing material`
            });
        }

        // Check if there's enough stock
        if (materialCheck[0].current_stock < costAmount) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: `Insufficient stock for ${materialCheck[0].name}. Available: ${materialCheck[0].current_stock} ${materialCheck[0].unit}`
            });
        }

        // Check if product exists
        const [productCheck] = await connection.query(`
      SELECT id, name FROM finished_products WHERE id = ?
    `, [productId]);

        if (productCheck.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: `Product with ID ${productId} not found`
            });
        }

        // Insert production output record
        const [outputResult] = await connection.query(`
      INSERT INTO production_outputs 
      (date, packing_material_id, product_id, product_quantity, cost, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [date, packingMaterialId, productId, productQty, costAmount, notes || null, req.user.id]);

        const productionOutputId = outputResult.insertId;

        // Create OUT transaction to deduct from packing material stock
        await connection.query(`
      INSERT INTO material_transactions 
      (material_id, transaction_type, quantity, reference_type, reference_id, transaction_date, created_by)
      VALUES (?, 'OUT', ?, 'PRODUCTION_OUTPUT', ?, ?, ?)
    `, [packingMaterialId, costAmount, productionOutputId, date, req.user.id]);

        await connection.commit();

        // Get the created record with joined data
        const [newOutput] = await connection.query(`
      SELECT 
        po.*,
        m.name as packing_material_name,
        m.code as packing_material_code,
        m.unit as packing_material_unit,
        fp.name as product_name,
        fp.product_code,
        u.name as created_by_name
      FROM production_outputs po
      LEFT JOIN materials m ON po.packing_material_id = m.id
      LEFT JOIN finished_products fp ON po.product_id = fp.id
      LEFT JOIN users u ON po.created_by = u.id
      WHERE po.id = ?
    `, [productionOutputId]);

        res.status(201).json({
            success: true,
            message: 'Production output recorded successfully',
            data: newOutput[0]
        });

    } catch (error) {
        await connection.rollback();
        console.error('Create production output error:', error);
        res.status(500).json({
            success: false,
            message: 'Error recording production output',
            error: error.message
        });
    } finally {
        connection.release();
    }
};

