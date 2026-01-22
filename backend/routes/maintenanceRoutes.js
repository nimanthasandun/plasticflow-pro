const express = require('express');
const router = express.Router();
const {
    getMaintenanceRecords,
    createMaintenanceRecord,
    getMaintenanceStats
} = require('../controllers/maintenanceController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/stats', getMaintenanceStats);
router.route('/')
    .get(getMaintenanceRecords)
    .post(createMaintenanceRecord);

module.exports = router;
