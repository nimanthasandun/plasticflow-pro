const db = require('../config/db');

// Helper function to calculate current stock
async function getCurrentStock(materialId) {
  const [result] = await db.query(
    `SELECT 
      SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE 0 END) -
      SUM(CASE WHEN transaction_type = 'OUT' THEN quantity ELSE 0 END) as current_stock
    FROM material_transactions 
    WHERE material_id = ?`,
    [materialId]
  );
  return result[0].current_stock || 0;
}

// @desc    Get all materials with current stock
// @route   GET /api/materials
// @access  Private
exports.getAllMaterials = async (req, res) => {
  try {
    const { search, type } = req.query;

    let query = `
      SELECT 
        m.*,
        COALESCE(
          (SELECT SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE -quantity END)
           FROM material_transactions WHERE material_id = m.id), 0
        ) as current_stock,
        (SELECT purchase_price FROM material_transactions 
         WHERE material_id = m.id AND transaction_type = 'IN' 
         ORDER BY created_at DESC LIMIT 1) as last_purchase_price,
        (SELECT bp.name FROM material_transactions mt 
         JOIN business_partners bp ON mt.supplier_id = bp.id
         WHERE mt.material_id = m.id AND mt.transaction_type = 'IN'
         ORDER BY mt.created_at DESC LIMIT 1) as last_supplier
      FROM materials m
      WHERE 1=1
    `;

    const params = [];

    if (search) {
      query += ' AND (m.name LIKE ? OR m.code LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    if (type && type !== 'all') {
      query += ' AND m.type = ?';
      params.push(type);
    }

    query += ' ORDER BY m.created_at DESC';

    const [materials] = await db.query(query, params);

    res.status(200).json({
      success: true,
      count: materials.length,
      data: materials
    });

  } catch (error) {
    console.error('Get materials error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching materials'
    });
  }
};

// @desc    Get single material
// @route   GET /api/materials/:id
// @access  Private
exports.getMaterial = async (req, res) => {
  try {
    const [materials] = await db.query(
      `SELECT m.*,
        COALESCE(
          (SELECT SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE -quantity END)
           FROM material_transactions WHERE material_id = m.id), 0
        ) as current_stock
       FROM materials m WHERE m.id = ?`,
      [req.params.id]
    );

    if (materials.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    res.status(200).json({
      success: true,
      data: materials[0]
    });

  } catch (error) {
    console.error('Get material error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching material'
    });
  }
};

// @desc    Create new material (Define Material Code)
// @route   POST /api/materials
// @access  Private
exports.createMaterial = async (req, res) => {
  try {
    const { name, type, unit, reorder_level, description } = req.body;

    if (!name || !type || !unit) {
      return res.status(400).json({
        success: false,
        message: 'Name, type, and unit are required'
      });
    }

    // Auto-generate code based on type
    const typePrefix = type.toUpperCase();

    const [existingCodes] = await db.query(
      'SELECT code FROM materials WHERE type = ? ORDER BY code DESC LIMIT 1',
      [type]
    );

    let codeNumber = 1;
    if (existingCodes.length > 0) {
      const lastCode = existingCodes[0].code;
      const match = lastCode.match(/(\d+)$/);
      if (match) {
        codeNumber = parseInt(match[1]) + 1;
      }
    }

    const code = `${typePrefix}-${String(codeNumber).padStart(3, '0')}`;

    // Insert material
    const [result] = await db.query(
      `INSERT INTO materials (code, name, type, unit, reorder_level, description, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [code, name, type, unit, reorder_level || 0, description || null, req.user.id]
    );

    const [newMaterial] = await db.query(
      'SELECT * FROM materials WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Material created successfully',
      data: newMaterial[0]
    });

  } catch (error) {
    console.error('Create material error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating material'
    });
  }
};

// @desc    Update material
// @route   PUT /api/materials/:id
// @access  Private
exports.updateMaterial = async (req, res) => {
  try {
    const { name, type, unit, reorder_level, description } = req.body;

    const [existing] = await db.query(
      'SELECT id FROM materials WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    await db.query(
      `UPDATE materials 
       SET name = ?, type = ?, unit = ?, reorder_level = ?, description = ?
       WHERE id = ?`,
      [name, type, unit, reorder_level || 0, description || null, req.params.id]
    );

    const [updatedMaterial] = await db.query(
      'SELECT * FROM materials WHERE id = ?',
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      message: 'Material updated successfully',
      data: updatedMaterial[0]
    });

  } catch (error) {
    console.error('Update material error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating material'
    });
  }
};

// @desc    Delete material
// @route   DELETE /api/materials/:id
// @access  Private/Admin
exports.deleteMaterial = async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT id FROM materials WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Check if material has transactions
    const [transactions] = await db.query(
      'SELECT COUNT(*) as count FROM material_transactions WHERE material_id = ?',
      [req.params.id]
    );

    if (transactions[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete material with existing transactions'
      });
    }

    await db.query('DELETE FROM materials WHERE id = ?', [req.params.id]);

    res.status(200).json({
      success: true,
      message: 'Material deleted successfully'
    });

  } catch (error) {
    console.error('Delete material error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting material'
    });
  }
};

// @desc    Add inventory (Stock IN)
// @route   POST /api/materials/:id/add-stock
// @access  Private
exports.addStock = async (req, res) => {
  try {
    const { quantity, purchase_price, payment_method, supplier_id, transaction_date, notes } = req.body;

    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid quantity is required'
      });
    }

    // Verify material exists
    const [materials] = await db.query(
      'SELECT id FROM materials WHERE id = ?',
      [req.params.id]
    );

    if (materials.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Insert transaction
    await db.query(
      `INSERT INTO material_transactions 
       (material_id, transaction_type, quantity, purchase_price, payment_method, supplier_id, transaction_date, notes, created_by)
       VALUES (?, 'IN', ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.params.id,
        quantity,
        purchase_price || 0,
        payment_method || 'cash',
        supplier_id || null,
        transaction_date || new Date().toISOString().split('T')[0],
        notes || null,
        req.user.id
      ]
    );

    // Get updated stock
    const currentStock = await getCurrentStock(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Stock added successfully',
      data: {
        material_id: req.params.id,
        quantity_added: quantity,
        current_stock: currentStock
      }
    });

  } catch (error) {
    console.error('Add stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding stock'
    });
  }
};

// @desc    Remove inventory (Stock OUT)
// @route   POST /api/materials/:id/remove-stock
// @access  Private
exports.removeStock = async (req, res) => {
  try {
    const { quantity, notes } = req.body;

    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid quantity is required'
      });
    }

    // Check current stock
    const currentStock = await getCurrentStock(req.params.id);

    if (currentStock < quantity) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Available: ${currentStock}`
      });
    }

    // Insert transaction
    await db.query(
      `INSERT INTO material_transactions 
       (material_id, transaction_type, quantity, transaction_date, notes, created_by)
       VALUES (?, 'OUT', ?, ?, ?, ?)`,
      [
        req.params.id,
        quantity,
        new Date().toISOString().split('T')[0],
        notes || null,
        req.user.id
      ]
    );

    const newStock = await getCurrentStock(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Stock removed successfully',
      data: {
        material_id: req.params.id,
        quantity_removed: quantity,
        current_stock: newStock
      }
    });

  } catch (error) {
    console.error('Remove stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing stock'
    });
  }
};

// @desc    Get material transactions
// @route   GET /api/materials/:id/transactions
// @access  Private
exports.getMaterialTransactions = async (req, res) => {
  try {
    const [transactions] = await db.query(
      `SELECT mt.*, bp.name as supplier_name, u.name as created_by_name
       FROM material_transactions mt
       LEFT JOIN business_partners bp ON mt.supplier_id = bp.id
       LEFT JOIN users u ON mt.created_by = u.id
       WHERE mt.material_id = ?
       ORDER BY mt.transaction_date DESC, mt.created_at DESC`,
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions
    });

  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching transactions'
    });
  }
};

// @desc    Get all transactions across all materials
// @route   GET /api/materials/all-transactions
// @access  Private
exports.getAllTransactions = async (req, res) => {
  try {
    const [transactions] = await db.query(
      `SELECT 
        mt.*,
        m.code as material_code,
        m.name as material_name,
        bp.name as supplier_name,
        u.name as created_by_name
       FROM material_transactions mt
       JOIN materials m ON mt.material_id = m.id
       LEFT JOIN business_partners bp ON mt.supplier_id = bp.id
       LEFT JOIN users u ON mt.created_by = u.id
       WHERE mt.transaction_type = 'IN'
       ORDER BY mt.transaction_date DESC, mt.created_at DESC`
    );

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions
    });

  } catch (error) {
    console.error('Get all transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching transactions'
    });
  }
};

// @desc    Update transaction
// @route   PUT /api/materials/transactions/:id
// @access  Private
exports.updateTransaction = async (req, res) => {
  try {
    const { quantity, purchase_price, payment_method, supplier_id, transaction_date, notes } = req.body;

    // Check if transaction exists
    const [existing] = await db.query(
      'SELECT id, transaction_type FROM material_transactions WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    if (existing[0].transaction_type !== 'IN') {
      return res.status(400).json({
        success: false,
        message: 'Can only edit purchase (IN) transactions'
      });
    }

    // Update transaction
    await db.query(
      `UPDATE material_transactions 
       SET quantity = ?, purchase_price = ?, payment_method = ?, supplier_id = ?, 
           transaction_date = ?, notes = ?
       WHERE id = ?`,
      [quantity, purchase_price, payment_method || 'cash', supplier_id || null, transaction_date, notes || null, req.params.id]
    );

    // Get updated transaction
    const [updated] = await db.query(
      `SELECT mt.*, m.code as material_code, m.name as material_name, bp.name as supplier_name
       FROM material_transactions mt
       JOIN materials m ON mt.material_id = m.id
       LEFT JOIN business_partners bp ON mt.supplier_id = bp.id
       WHERE mt.id = ?`,
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      message: 'Transaction updated successfully',
      data: updated[0]
    });

  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating transaction'
    });
  }
};

// @desc    Delete transaction
// @route   DELETE /api/materials/transactions/:id
// @access  Private/Admin
exports.deleteTransaction = async (req, res) => {
  try {
    // Check if transaction exists
    const [existing] = await db.query(
      'SELECT id, transaction_type FROM material_transactions WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    if (existing[0].transaction_type !== 'IN') {
      return res.status(400).json({
        success: false,
        message: 'Can only delete purchase (IN) transactions'
      });
    }

    // Delete transaction
    await db.query('DELETE FROM material_transactions WHERE id = ?', [req.params.id]);

    res.status(200).json({
      success: true,
      message: 'Transaction deleted successfully'
    });

  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting transaction'
    });
  }
};

// @desc    Get supplier ledger (summary and transactions)
// @route   GET /api/materials/supplier-ledger
// @access  Private
exports.getSupplierLedger = async (req, res) => {
  try {
    const { supplier_id } = req.query;

    // If supplier_id is provided, return detailed transactions
    if (supplier_id) {
      const [transactions] = await db.query(
        `SELECT 
          mt.id,
          mt.quantity,
          mt.purchase_price,
          mt.payment_method,
          mt.transaction_date,
          mt.notes,
          m.code as material_code,
          m.name as material_name
         FROM material_transactions mt
         JOIN materials m ON mt.material_id = m.id
         WHERE mt.supplier_id = ? AND mt.transaction_type = 'IN'
         ORDER BY mt.transaction_date DESC, mt.created_at DESC`,
        [supplier_id]
      );

      return res.status(200).json({
        success: true,
        transactions: transactions
      });
    }

    // Otherwise, return supplier summary
    const [ledgers] = await db.query(
      `SELECT 
        bp.id as supplier_id,
        bp.name as supplier_name,
        COUNT(mt.id) as transaction_count,
        SUM(mt.quantity * mt.purchase_price) as total_amount,
        SUM(CASE WHEN mt.payment_method = 'cash' THEN mt.quantity * mt.purchase_price ELSE 0 END) as cash_amount,
        SUM(CASE WHEN mt.payment_method = 'credit' THEN mt.quantity * mt.purchase_price ELSE 0 END) as credit_amount
       FROM business_partners bp
       LEFT JOIN material_transactions mt ON bp.id = mt.supplier_id AND mt.transaction_type = 'IN'
       WHERE bp.is_supplier = TRUE
       GROUP BY bp.id, bp.name
       HAVING transaction_count > 0
       ORDER BY total_amount DESC`
    );

    res.status(200).json({
      success: true,
      count: ledgers.length,
      data: ledgers
    });

  } catch (error) {
    console.error('Get supplier ledger error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching supplier ledger'
    });
  }
};
// @desc    Get supplier ledger (summary and transactions)
// @route   GET /api/materials/supplier-ledger
// @access  Private
exports.getSupplierLedger = async (req, res) => {
  try {
    const { supplier_id } = req.query;

    // If supplier_id is provided, return detailed transactions
    if (supplier_id) {
      const [transactions] = await db.query(
        `SELECT 
          mt.id,
          mt.quantity,
          mt.purchase_price,
          mt.payment_method,
          mt.transaction_date,
          mt.notes,
          m.code as material_code,
          m.name as material_name
         FROM material_transactions mt
         JOIN materials m ON mt.material_id = m.id
         WHERE mt.supplier_id = ? AND mt.transaction_type = 'IN'
         ORDER BY mt.transaction_date DESC, mt.created_at DESC`,
        [supplier_id]
      );

      return res.status(200).json({
        success: true,
        transactions: transactions
      });
    }

    // Otherwise, return supplier summary with payment info
    const [ledgers] = await db.query(
      `SELECT 
        bp.id as supplier_id,
        bp.name as supplier_name,
        COUNT(DISTINCT mt.id) as transaction_count,
        COALESCE(SUM(mt.quantity * mt.purchase_price), 0) as total_amount,
        COALESCE(SUM(CASE WHEN mt.payment_method = 'cash' THEN mt.quantity * mt.purchase_price ELSE 0 END), 0) as cash_amount,
        COALESCE(SUM(CASE WHEN mt.payment_method = 'credit' THEN mt.quantity * mt.purchase_price ELSE 0 END), 0) as credit_amount,
        COALESCE(SUM(p.amount), 0) as total_paid,
        COALESCE(SUM(CASE WHEN mt.payment_method = 'credit' THEN mt.quantity * mt.purchase_price ELSE 0 END), 0) - COALESCE(SUM(p.amount), 0) as outstanding_balance
       FROM business_partners bp
       LEFT JOIN material_transactions mt ON bp.id = mt.supplier_id AND mt.transaction_type = 'IN'
       LEFT JOIN payments p ON bp.id = p.partner_id AND p.partner_type = 'supplier' AND p.payment_type = 'payment'
       WHERE bp.is_supplier = TRUE
       GROUP BY bp.id, bp.name
       HAVING transaction_count > 0
       ORDER BY outstanding_balance DESC, total_amount DESC`
    );

    res.status(200).json({
      success: true,
      count: ledgers.length,
      data: ledgers
    });

  } catch (error) {
    console.error('Get supplier ledger error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching supplier ledger'
    });
  }
};