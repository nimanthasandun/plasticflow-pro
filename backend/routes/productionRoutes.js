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
  createFinishedProduct
} = require('../controllers/productionController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// Stats route (must be before /:id)
router.get('/stats', getProductionStats);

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