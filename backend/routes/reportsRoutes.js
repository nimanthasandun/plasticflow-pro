const express = require('express');
const router = express.Router();
const {
    getProductionReport,
    getSalesReport,
    getInventoryReport,
    getFinancialSummary
} = require('../controllers/reportsController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/production', getProductionReport);
router.get('/sales', getSalesReport);
router.get('/inventory', getInventoryReport);
router.get('/financial', getFinancialSummary);

module.exports = router;
