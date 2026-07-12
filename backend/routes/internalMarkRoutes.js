const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/internalMarkController');

router.post('/', protect, authorize('faculty', 'admin'), ctrl.addMark);
router.post('/batch', protect, authorize('faculty', 'admin'), ctrl.addMarksBatch);
router.get('/student/:studentId', protect, ctrl.getStudentMarks);
router.get('/analytics/:studentId', protect, ctrl.getPerformanceAnalytics);
router.put('/:id', protect, authorize('faculty', 'admin'), ctrl.updateMark);

module.exports = router;
