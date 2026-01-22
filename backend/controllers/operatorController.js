const db = require('../config/db');

// @desc    Get all operators
// @route   GET /api/operators
// @access  Private
exports.getAllOperators = async (req, res) => {
  try {
    const { status } = req.query;

    let query = 'SELECT * FROM operators WHERE 1=1';
    const params = [];

    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY name ASC';

    const [operators] = await db.query(query, params);

    res.status(200).json({
      success: true,
      count: operators.length,
      data: operators
    });

  } catch (error) {
    console.error('Get operators error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching operators'
    });
  }
};

// @desc    Create operator
// @route   POST /api/operators
// @access  Private
exports.createOperator = async (req, res) => {
  try {
    const { name, phone } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Operator name is required'
      });
    }

    // Generate operator code
    const [lastOperator] = await db.query(
      'SELECT operator_code FROM operators ORDER BY id DESC LIMIT 1'
    );

    let nextNumber = 1;
    if (lastOperator.length > 0 && lastOperator[0].operator_code) {
      const match = lastOperator[0].operator_code.match(/OP-(\d+)/);
      if (match) {
        nextNumber = parseInt(match[1]) + 1;
      }
    }

    const operator_code = `OP-${String(nextNumber).padStart(3, '0')}`;

    // Insert operator
    const [result] = await db.query(
      'INSERT INTO operators (name, operator_code, phone, created_by) VALUES (?, ?, ?, ?)',
      [name, operator_code, phone || null, req.user?.id || null]
    );

    const [newOperator] = await db.query(
      'SELECT * FROM operators WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Operator created successfully',
      data: newOperator[0]
    });

  } catch (error) {
    console.error('Create operator error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sqlMessage: error.sqlMessage,
      sql: error.sql
    });
    res.status(500).json({
      success: false,
      message: 'Error creating operator',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update operator
// @route   PUT /api/operators/:id
// @access  Private
exports.updateOperator = async (req, res) => {
  try {
    const { name, phone, status } = req.body;

    const [existing] = await db.query(
      'SELECT id FROM operators WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Operator not found'
      });
    }

    await db.query(
      'UPDATE operators SET name = ?, phone = ?, status = ? WHERE id = ?',
      [name, phone || null, status || 'active', req.params.id]
    );

    const [updatedOperator] = await db.query(
      'SELECT * FROM operators WHERE id = ?',
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      message: 'Operator updated successfully',
      data: updatedOperator[0]
    });

  } catch (error) {
    console.error('Update operator error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating operator'
    });
  }
};