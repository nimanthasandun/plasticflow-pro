const db = require('../config/db');

// @desc    Get all suppliers
// @route   GET /api/suppliers
// @access  Private
exports.getAllSuppliers = async (req, res) => {
  try {
    const { search, status } = req.query;
    
    let query = 'SELECT * FROM suppliers WHERE 1=1';
    const params = [];

    // Search filter
    if (search) {
      query += ' AND (name LIKE ? OR contact_person LIKE ? OR email LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Status filter
    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC';

    const [suppliers] = await db.query(query, params);

    res.status(200).json({
      success: true,
      count: suppliers.length,
      data: suppliers
    });

  } catch (error) {
    console.error('Get suppliers error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching suppliers'
    });
  }
};

// @desc    Get single supplier
// @route   GET /api/suppliers/:id
// @access  Private
exports.getSupplier = async (req, res) => {
  try {
    const [suppliers] = await db.query(
      'SELECT * FROM suppliers WHERE id = ?',
      [req.params.id]
    );

    if (suppliers.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    res.status(200).json({
      success: true,
      data: suppliers[0]
    });

  } catch (error) {
    console.error('Get supplier error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching supplier'
    });
  }
};

// @desc    Create new supplier
// @route   POST /api/suppliers
// @access  Private
exports.createSupplier = async (req, res) => {
  try {
    const {
      name,
      contact_person,
      phone,
      email,
      address,
      city,
      status,
      payment_terms
    } = req.body;

    // Validation
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Supplier name is required'
      });
    }

    // Check if supplier with same name already exists
    const [existing] = await db.query(
      'SELECT id FROM suppliers WHERE name = ?',
      [name]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Supplier with this name already exists'
      });
    }

    // Insert supplier
    const [result] = await db.query(
      `INSERT INTO suppliers 
       (name, contact_person, phone, email, address, city, status, payment_terms, created_by) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        contact_person || null,
        phone || null,
        email || null,
        address || null,
        city || null,
        status || 'active',
        payment_terms || null,
        req.user.id
      ]
    );

    // Get the created supplier
    const [newSupplier] = await db.query(
      'SELECT * FROM suppliers WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Supplier created successfully',
      data: newSupplier[0]
    });

  } catch (error) {
    console.error('Create supplier error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating supplier'
    });
  }
};

// @desc    Update supplier
// @route   PUT /api/suppliers/:id
// @access  Private
exports.updateSupplier = async (req, res) => {
  try {
    const {
      name,
      contact_person,
      phone,
      email,
      address,
      city,
      status,
      payment_terms
    } = req.body;

    // Check if supplier exists
    const [existing] = await db.query(
      'SELECT id FROM suppliers WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Update supplier
    await db.query(
      `UPDATE suppliers 
       SET name = ?, contact_person = ?, phone = ?, email = ?, 
           address = ?, city = ?, status = ?, payment_terms = ?
       WHERE id = ?`,
      [
        name,
        contact_person || null,
        phone || null,
        email || null,
        address || null,
        city || null,
        status || 'active',
        payment_terms || null,
        req.params.id
      ]
    );

    // Get updated supplier
    const [updatedSupplier] = await db.query(
      'SELECT * FROM suppliers WHERE id = ?',
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      message: 'Supplier updated successfully',
      data: updatedSupplier[0]
    });

  } catch (error) {
    console.error('Update supplier error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating supplier'
    });
  }
};

// @desc    Delete supplier
// @route   DELETE /api/suppliers/:id
// @access  Private/Admin
exports.deleteSupplier = async (req, res) => {
  try {
    // Check if supplier exists
    const [existing] = await db.query(
      'SELECT id FROM suppliers WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Check if supplier is used in any purchase orders
    const [purchaseOrders] = await db.query(
      'SELECT COUNT(*) as count FROM purchase_orders WHERE supplier_id = ?',
      [req.params.id]
    );

    if (purchaseOrders[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete supplier. It is linked to purchase orders. Consider marking it as inactive instead.'
      });
    }

    // Delete supplier
    await db.query('DELETE FROM suppliers WHERE id = ?', [req.params.id]);

    res.status(200).json({
      success: true,
      message: 'Supplier deleted successfully'
    });

  } catch (error) {
    console.error('Delete supplier error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting supplier'
    });
  }
};

// @desc    Get supplier statistics
// @route   GET /api/suppliers/stats
// @access  Private
exports.getSupplierStats = async (req, res) => {
  try {
    // Total suppliers
    const [total] = await db.query(
      'SELECT COUNT(*) as count FROM suppliers'
    );

    // Active suppliers
    const [active] = await db.query(
      'SELECT COUNT(*) as count FROM suppliers WHERE status = "active"'
    );

    // Inactive suppliers
    const [inactive] = await db.query(
      'SELECT COUNT(*) as count FROM suppliers WHERE status = "inactive"'
    );

    res.status(200).json({
      success: true,
      data: {
        total: total[0].count,
        active: active[0].count,
        inactive: inactive[0].count
      }
    });

  } catch (error) {
    console.error('Get supplier stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching supplier statistics'
    });
  }
};