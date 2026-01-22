const db = require('../config/db');

// @desc    Get all machines
// @route   GET /api/machines
// @access  Private
exports.getAllMachines = async (req, res) => {
  try {
    const { search, status } = req.query;

    let query = 'SELECT * FROM machines WHERE 1=1';
    const params = [];

    // Search filter
    if (search) {
      query += ' AND (name LIKE ? OR code LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    // Status filter
    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC';

    const [machines] = await db.query(query, params);

    res.status(200).json({
      success: true,
      count: machines.length,
      data: machines
    });

  } catch (error) {
    console.error('Get machines error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching machines'
    });
  }
};

// @desc    Get single machine
// @route   GET /api/machines/:id
// @access  Private
exports.getMachine = async (req, res) => {
  try {
    const [machines] = await db.query(
      'SELECT * FROM machines WHERE id = ?',
      [req.params.id]
    );

    if (machines.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Machine not found'
      });
    }

    res.status(200).json({
      success: true,
      data: machines[0]
    });

  } catch (error) {
    console.error('Get machine error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching machine'
    });
  }
};

// @desc    Create new machine
// @route   POST /api/machines
// @access  Private
exports.createMachine = async (req, res) => {
  try {
    const { name, status } = req.body;

    // Validation
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Machine name is required'
      });
    }

    // Get the last machine code to generate the next one
    const [lastMachine] = await db.query(
      'SELECT code FROM machines ORDER BY id DESC LIMIT 1'
    );

    let nextNumber = 1;
    if (lastMachine.length > 0) {
      const lastCode = lastMachine[0].code;
      const match = lastCode.match(/MCH-(\d+)/);
      if (match) {
        nextNumber = parseInt(match[1]) + 1;
      }
    }

    const code = `MCH-${String(nextNumber).padStart(2, '0')}`;

    // Insert machine
    const [result] = await db.query(
      `INSERT INTO machines (name, code, status, created_by) 
       VALUES (?, ?, ?, ?)`,
      [name, code, status || 'active', req.user.id]
    );

    // Get the created machine
    const [newMachine] = await db.query(
      'SELECT * FROM machines WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Machine created successfully',
      data: newMachine[0]
    });

  } catch (error) {
    console.error('Create machine error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sqlMessage: error.sqlMessage,
      sql: error.sql
    });
    res.status(500).json({
      success: false,
      message: 'Error creating machine',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update machine
// @route   PUT /api/machines/:id
// @access  Private
exports.updateMachine = async (req, res) => {
  try {
    const { name, status, last_maintenance } = req.body;

    // Check if machine exists
    const [existing] = await db.query(
      'SELECT id FROM machines WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Machine not found'
      });
    }

    // Update machine (code cannot be changed)
    await db.query(
      `UPDATE machines 
       SET name = ?, status = ?
       WHERE id = ?`,
      [name, status || 'active', req.params.id]
    );

    // Get updated machine
    const [updatedMachine] = await db.query(
      'SELECT * FROM machines WHERE id = ?',
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      message: 'Machine updated successfully',
      data: updatedMachine[0]
    });

  } catch (error) {
    console.error('Update machine error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating machine'
    });
  }
};

// @desc    Delete machine
// @route   DELETE /api/machines/:id
// @access  Private/Admin
exports.deleteMachine = async (req, res) => {
  try {
    // Check if machine exists
    const [existing] = await db.query(
      'SELECT id FROM machines WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Machine not found'
      });
    }

    // Check if machine is used in production jobs (will implement later)
    // For now, just delete
    await db.query('DELETE FROM machines WHERE id = ?', [req.params.id]);

    res.status(200).json({
      success: true,
      message: 'Machine deleted successfully'
    });

  } catch (error) {
    console.error('Delete machine error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting machine'
    });
  }
};

// @desc    Update machine status
// @route   PATCH /api/machines/:id/status
// @access  Private
exports.updateMachineStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!['active', 'inactive', 'maintenance'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be: active, inactive, or maintenance'
      });
    }

    // Check if machine exists
    const [existing] = await db.query(
      'SELECT id FROM machines WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Machine not found'
      });
    }

    // Update status
    await db.query(
      'UPDATE machines SET status = ? WHERE id = ?',
      [status, req.params.id]
    );

    // Get updated machine
    const [updatedMachine] = await db.query(
      'SELECT * FROM machines WHERE id = ?',
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      message: 'Machine status updated successfully',
      data: updatedMachine[0]
    });

  } catch (error) {
    console.error('Update machine status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating machine status'
    });
  }
};

// @desc    Reset today's production (should be run daily)
// @route   POST /api/machines/reset-daily-production
// @access  Private/Admin
exports.resetDailyProduction = async (req, res) => {
  try {
    await db.query('UPDATE machines SET today_production = 0');

    res.status(200).json({
      success: true,
      message: 'Daily production reset successfully'
    });

  } catch (error) {
    console.error('Reset daily production error:', error);
    res.status(500).json({
      success: false,
      message: 'Error resetting daily production'
    });
  }
};

// @desc    Get machine statistics
// @route   GET /api/machines/stats
// @access  Private
exports.getMachineStats = async (req, res) => {
  try {
    // Total machines
    const [total] = await db.query(
      'SELECT COUNT(*) as count FROM machines'
    );

    // Machines by status
    const [statusCounts] = await db.query(`
      SELECT 
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
        SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance
      FROM machines
    `);

    // Total production today
    const [production] = await db.query(
      'SELECT SUM(today_production) as total FROM machines'
    );

    res.status(200).json({
      success: true,
      data: {
        total_machines: total[0].count,
        active: statusCounts[0].active,
        inactive: statusCounts[0].inactive,
        maintenance: statusCounts[0].maintenance,
        today_production: production[0].total || 0
      }
    });

  } catch (error) {
    console.error('Get machine stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching machine statistics'
    });
  }
};