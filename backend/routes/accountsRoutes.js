const express = require('express');
const router = express.Router();
const {
    getSupplierAccounts,
    getCustomerAccounts,
    getAccountStatement,
    getSupplierTransactions,
    getCustomerTransactions,
    getAllSupplierTransactions,
    getAllCustomerTransactions,
    recordPayment,
    recordReceipt
} = require('../controllers/accountsController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// Summary accounts
router.get('/suppliers', getSupplierAccounts);
router.get('/customers', getCustomerAccounts);

// All transactions across all partners (flat list)
router.get('/suppliers/transactions/all', getAllSupplierTransactions);
router.get('/customers/transactions/all', getAllCustomerTransactions);

// Per-partner transaction statements
router.get('/suppliers/:supplierId/transactions', getSupplierTransactions);
router.get('/customers/:customerId/transactions', getCustomerTransactions);

// Legacy statement route
router.get('/:partnerId/statement', getAccountStatement);

// Record payment / receipt
router.post('/payment', recordPayment);
router.post('/receipt', recordReceipt);

module.exports = router;
