const express = require('express');
const router = express.Router();
const {
  getAllPartners,
  getPartner,
  createPartner,
  updatePartner,
  deletePartner,
  getPartnerStats
} = require('../controllers/supplierController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Statistics route (must be before /:id)
router.get('/stats', getPartnerStats);

// CRUD routes
router.route('/')
  .get(getAllPartners)
  .post(createPartner);

router.route('/:id')
  .get(getPartner)
  .put(updatePartner)
  .delete(authorize('admin'), deletePartner);

module.exports = router;