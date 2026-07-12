const InternalMark = require('../models/InternalMark');
const User = require('../models/User');
const Subject = require('../models/Subject');
const { buildRiskProfile } = require('../utils/aiLogic');

// @route POST /api/internal-marks  (faculty)
exports.addMark = async (req, res, next) => {
  try {
    const mark = await InternalMark.create(req.body);
    res.status(201).json({ success: true, mark });
  } catch (err) {
    next(err);
  }
};

exports.addMarksBatch = async (req, res, next) => {
  try {
    const { marks } = req.body;
    if (!Array.isArray(marks) || marks.length === 0) {
      return res.status(400).json({ success: false, message: 'marks array is required' });
    }
    const created = await InternalMark.insertMany(marks);
    res.status(201).json({ success: true, created });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/internal-marks/student/:studentId
exports.getStudentMarks = async (req, res, next) => {
  try {
    const marks = await InternalMark.find({ student: req.params.studentId }).populate('subject', 'name code');
    res.json({ success: true, marks });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/internal-marks/:id
exports.updateMark = async (req, res, next) => {
  try {
    const mark = await InternalMark.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!mark) return res.status(404).json({ success: false, message: 'Mark record not found' });
    res.json({ success: true, mark });
  } catch (err) {
    next(err);
  }
};

exports.getPerformanceAnalytics = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const student = await User.findById(studentId).select('-password');
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const marks = await InternalMark.find({ student: studentId }).populate('subject', 'name code');
    const subjectSummary = [];
    for (const subject of await Subject.find({ department: student.department })) {
      const subjectMarks = marks.filter((m) => m.subject?.toString() === subject._id.toString());
      if (subjectMarks.length) {
        const obtained = subjectMarks.reduce((sum, m) => sum + m.marksObtained, 0);
        const total = subjectMarks.reduce((sum, m) => sum + m.maxMarks, 0);
        subjectSummary.push({ subject: subject.name, percentage: total > 0 ? Math.round((obtained / total) * 10000) / 100 : 0 });
      }
    }

    const overall = marks.length
      ? Math.round((marks.reduce((sum, m) => sum + m.marksObtained, 0) / marks.reduce((sum, m) => sum + m.maxMarks, 0)) * 10000) / 100
      : 0;

    const riskProfile = buildRiskProfile({ attendancePercentage: 0, assignmentScore: 0, internalMarksPercentage: overall, fineCount: 0, leaveCount: 0 });

    res.json({ success: true, student: { id: student._id, name: student.name, rollNumber: student.rollNumber, department: student.department }, overall, subjectSummary, riskProfile });
  } catch (err) {
    next(err);
  }
};
