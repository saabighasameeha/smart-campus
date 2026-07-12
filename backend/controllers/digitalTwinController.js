const Attendance = require('../models/Attendance');
const Submission = require('../models/Submission');
const InternalMark = require('../models/InternalMark');
const Fine = require('../models/Fine');
const Leave = require('../models/Leave');
const User = require('../models/User');
const {
  calculateAttendancePercentage,
  predictAttendanceShortage,
  predictAssignmentCompletion,
  detectRepeatOffender,
  calculatePerformanceScore,
  calculateDisciplineScore,
  calculateRiskScore,
  calculatePlacementReadiness,
  classifyDropoutRisk,
} = require('../utils/aiLogic');

// @route GET /api/digital-twin/:studentId
exports.getDigitalTwin = async (req, res, next) => {
  try {
    const { studentId } = req.params;

    const student = await User.findById(studentId).select('-password');
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    // Attendance
    const attendanceRecords = await Attendance.find({ student: studentId });
    const attendancePercentage = calculateAttendancePercentage(attendanceRecords);
    const attendancePrediction = predictAttendanceShortage(attendancePercentage);

    // Assignments
    const submissions = await Submission.find({ student: studentId }).populate('assignment', 'dueDate');
    const now = new Date();
    let submittedOnTime = 0,
      submittedLate = 0,
      missed = 0;
    submissions.forEach((s) => {
      if (s.status === 'submitted') {
        if (s.assignment && s.submittedAt > s.assignment.dueDate) submittedLate++;
        else submittedOnTime++;
      } else if (s.status === 'pending' && s.assignment && new Date(s.assignment.dueDate) < now) {
        missed++;
      }
    });
    const assignmentCompletion = predictAssignmentCompletion({
      totalAssigned: submissions.length,
      submittedOnTime,
      submittedLate,
      missed,
    });

    // Internal marks
    const marks = await InternalMark.find({ student: studentId });
    let internalMarksPercentage = 0;
    if (marks.length) {
      const totalObtained = marks.reduce((sum, m) => sum + m.marksObtained, 0);
      const totalMax = marks.reduce((sum, m) => sum + m.maxMarks, 0);
      internalMarksPercentage = totalMax > 0 ? Math.round((totalObtained / totalMax) * 10000) / 100 : 0;
    }

    // Fines
    const fines = await Fine.find({ student: studentId });
    const repeatOffender = detectRepeatOffender(fines);

    // Leaves
    const leaves = await Leave.find({ student: studentId });

    // Composite scores
    const performanceScore = calculatePerformanceScore({
      attendancePercentage,
      assignmentScore: assignmentCompletion.score,
      internalMarksPercentage,
    });

    const disciplineScore = calculateDisciplineScore({
      fineCount: fines.length,
      repeatOffender: repeatOffender.isRepeatOffender,
    });

    const riskScore = calculateRiskScore({
      attendancePercentage,
      assignmentScore: assignmentCompletion.score,
      internalMarksPercentage,
      fineCount: fines.length,
      leaveCount: leaves.length,
    });

    // Skill score placeholder - can be wired to a certifications/skills module later
    const skillScore = 70;

    const placementReadiness = calculatePlacementReadiness({
      performanceScore,
      disciplineScore,
      riskScore,
      skillScore,
    });

    const dropoutRisk = classifyDropoutRisk(riskScore);

    res.json({
      success: true,
      student: {
        id: student._id,
        name: student.name,
        rollNumber: student.rollNumber,
        department: student.department,
        year: student.year,
        section: student.section,
      },
      attendance: { percentage: attendancePercentage, prediction: attendancePrediction },
      assignments: assignmentCompletion,
      internalMarksPercentage,
      fines: { count: fines.length, repeatOffender: repeatOffender.isRepeatOffender },
      leaves: { total: leaves.length, approved: leaves.filter((l) => l.status === 'approved').length },
      scores: {
        performanceScore,
        disciplineScore,
        riskScore,
        skillScore,
        placementReadiness,
      },
      dropoutRisk,
    });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/digital-twin/at-risk/:department  (for HOD/Faculty alerts)
exports.getAtRiskStudents = async (req, res, next) => {
  try {
    const { department } = req.params;
    const students = await User.find({ role: 'student', department }).select('_id name rollNumber year section');

    const results = [];
    for (const student of students) {
      const attendanceRecords = await Attendance.find({ student: student._id });
      const attendancePercentage = calculateAttendancePercentage(attendanceRecords);

      const submissions = await Submission.find({ student: student._id }).populate('assignment', 'dueDate');
      const now = new Date();
      let submittedOnTime = 0,
        submittedLate = 0,
        missed = 0;
      submissions.forEach((s) => {
        if (s.status === 'submitted') {
          if (s.assignment && s.submittedAt > s.assignment.dueDate) submittedLate++;
          else submittedOnTime++;
        } else if (s.status === 'pending' && s.assignment && new Date(s.assignment.dueDate) < now) {
          missed++;
        }
      });
      const assignmentCompletion = predictAssignmentCompletion({
        totalAssigned: submissions.length,
        submittedOnTime,
        submittedLate,
        missed,
      });

      const marks = await InternalMark.find({ student: student._id });
      let internalMarksPercentage = 0;
      if (marks.length) {
        const totalObtained = marks.reduce((sum, m) => sum + m.marksObtained, 0);
        const totalMax = marks.reduce((sum, m) => sum + m.maxMarks, 0);
        internalMarksPercentage = totalMax > 0 ? Math.round((totalObtained / totalMax) * 10000) / 100 : 0;
      }

      const fines = await Fine.find({ student: student._id });

      // Leaves (this was missing and caused "leaves is not defined")
      const leaves = await Leave.find({ student: student._id });

      const riskScore = calculateRiskScore({
        attendancePercentage,
        assignmentScore: assignmentCompletion.score,
        internalMarksPercentage,
        fineCount: fines.length,
        leaveCount: leaves.length,
      });

      const dropoutRisk = classifyDropoutRisk(riskScore);

      if (dropoutRisk !== 'low') {
        results.push({
          student,
          attendancePercentage,
          assignmentScore: assignmentCompletion.score,
          internalMarksPercentage,
          riskScore,
          dropoutRisk,
        });
      }
    }

    results.sort((a, b) => b.riskScore - a.riskScore);

    res.json({ success: true, atRiskStudents: results });
  } catch (err) {
    next(err);
  }
};