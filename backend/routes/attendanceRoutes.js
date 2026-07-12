const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/attendanceController');

router.post('/mark', protect, authorize('faculty', 'admin'), ctrl.markAttendance);
router.get('/student/:studentId', protect, ctrl.getStudentAttendance);
router.get('/subject/:subjectId', protect, authorize('faculty', 'hod', 'admin'), ctrl.getSubjectAttendance);
router.get('/analytics/:department', protect, authorize('hod', 'principal', 'admin'), ctrl.getDepartmentAnalytics);
router.put('/:id', protect, authorize('faculty', 'admin'), ctrl.editAttendance);

module.exports = router;
