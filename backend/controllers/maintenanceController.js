const db = require('../config/db');

// @desc    Get all maintenance records
// @route   GET /api/maintenance
// @access  Private
exports.getMaintenanceRecords = async (req, res) => {
    try {
        const { machine_id, status } = req.query;

        let query = `
      SELECT 
        mr.*,
        m.name as machine_name,
        m.code as machine_code,
        u.name as created_by_name
      FROM maintenance_records mr
      LEFT JOIN machines m ON mr.machine_id = m.id
      LEFT JOIN users u ON mr.created_by = u.id
      WHERE 1=1
    `;

        const params = [];

        if (machine_id) {
            query += ' AND mr.machine_id = ?';
            params.push(machine_id);
        }

        if (status) {
            query += ' AND mr.status = ?';
            params.push(status);
        }

        query += ' ORDER BY mr.maintenance_date DESC, mr.created_at DESC LIMIT 100';

        const [records] = await db.query(query, params);

        res.status(200).json({
            success: true,
            count: records.length,
            data: records
        });

    } catch (error) {
        console.error('Get maintenance records error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching maintenance records'
        });
    }
};

// @desc    Create maintenance record
// @route   POST /api/maintenance
// @access  Private
exports.createMaintenanceRecord = async (req, res) => {
    try {
        const {
            machine_id,
            maintenance_date,
            maintenance_type,
            description,
            cost,
            performed_by,
            next_maintenance_date,
            status,
            notes
        } = req.body;

        if (!machine_id || !maintenance_date || !maintenance_type || !description) {
            return res.status(400).json({
                success: false,
                message: 'Required fields: machine_id, maintenance_date, maintenance_type, description'
            });
        }

        const [result] = await db.query(`
      INSERT INTO maintenance_records 
      (machine_id, maintenance_date, maintenance_type, description, cost, performed_by, 
       next_maintenance_date, status, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
            machine_id,
            maintenance_date,
            maintenance_type,
            description,
            cost || 0,
            performed_by || null,
            next_maintenance_date || null,
            status || 'completed',
            notes || null,
            req.user.id
        ]);

        const [record] = await db.query(`
      SELECT 
        mr.*,
        m.name as machine_name,
        m.code as machine_code
      FROM maintenance_records mr
      LEFT JOIN machines m ON mr.machine_id = m.id
      WHERE mr.id = ?
    `, [result.insertId]);

        res.status(201).json({
            success: true,
            message: 'Maintenance record created successfully',
            data: record[0]
        });

    } catch (error) {
        console.error('Create maintenance record error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating maintenance record'
        });
    }
};

// @desc    Get maintenance statistics
// @route   GET /api/maintenance/stats
// @access  Private
exports.getMaintenanceStats = async (req, res) => {
    try {
        const [totalRecords] = await db.query(
            'SELECT COUNT(*) as count FROM maintenance_records'
        );

        const [totalCost] = await db.query(
            'SELECT SUM(cost) as total FROM maintenance_records'
        );

        const [pendingMaintenance] = await db.query(
            'SELECT COUNT(*) as count FROM maintenance_records WHERE status = "pending"'
        );

        const [upcomingMaintenance] = await db.query(
            'SELECT COUNT(*) as count FROM maintenance_records WHERE next_maintenance_date >= CURDATE()'
        );

        res.status(200).json({
            success: true,
            data: {
                totalRecords: totalRecords[0].count,
                totalCost: totalCost[0].total || 0,
                pendingMaintenance: pendingMaintenance[0].count,
                upcomingMaintenance: upcomingMaintenance[0].count
            }
        });

    } catch (error) {
        console.error('Get maintenance stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching maintenance statistics'
        });
    }
};

// @desc    Update a maintenance record (status, notes, etc.)
// @route   PUT /api/maintenance/:id
// @access  Private
exports.updateMaintenanceRecord = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            status,
            description,
            cost,
            performed_by,
            next_maintenance_date,
            notes,
            maintenance_date,
            maintenance_type
        } = req.body;

        const [existing] = await db.query('SELECT id FROM maintenance_records WHERE id = ?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ success: false, message: 'Maintenance record not found' });
        }

        await db.query(`
      UPDATE maintenance_records SET
        status = COALESCE(?, status),
        description = COALESCE(?, description),
        cost = COALESCE(?, cost),
        performed_by = COALESCE(?, performed_by),
        next_maintenance_date = COALESCE(?, next_maintenance_date),
        notes = COALESCE(?, notes),
        maintenance_date = COALESCE(?, maintenance_date),
        maintenance_type = COALESCE(?, maintenance_type)
      WHERE id = ?
    `, [status || null, description || null, cost ?? null, performed_by || null,
        next_maintenance_date || null, notes || null, maintenance_date || null,
        maintenance_type || null, id]);

        const [record] = await db.query(`
      SELECT mr.*, m.name as machine_name, m.code as machine_code
      FROM maintenance_records mr
      LEFT JOIN machines m ON mr.machine_id = m.id
      WHERE mr.id = ?
    `, [id]);

        res.status(200).json({ success: true, message: 'Record updated', data: record[0] });
    } catch (error) {
        console.error('Update maintenance record error:', error);
        res.status(500).json({ success: false, message: 'Error updating maintenance record' });
    }
};

