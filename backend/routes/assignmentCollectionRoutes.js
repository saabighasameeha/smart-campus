const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/assignmentCollectionController');

router.post('/:assignmentId/start', protect, authorize('faculty', 'admin'), ctrl.startCollection);
router.get('/:assignmentId/active', protect, ctrl.getActiveCollection);
router.post('/:assignmentId/submit', protect, authorize('student', 'cr'), ctrl.submitWithinWindow);
router.put('/:assignmentId/close', protect, authorize('faculty', 'admin'), ctrl.closeCollection);
router.put('/:assignmentId/confirm', protect, authorize('cr', 'faculty', 'admin'), ctrl.confirmCollection);

module.exports = router;
