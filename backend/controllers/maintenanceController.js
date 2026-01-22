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
