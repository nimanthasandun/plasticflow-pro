const express = require('express');
const router = express.Router();
const {
    getUserProfile,
    updateUserProfile,
    changePassword
} = require('../controllers/settingsController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/profile')
    .get(getUserProfile)
    .put(updateUserProfile);

router.put('/password', changePassword);

module.exports = router;
