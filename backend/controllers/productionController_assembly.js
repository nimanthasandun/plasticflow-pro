
// @desc    Assemble products (combine multiple products into one)
// @route   POST /api/production/assemble-products
// @access  Private
exports.assembleProducts = async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const { assembly_date, new_product_name, quantity_to_assemble, components, notes } = req.body;

        // Validation
        if (!assembly_date || !new_product_name || !quantity_to_assemble || !components || components.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Required fields: assembly_date, new_product_name, quantity_to_assemble, components'
            });
        }

        const quantityInt = parseInt(quantity_to_assemble);
        if (quantityInt <= 0) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Quantity to assemble must be greater than 0'
            });
        }

        // Check or create the assembled product
        let assembledProductId = null;
        const [existingProduct] = await connection.query(
            'SELECT id, available_stock FROM finished_products WHERE name = ?',
            [new_product_name]
        );

        if (existingProduct.length > 0) {
            assembledProductId = existingProduct[0].id;
        } else {
            // Create new product
            const [productResult] = await connection.query(
                `INSERT INTO finished_products (name, total_produced, available_stock)
         VALUES (?, ?, ?)`,
                [new_product_name, quantityInt, quantityInt]
            );
            assembledProductId = productResult.insertId;
        }

        // Validate and deduct component products
        for (const component of components) {
            const componentId = parseInt(component.product_id);
            const quantityUsed = parseInt(component.quantity_per_assembly) * quantityInt;

            // Check component stock
            const [componentProduct] = await connection.query(
                'SELECT id, name, available_stock FROM finished_products WHERE id = ?',
                [componentId]
            );

            if (componentProduct.length === 0) {
                await connection.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Component product with ID ${componentId} not found`
                });
            }

            if (componentProduct[0].available_stock < quantityUsed) {
                await connection.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for ${componentProduct[0].name}. Available: ${componentProduct[0].available_stock}, Required: ${quantityUsed}`
                });
            }

            // Deduct component stock
            await connection.query(
                `UPDATE finished_products 
         SET available_stock = available_stock - ?
         WHERE id = ?`,
                [quantityUsed, componentId]
            );
        }

        // Update assembled product stock if it already existed
        if (existingProduct.length > 0) {
            await connection.query(
                `UPDATE finished_products 
         SET available_stock = available_stock + ?,
             total_produced = total_produced + ?
         WHERE id = ?`,
                [quantityInt, quantityInt, assembledProductId]
            );
        }

        // Create assembly record
        const [assemblyResult] = await connection.query(
            `INSERT INTO product_assemblies (assembly_date, assembled_product_id, quantity_assembled, notes, created_by)
       VALUES (?, ?, ?, ?, ?)`,
            [assembly_date, assembledProductId, quantityInt, notes || null, req.user.id]
        );

        const assemblyId = assemblyResult.insertId;

        // Record component usage
        for (const component of components) {
            const componentId = parseInt(component.product_id);
            const quantityUsed = parseInt(component.quantity_per_assembly) * quantityInt;

            await connection.query(
                `INSERT INTO product_assembly_components (assembly_id, component_product_id, quantity_used)
         VALUES (?, ?, ?)`,
                [assemblyId, componentId, quantityUsed]
            );
        }

        await connection.commit();

        // Get the created assembly with details
        const [newAssembly] = await connection.query(
            `SELECT 
        pa.*,
        fp.name as assembled_product_name,
        fp.product_code as assembled_product_code,
        u.name as created_by_name
       FROM product_assemblies pa
       LEFT JOIN finished_products fp ON pa.assembled_product_id = fp.id
       LEFT JOIN users u ON pa.created_by = u.id
       WHERE pa.id = ?`,
            [assemblyId]
        );

        const [components_used] = await connection.query(
            `SELECT 
        pac.*,
        fp.name as component_name,
        fp.product_code as component_code
       FROM product_assembly_components pac
       JOIN finished_products fp ON pac.component_product_id = fp.id
       WHERE pac.assembly_id = ?`,
            [assemblyId]
        );

        newAssembly[0].components = components_used;

        res.status(201).json({
            success: true,
            message: 'Products assembled successfully',
            data: newAssembly[0]
        });

    } catch (error) {
        await connection.rollback();
        console.error('Assemble products error:', error);
        res.status(500).json({
            success: false,
            message: 'Error assembling products',
            error: error.message
        });
    } finally {
        connection.release();
    }
};
