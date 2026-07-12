const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/assignmentController');

router.post('/', protect, authorize('faculty', 'admin'), upload.single('attachment'), ctrl.createAssignment);
router.get('/class', protect, ctrl.getClassAssignments);
router.get('/faculty/:facultyId', protect, ctrl.getFacultyAssignments);
router.get('/student/:studentId', protect, ctrl.getStudentAssignments);
router.put('/submission/:id', protect, authorize('cr', 'faculty', 'admin'), ctrl.markSubmission);
router.get('/faculty-analytics/:assignmentId', protect, authorize('faculty', 'hod', 'admin'), ctrl.getFacultyAnalytics);
router.get('/ai/completion-score/:studentId', protect, ctrl.getCompletionScore);

module.exports = router;
