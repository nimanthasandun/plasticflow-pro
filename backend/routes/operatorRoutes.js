const express = require('express');
const router = express.Router();
const {
  getAllOperators,
  createOperator,
  updateOperator
} = require('../controllers/operatorController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/')
  .get(getAllOperators)
  .post(createOperator);

router.route('/:id')
  .put(updateOperator);

module.exports = router;