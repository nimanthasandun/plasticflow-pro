const express = require('express');
const router = express.Router();
const {
    getMaintenanceRecords,
    createMaintenanceRecord,
    getMaintenanceStats,
    updateMaintenanceRecord
} = require('../controllers/maintenanceController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/stats', getMaintenanceStats);
router.route('/')
    .get(getMaintenanceRecords)
    .post(createMaintenanceRecord);
router.put('/:id', updateMaintenanceRecord);

module.exports = router;

