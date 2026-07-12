const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Submission = require('../models/Submission');
const Fine = require('../models/Fine');
const Leave = require('../models/Leave');
const Subject = require('../models/Subject');
const InternalMark = require('../models/InternalMark');
const { calculateAttendancePercentage, buildRiskProfile } = require('../utils/aiLogic');
const xlsx = require('xlsx');

// @route GET /api/users?role=&department=&year=&section=
exports.getUsers = async (req, res, next) => {
  try {
    const { role, department, year, section, search } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (department) filter.department = department;
    if (year) filter.year = year;
    if (section) filter.section = section;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).select('-password').sort({ name: 1 });
    res.json({ success: true, count: users.length, users });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/users/:id
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

exports.searchStudentProfile = async (req, res, next) => {
  try {
    const { query } = req.query;
    if (!query) return res.status(400).json({ success: false, message: 'query is required' });

    const student = await User.findOne({
      role: { $in: ['student', 'cr'] },
      $or: [
        { rollNumber: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { name: { $regex: query, $options: 'i' } },
      ],
    }).select('-password');

    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const [attendanceRecords, marks, submissions, fines, leaves] = await Promise.all([
      Attendance.find({ student: student._id }).populate('subject', 'name code'),
      InternalMark.find({ student: student._id }).populate('subject', 'name code'),
      Submission.find({ student: student._id }).populate({ path: 'assignment', populate: { path: 'subject', select: 'name code' } }),
      Fine.find({ student: student._id }).sort({ date: -1 }),
      Leave.find({ student: student._id }).sort({ createdAt: -1 }),
    ]);

    const attendancePercentage = calculateAttendancePercentage(attendanceRecords);
    const assignmentScore = submissions.length ? Math.round((submissions.filter((s) => s.status === 'submitted').length / submissions.length) * 100) : 100;
    const internalMarksPercentage = marks.length
      ? Math.round((marks.reduce((sum, m) => sum + m.marksObtained, 0) / marks.reduce((sum, m) => sum + m.maxMarks, 0)) * 10000) / 100
      : 0;

    const riskProfile = buildRiskProfile({
      attendancePercentage,
      assignmentScore,
      internalMarksPercentage,
      fineCount: fines.length,
      leaveCount: leaves.length,
    });

    res.json({
      success: true,
      student,
      attendancePercentage,
      subjectAttendance: attendanceRecords,
      internalMarks: marks,
      assignmentSubmissions: submissions,
      leaveHistory: leaves,
      fineHistory: fines,
      performanceSummary: {
        assignmentScore,
        internalMarksPercentage,
        riskProfile,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.importUsers = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'An Excel/CSV file is required' });

    const workbook = xlsx.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(sheet);

    const created = [];
    for (const row of rows) {
      const payload = {
        name: row.name || row.Name,
        email: row.email || row.Email,
        password: row.password || 'Welcome123',
        role: (row.role || row.Role || 'student').toLowerCase(),
        department: row.department || row.Department || null,
        year: row.year ? Number(row.year) : null,
        section: row.section || row.Section || null,
        rollNumber: row.rollNumber || row.roll_no || row.RollNumber || null,
        parentEmail: row.parentEmail || row.parent_email || row.ParentEmail || null,
        phone: row.phone || row.Phone || null,
      };

      if (!payload.name || !payload.email) continue;
      const exists = await User.findOne({ email: payload.email });
      if (!exists) {
        const user = await User.create(payload);
        created.push(user.toSafeObject());
      }
    }

    res.json({ success: true, imported: created.length, users: created });
  } catch (err) {
    next(err);
  }
};

exports.getHodStudentRecords = async (req, res, next) => {
  try {
    const department = req.params.department;
    const students = await User.find({ role: { $in: ['student', 'cr'] }, department }).select('-password').sort({ name: 1 });
    const records = [];
    for (const student of students) {
      const [attendanceRecords, marks, submissions, fines, leaves] = await Promise.all([
        Attendance.find({ student: student._id }),
        InternalMark.find({ student: student._id }),
        Submission.find({ student: student._id }),
        Fine.find({ student: student._id }),
        Leave.find({ student: student._id }),
      ]);
      const attendancePercentage = calculateAttendancePercentage(attendanceRecords);
      records.push({ student, attendancePercentage, marks, submissions, fines, leaves });
    }
    res.json({ success: true, records });
  } catch (err) {
    next(err);
  }
};

exports.getHodFacultyRecords = async (req, res, next) => {
  try {
    const department = req.params.department;
    const faculty = await User.find({ role: 'faculty', department }).select('-password').sort({ name: 1 });
    const records = [];
    for (const member of faculty) {
      const subjects = await Subject.find({ faculty: member._id });
      const leaves = await Leave.find({ student: member._id });
      records.push({ faculty: member, subjects, leaves, workload: subjects.length });
    }
    res.json({ success: true, records });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/users/:id
exports.updateUser = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    delete updates.password; // password changes should go through a dedicated flow
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).select(
      '-password'
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// @route DELETE /api/users/:id  (deactivate, not hard delete)
exports.deactivateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User deactivated' });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/users/dashboard/student/:id
exports.getStudentDashboard = async (req, res, next) => {
  try {
    const { id } = req.params;

    const attendanceRecords = await Attendance.find({ student: id });
    const attendancePercentage = calculateAttendancePercentage(attendanceRecords);

    const submissions = await Submission.find({ student: id });
    const pendingAssignments = submissions.filter((s) => s.status === 'pending').length;

    const fines = await Fine.find({ student: id });
    const pendingFines = fines.filter((f) => f.paymentStatus === 'unpaid').length;

    const leaves = await Leave.find({ student: id });
    const pendingLeaves = leaves.filter((l) => l.status === 'pending').length;

    res.json({
      success: true,
      attendancePercentage,
      pendingAssignments,
      pendingFines,
      pendingLeaves,
      upcomingDeadlines: submissions.length,
    });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/users/dashboard/faculty/:id
exports.getFacultyDashboard = async (req, res, next) => {
  try {
    const { id } = req.params;

    const subjects = await Subject.find({ faculty: id });
    const pendingLeaves = await Leave.countDocuments({ status: 'pending' });

    res.json({
      success: true,
      subjectsHandled: subjects.length,
      pendingLeaveApprovals: pendingLeaves,
      subjects,
    });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/users/dashboard/hod/:department
exports.getHodDashboard = async (req, res, next) => {
  try {
    const { department } = req.params;

    const faculty = await User.countDocuments({ role: 'faculty', department });
    const students = await User.countDocuments({ role: 'student', department });
    const subjects = await Subject.find({ department });

    res.json({
      success: true,
      department,
      facultyCount: faculty,
      studentCount: students,
      subjectCount: subjects.length,
    });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/users/dashboard/principal
exports.getPrincipalDashboard = async (req, res, next) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalFaculty = await User.countDocuments({ role: 'faculty' });
    const departments = await Subject.distinct('department');

    const fines = await Fine.find();
    const totalFineCollected = fines
      .filter((f) => f.paymentStatus === 'paid')
      .reduce((sum, f) => sum + f.amount, 0);

    res.json({
      success: true,
      totalStudents,
      totalFaculty,
      totalDepartments: departments.length,
      departments,
      totalFineCollected,
    });
  } catch (err) {
    next(err);
  }
};
