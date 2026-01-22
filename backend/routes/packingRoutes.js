const express = require('express');
const router = express.Router();
const {
    getPackingMaterials,
    getPackingCosts,
    createPackingCost,
    getFinishedProducts,
    getProductionOutputs,
    createProductionOutput
} = require('../controllers/packingController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// Packing materials and costs routes
router.get('/materials', getPackingMaterials);
router.route('/costs')
    .get(getPackingCosts)
    .post(createPackingCost);

// Production outputs routes
router.get('/finished-products', getFinishedProducts);
router.route('/production-outputs')
    .get(getProductionOutputs)
    .post(createProductionOutput);

module.exports = router;

