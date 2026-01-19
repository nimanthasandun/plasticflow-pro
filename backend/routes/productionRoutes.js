const express = require('express');
const router = express.Router();
const {
  getAllProductionJobs,
  getProductionJob,
  createProductionJob,
  updateProductionJob,
  deleteProductionJob,
  getProductionStats,
  getFinishedProducts,
  createFinishedProduct,
  getDamageReport // ADD THIS
} = require('../controllers/productionController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// Stats and reports (must be before /:id)
router.get('/stats', getProductionStats);
router.get('/damage-report', getDamageReport); // ADD THIS

// Finished products routes
router.route('/finished-products')
  .get(getFinishedProducts)
  .post(createFinishedProduct);

// Production jobs CRUD
router.route('/')
  .get(getAllProductionJobs)
  .post(createProductionJob);

router.route('/:id')
  .get(getProductionJob)
  .put(updateProductionJob)
  .delete(deleteProductionJob);

module.exports = router;