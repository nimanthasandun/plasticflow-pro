const express = require('express');
const router = express.Router();
const {
  getAllMolds,
  getMold,
  createMold,
  updateMold,
  deleteMold,
  getMoldStats
} = require('../controllers/moldController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Statistics route (must be before /:id)
router.get('/stats', getMoldStats);

// CRUD routes
router.route('/')
  .get(getAllMolds)
  .post(createMold);

router.route('/:id')
  .get(getMold)
  .put(updateMold)
  .delete(authorize('admin'), deleteMold);

module.exports = router;