const express = require('express');
const router = express.Router();
const {
  getAllMaterials,
  getMaterial,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  addStock,
  removeStock,
  getMaterialTransactions,
  getAllTransactions,
  updateTransaction,
  deleteTransaction,
  getSupplierLedger
} = require('../controllers/materialController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Get all transactions across all materials (must be before /:id)
router.get('/all-transactions', getAllTransactions);

// Get supplier ledger
router.get('/supplier-ledger', getSupplierLedger);

// CRUD routes
router.route('/')
  .get(getAllMaterials)
  .post(createMaterial);

router.route('/:id')
  .get(getMaterial)
  .put(updateMaterial)
  .delete(authorize('admin'), deleteMaterial);

// Stock management routes
router.post('/:id/add-stock', addStock);
router.post('/:id/remove-stock', removeStock);
router.get('/:id/transactions', getMaterialTransactions);

// Transaction management routes
router.put('/transactions/:id', updateTransaction);
router.delete('/transactions/:id', authorize('admin'), deleteTransaction);

module.exports = router;