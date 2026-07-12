const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/fineController');

router.post('/', protect, authorize('faculty', 'admin'), ctrl.issueFine);
router.put('/:id/approve', protect, authorize('admin'), ctrl.approveFine);
router.put('/:id/pay', protect, authorize('admin'), ctrl.payFine);
router.get('/search', protect, authorize('faculty', 'admin'), ctrl.searchByRollNumber);
router.get('/student/:studentId', protect, ctrl.getStudentFines);
router.get('/department-analytics/:department', protect, authorize('hod', 'principal', 'admin'), ctrl.getDepartmentFineAnalytics);

module.exports = router;
