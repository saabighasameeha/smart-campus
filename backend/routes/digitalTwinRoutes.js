const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/digitalTwinController');

router.get('/at-risk/:department', protect, authorize('faculty', 'hod', 'principal', 'admin'), ctrl.getAtRiskStudents);
router.get('/:studentId', protect, ctrl.getDigitalTwin);

module.exports = router;
