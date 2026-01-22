const express = require('express');
const router = express.Router();
const {
    getSales,
    getSaleById,
    getSalesStats,
    createSale,
    updateSale,
    recordCustomerPayment,
    getSalePayments,
    getCustomerLedger,
    getCustomerPayments,
    generateInvoicePDF
} = require('../controllers/salesController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// Sales/Invoice routes
router.get('/stats', getSalesStats);
router.get('/customer/:customerId/ledger', getCustomerLedger);
router.get('/customer/:customerId/payments', getCustomerPayments);

router.route('/')
    .get(getSales)
    .post(createSale);

router.route('/:id')
    .get(getSaleById)
    .put(updateSale);

router.route('/:id/payments')
    .get(getSalePayments)
    .post(recordCustomerPayment);

router.get('/:id/pdf', generateInvoicePDF);

module.exports = router;
