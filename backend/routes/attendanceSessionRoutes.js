const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/attendanceSessionController');

router.post('/start', protect, authorize('faculty', 'admin'), ctrl.startSession);
router.get('/active/:subjectId', protect, ctrl.getActiveSession);
router.post('/mark', protect, authorize('faculty', 'admin'), ctrl.markArrival);
router.put('/:id/close', protect, authorize('faculty', 'admin'), ctrl.closeSession);

module.exports = router;
