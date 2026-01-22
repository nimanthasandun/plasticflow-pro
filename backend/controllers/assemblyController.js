const db = require('../config/db');

// @desc    Create product assembly
// @route   POST /api/production/assemblies
// @access  Private
exports.createAssembly = async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const {
            assembly_date,
            new_product_name,
            components, // Array of { product_id, quantity }
            quantity,
            notes
        } = req.body;

        // Validation
        if (!new_product_name || !components || components.length === 0 || !quantity) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Product name, components, and quantity are required'
            });
        }

        // Generate product code for new assembled product
        const [lastProduct] = await connection.query(
            'SELECT product_code FROM finished_products WHERE product_code LIKE "ASM-%" ORDER BY id DESC LIMIT 1'
        );

        let nextNumber = 1;
        if (lastProduct.length > 0 && lastProduct[0].product_code) {
            const match = lastProduct[0].product_code.match(/ASM-(\d+)/);
            if (match) {
                nextNumber = parseInt(match[1]) + 1;
            }
        }

        const product_code = `ASM-${String(nextNumber).padStart(4, '0')}`;

        // Validate component stock availability
        for (const component of components) {
            const [product] = await connection.query(
                'SELECT id, name, available_stock FROM finished_products WHERE id = ?',
                [component.product_id]
            );

            if (product.length === 0) {
                await connection.rollback();
                return res.status(404).json({
                    success: false,
                    message: `Product with ID ${component.product_id} not found`
                });
            }

            const totalNeeded = component.quantity * quantity;
            if (product[0].available_stock < totalNeeded) {
                await connection.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for ${product[0].name}. Available: ${product[0].available_stock}, Needed: ${totalNeeded}`
                });
            }
        }

        // Create or update assembled product
        const [existingProduct] = await connection.query(
            'SELECT id FROM finished_products WHERE name = ?',
            [new_product_name]
        );

        let assembled_product_id;
        if (existingProduct.length > 0) {
            assembled_product_id = existingProduct[0].id;

            // Update stock
            await connection.query(
                `UPDATE finished_products 
         SET total_produced = total_produced + ?,
             available_stock = available_stock + ?
         WHERE id = ?`,
                [quantity, quantity, assembled_product_id]
            );
        } else {
            // Create new product
            const [productResult] = await connection.query(
                `INSERT INTO finished_products (name, product_code, total_produced, available_stock)
         VALUES (?, ?, ?, ?)`,
                [new_product_name, product_code, quantity, quantity]
            );
            assembled_product_id = productResult.insertId;
        }

        // Create assembly record
        const [assemblyResult] = await connection.query(
            `INSERT INTO product_assemblies (assembly_date, assembled_product_id, quantity, notes, created_by)
       VALUES (?, ?, ?, ?, ?)`,
            [assembly_date || new Date().toISOString().split('T')[0], assembled_product_id, quantity, notes || null, req.user.id]
        );

        const assembly_id = assemblyResult.insertId;

        // Process components
        for (const component of components) {
            const totalUsed = component.quantity * quantity;

            // Create assembly component record
            await connection.query(
                `INSERT INTO product_assembly_components (assembly_id, component_product_id, quantity_used)
         VALUES (?, ?, ?)`,
                [assembly_id, component.product_id, totalUsed]
            );

            // Deduct from component stock
            await connection.query(
                `UPDATE finished_products 
         SET available_stock = available_stock - ?
         WHERE id = ?`,
                [totalUsed, component.product_id]
            );
        }

        await connection.commit();

        // Get created assembly with details
        const [newAssembly] = await connection.query(
            `SELECT 
        pa.*,
        fp.name as product_name,
        fp.product_code
       FROM product_assemblies pa
       JOIN finished_products fp ON pa.assembled_product_id = fp.id
       WHERE pa.id = ?`,
            [assembly_id]
        );

        res.status(201).json({
            success: true,
            message: 'Product assembly created successfully',
            data: newAssembly[0]
        });

    } catch (error) {
        await connection.rollback();
        console.error('Create assembly error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating product assembly',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    } finally {
        connection.release();
    }
};

// @desc    Get all assemblies
// @route   GET /api/production/assemblies
// @access  Private
exports.getAllAssemblies = async (req, res) => {
    try {
        const [assemblies] = await db.query(
            `SELECT 
        pa.*,
        fp.name as product_name,
        fp.product_code
       FROM product_assemblies pa
       JOIN finished_products fp ON pa.assembled_product_id = fp.id
       ORDER BY pa.assembly_date DESC, pa.created_at DESC`
        );

        res.status(200).json({
            success: true,
            count: assemblies.length,
            data: assemblies
        });

    } catch (error) {
        console.error('Get assemblies error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching assemblies'
        });
    }
};

// @desc    Get assembly details with components
// @route   GET /api/production/assemblies/:id
// @access  Private
exports.getAssembly = async (req, res) => {
    try {
        const [assemblies] = await db.query(
            `SELECT 
        pa.*,
        fp.name as product_name,
        fp.product_code
       FROM product_assemblies pa
       JOIN finished_products fp ON pa.assembled_product_id = fp.id
       WHERE pa.id = ?`,
            [req.params.id]
        );

        if (assemblies.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Assembly not found'
            });
        }

        // Get components
        const [components] = await db.query(
            `SELECT 
        pac.*,
        fp.name as component_name,
        fp.product_code as component_code
       FROM product_assembly_components pac
       JOIN finished_products fp ON pac.component_product_id = fp.id
       WHERE pac.assembly_id = ?`,
            [req.params.id]
        );

        res.status(200).json({
            success: true,
            data: {
                ...assemblies[0],
                components
            }
        });

    } catch (error) {
        console.error('Get assembly error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching assembly'
        });
    }
};
