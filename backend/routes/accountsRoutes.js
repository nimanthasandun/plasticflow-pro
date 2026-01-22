const express = require('express');
const router = express.Router();
const {
    getSupplierAccounts,
    getCustomerAccounts,
    getAccountStatement,
    recordPayment,
    recordReceipt
} = require('../controllers/accountsController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// Accounts routes
router.get('/suppliers', getSupplierAccounts);
router.get('/customers', getCustomerAccounts);
router.get('/:partnerId/statement', getAccountStatement);
router.post('/payment', recordPayment);
router.post('/receipt', recordReceipt);

module.exports = router;
