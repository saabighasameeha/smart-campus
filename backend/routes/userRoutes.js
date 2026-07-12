const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/userController');

router.get('/', protect, authorize('faculty', 'hod', 'principal', 'admin'), ctrl.getUsers);
router.get('/search', protect, authorize('faculty', 'hod', 'principal', 'admin'), ctrl.searchStudentProfile);
router.get('/dashboard/student/:id', protect, ctrl.getStudentDashboard);
router.get('/dashboard/faculty/:id', protect, ctrl.getFacultyDashboard);
router.get('/dashboard/hod/:department', protect, authorize('hod', 'principal', 'admin'), ctrl.getHodDashboard);
router.get('/dashboard/principal', protect, authorize('principal', 'admin'), ctrl.getPrincipalDashboard);
router.get('/hod/students/:department', protect, authorize('hod', 'principal', 'admin'), ctrl.getHodStudentRecords);
router.get('/hod/faculty/:department', protect, authorize('hod', 'principal', 'admin'), ctrl.getHodFacultyRecords);
router.post('/import', protect, authorize('admin', 'hod'), upload.single('file'), ctrl.importUsers);
router.get('/:id', protect, ctrl.getUserById);
router.put('/:id', protect, authorize('admin', 'hod'), ctrl.updateUser);
router.delete('/:id', protect, authorize('admin'), ctrl.deactivateUser);

module.exports = router;
