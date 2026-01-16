const express = require('express');
const router = express.Router();
const {
  getAllMachines,
  getMachine,
  createMachine,
  updateMachine,
  deleteMachine,
  updateMachineStatus,
  resetDailyProduction,
  getMachineStats
} = require('../controllers/machineController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Statistics route (must be before /:id)
router.get('/stats', getMachineStats);

// Reset daily production (admin only)
router.post('/reset-daily-production', authorize('admin'), resetDailyProduction);

// CRUD routes
router.route('/')
  .get(getAllMachines)
  .post(createMachine);

router.route('/:id')
  .get(getMachine)
  .put(updateMachine)
  .delete(authorize('admin'), deleteMachine);

// Update machine status
router.patch('/:id/status', updateMachineStatus);

module.exports = router;