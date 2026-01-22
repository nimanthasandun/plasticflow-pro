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
  getDamageReport,
  getDamageStock,
  getRecycleRecords,
  recycleDamage,
  assembleProducts
} = require('../controllers/productionController');
const {
  createAssembly,
  getAllAssemblies,
  getAssembly
} = require('../controllers/assemblyController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// Stats and reports (must be before /:id)
router.get('/stats', getProductionStats);
router.get('/damage-report', getDamageReport);
router.get('/damage-stock', getDamageStock);
router.get('/recycle-records', getRecycleRecords);
router.post('/recycle-damage', recycleDamage);

// Finished products routes
router.route('/finished-products')
  .get(getFinishedProducts)
  .post(createFinishedProduct);

// Product assembly routes
router.route('/assemblies')
  .get(getAllAssemblies)
  .post(createAssembly);

router.get('/assemblies/:id', getAssembly);

// Legacy assembly route (keep for compatibility)
router.post('/assemble-products', assembleProducts);

// Production jobs CRUD
router.route('/')
  .get(getAllProductionJobs)
  .post(createProductionJob);

router.route('/:id')
  .get(getProductionJob)
  .put(updateProductionJob)
  .delete(deleteProductionJob);

module.exports = router;