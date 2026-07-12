const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

// Only logged-in admin/HOD accounts can create new users (students, faculty, etc.)
router.post('/register', protect, authorize('admin', 'hod'), register);
router.post('/login', login);
router.get('/me', protect, getMe);

module.exports = router;
