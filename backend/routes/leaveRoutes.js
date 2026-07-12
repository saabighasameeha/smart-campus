const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/leaveController');

router.post('/', protect, authorize('student', 'cr'), upload.single('proof'), ctrl.applyLeave);
router.put('/:id/review', protect, authorize('faculty', 'hod', 'admin'), ctrl.reviewLeave);
router.get('/student/:studentId', protect, ctrl.getStudentLeaves);
router.get('/pending', protect, authorize('faculty', 'admin'), ctrl.getPendingLeaves);
router.get('/pending-hod/:department', protect, authorize('hod', 'admin'), ctrl.getPendingHodLeaves);
router.get('/department-report/:department', protect, authorize('hod', 'principal', 'admin'), ctrl.getDepartmentLeaveReport);

module.exports = router;
