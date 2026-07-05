const db = require('../config/db');

// @desc    Get all partners (suppliers/customers)
// @route   GET /api/partners
// @access  Private
exports.getAllPartners = async (req, res) => {
  try {
    const { search, type, status } = req.query;

    let query = 'SELECT * FROM business_partners WHERE 1=1';
    const params = [];

    if (type === 'supplier') {
      query += ' AND is_supplier = TRUE';
    } else if (type === 'customer') {
      query += ' AND is_customer = TRUE';
    }

    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }

    if (search) {
      query += ' AND (name LIKE ? OR contact_person LIKE ? OR email LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY created_at DESC';

    const [partners] = await db.query(query, params);

    res.status(200).json({
      success: true,
      count: partners.length,
      data: partners
    });

  } catch (error) {
    console.error('Get partners error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching partners'
    });
  }
};

// @desc    Get single partner
// @route   GET /api/partners/:id
// @access  Private
exports.getPartner = async (req, res) => {
  try {
    const [partners] = await db.query(
      'SELECT * FROM business_partners WHERE id = ?',
      [req.params.id]
    );

    if (partners.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Partner not found'
      });
    }

    res.status(200).json({
      success: true,
      data: partners[0]
    });

  } catch (error) {
    console.error('Get partner error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching partner'
    });
  }
};

// @desc    Create new partner
// @route   POST /api/partners
// @access  Private
exports.createPartner = async (req, res) => {
  try {
    const {
      name,
      contact_person,
      phone,
      email,
      address,
      city,
      is_supplier,
      is_customer
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Name is required'
      });
    }

    const [result] = await db.query(
      `INSERT INTO business_partners 
       (name, contact_person, phone, email, address, is_supplier, is_customer, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        contact_person || null,
        phone || null,
        email || null,
        address || null,
        is_supplier || false,
        is_customer || false,
        req.user.id
      ]
    );

    const [newPartner] = await db.query(
      'SELECT * FROM business_partners WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Partner created successfully',
      data: newPartner[0]
    });

  } catch (error) {
    console.error('Create partner error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating partner'
    });
  }
};

// @desc    Update partner
// @route   PUT /api/partners/:id
// @access  Private
exports.updatePartner = async (req, res) => {
  try {
    const {
      name,
      contact_person,
      phone,
      email,
      address,
      is_supplier,
      is_customer
    } = req.body;

    const [existing] = await db.query(
      'SELECT id FROM business_partners WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Partner not found'
      });
    }

    await db.query(
      `UPDATE business_partners 
       SET name = ?, contact_person = ?, phone = ?, email = ?,
           address = ?, is_supplier = ?, is_customer = ?
       WHERE id = ?`,
      [
        name,
        contact_person || null,
        phone || null,
        email || null,
        address || null,
        is_supplier || false,
        is_customer || false,
        req.params.id
      ]
    );

    const [updatedPartner] = await db.query(
      'SELECT * FROM business_partners WHERE id = ?',
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      message: 'Partner updated successfully',
      data: updatedPartner[0]
    });

  } catch (error) {
    console.error('Update partner error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating partner'
    });
  }
};

// @desc    Delete partner
// @route   DELETE /api/partners/:id
// @access  Private/Admin
exports.deletePartner = async (req, res) => {
  try {
    const [existing] = await db.query(
      'SELECT id FROM business_partners WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Partner not found'
      });
    }

    await db.query('DELETE FROM business_partners WHERE id = ?', [req.params.id]);

    res.status(200).json({
      success: true,
      message: 'Partner deleted successfully'
    });

  } catch (error) {
    console.error('Delete partner error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting partner'
    });
  }
};

// @desc    Record supplier payment
// @route   POST /api/partners/:id/payment
// @access  Private
exports.recordPayment = async (req, res) => {
  try {
    const { amount, payment_date, payment_method, reference_number, notes } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid payment amount is required'
      });
    }

    // Verify partner exists and is a supplier
    const [partner] = await db.query(
      'SELECT id, name, is_supplier FROM business_partners WHERE id = ?',
      [req.params.id]
    );

    if (partner.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Partner not found'
      });
    }

    if (!partner[0].is_supplier) {
      return res.status(400).json({
        success: false,
        message: 'This partner is not a supplier'
      });
    }

    // Insert payment record
    await db.query(
      `INSERT INTO payments 
       (partner_id, partner_type, amount, payment_type, payment_date, payment_method, reference_no, notes, created_by)
       VALUES (?, 'supplier', ?, 'payment', ?, ?, ?, ?, ?)`,
      [
        req.params.id,
        amount,
        payment_date || new Date().toISOString().split('T')[0],
        payment_method || 'cash',
        reference_number || null,
        notes || null,
        req.user.id
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully'
    });

  } catch (error) {
    console.error('Record payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error recording payment'
    });
  }
};

// @desc    Get payment history for supplier
// @route   GET /api/partners/:id/payments
// @access  Private
// @desc    Get payment history for supplier
// @route   GET /api/partners/:id/payments
// @access  Private
exports.getPaymentHistory = async (req, res) => {
  try {
    const [payments] = await db.query(
      `SELECT p.id, p.partner_id as supplier_id, p.amount, p.payment_date, p.payment_method, 
              p.reference_no as reference_number, p.notes, p.created_by, p.created_at, 
              u.name as created_by_name
       FROM payments p
       LEFT JOIN users u ON p.created_by = u.id
       WHERE p.partner_id = ? AND p.partner_type = 'supplier' AND p.payment_type = 'payment'
       ORDER BY p.payment_date DESC, p.created_at DESC`,
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });

  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment history'
    });
  }
};