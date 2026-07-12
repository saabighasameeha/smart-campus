const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/subjectController');

router.post('/', protect, authorize('admin', 'hod'), ctrl.createSubject);
router.get('/', protect, ctrl.getSubjects);
router.put('/:id', protect, authorize('admin', 'hod'), ctrl.updateSubject);
router.delete('/:id', protect, authorize('admin', 'hod'), ctrl.deleteSubject);

module.exports = router;
