const express = require('express');
const router = express.Router();
const {
  getAllProductionJobs,
  getProductionJob,
  createProductionJob,
  getProductionStats,
  getFinishedProducts
} = require('../controllers/productionController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/stats', getProductionStats);
router.get('/finished-products', getFinishedProducts);

router.route('/')
  .get(getAllProductionJobs)
  .post(createProductionJob);

router.route('/:id')
  .get(getProductionJob);

module.exports = router;