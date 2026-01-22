const db = require('../config/db');

// @desc    Get all molds
// @route   GET /api/molds
// @access  Private
exports.getAllMolds = async (req, res) => {
  try {
    const { search } = req.query;

    let query = 'SELECT * FROM molds WHERE 1=1';
    const params = [];

    // Search filter
    if (search) {
      query += ' AND (name LIKE ? OR code LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    query += ' ORDER BY created_at DESC';

    const [molds] = await db.query(query, params);

    res.status(200).json({
      success: true,
      count: molds.length,
      data: molds
    });

  } catch (error) {
    console.error('Get molds error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching molds'
    });
  }
};

// @desc    Get single mold
// @route   GET /api/molds/:id
// @access  Private
exports.getMold = async (req, res) => {
  try {
    const [molds] = await db.query(
      'SELECT * FROM molds WHERE id = ?',
      [req.params.id]
    );

    if (molds.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Mold not found'
      });
    }

    res.status(200).json({
      success: true,
      data: molds[0]
    });

  } catch (error) {
    console.error('Get mold error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching mold'
    });
  }
};

// @desc    Create new mold
// @route   POST /api/molds
// @access  Private
exports.createMold = async (req, res) => {
  try {
    const { name, notes } = req.body;

    // Validation
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Mold name is required'
      });
    }

    // Get the last mold code to generate the next one
    const [lastMold] = await db.query(
      'SELECT code FROM molds ORDER BY id DESC LIMIT 1'
    );

    let nextNumber = 1;
    if (lastMold.length > 0) {
      const lastCode = lastMold[0].code;
      const match = lastCode.match(/MOLD-(\d+)/);
      if (match) {
        nextNumber = parseInt(match[1]) + 1;
      }
    }

    const code = `MOLD-${String(nextNumber).padStart(2, '0')}`;

    // Insert mold
    const [result] = await db.query(
      `INSERT INTO molds (name, code, notes, created_by) 
       VALUES (?, ?, ?, ?)`,
      [name, code, notes || null, req.user.id]
    );

    // Get the created mold
    const [newMold] = await db.query(
      'SELECT * FROM molds WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Mold created successfully',
      data: newMold[0]
    });

  } catch (error) {
    console.error('Create mold error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sqlMessage: error.sqlMessage,
      sql: error.sql
    });
    res.status(500).json({
      success: false,
      message: 'Error creating mold',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update mold
// @route   PUT /api/molds/:id
// @access  Private
exports.updateMold = async (req, res) => {
  try {
    const { name, notes } = req.body;

    // Check if mold exists
    const [existing] = await db.query(
      'SELECT id FROM molds WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Mold not found'
      });
    }

    // Update mold (code cannot be changed)
    await db.query(
      `UPDATE molds 
       SET name = ?, notes = ?
       WHERE id = ?`,
      [name, notes || null, req.params.id]
    );

    // Get updated mold
    const [updatedMold] = await db.query(
      'SELECT * FROM molds WHERE id = ?',
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      message: 'Mold updated successfully',
      data: updatedMold[0]
    });

  } catch (error) {
    console.error('Update mold error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating mold'
    });
  }
};

// @desc    Delete mold
// @route   DELETE /api/molds/:id
// @access  Private/Admin
exports.deleteMold = async (req, res) => {
  try {
    // Check if mold exists
    const [existing] = await db.query(
      'SELECT id FROM molds WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Mold not found'
      });
    }

    // Check if mold is used in production jobs (will implement later)
    // For now, just delete
    await db.query('DELETE FROM molds WHERE id = ?', [req.params.id]);

    res.status(200).json({
      success: true,
      message: 'Mold deleted successfully'
    });

  } catch (error) {
    console.error('Delete mold error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting mold'
    });
  }
};

// @desc    Get mold statistics
// @route   GET /api/molds/stats
// @access  Private
exports.getMoldStats = async (req, res) => {
  try {
    // Total molds
    const [total] = await db.query(
      'SELECT COUNT(*) as count FROM molds'
    );

    // Total production across all molds
    const [production] = await db.query(
      'SELECT SUM(total_produced) as total FROM molds'
    );

    res.status(200).json({
      success: true,
      data: {
        total_molds: total[0].count,
        total_production: production[0].total || 0
      }
    });

  } catch (error) {
    console.error('Get mold stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching mold statistics'
    });
  }
};