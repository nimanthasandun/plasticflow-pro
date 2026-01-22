const express = require('express');
const router = express.Router();
const {
  getAllPartners,
  getPartner,
  createPartner,
  updatePartner,
  deletePartner,
  recordPayment,
  getPaymentHistory
} = require('../controllers/partnerController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/')
  .get(getAllPartners)
  .post(createPartner);

router.route('/:id')
  .get(getPartner)
  .put(updatePartner)
  .delete(deletePartner);

router.post('/:id/payment', recordPayment);
router.get('/:id/payments', getPaymentHistory);

module.exports = router;