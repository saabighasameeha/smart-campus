const Leave = require('../models/Leave');
const Attendance = require('../models/Attendance');
const { calculateAttendancePercentage, recommendLeaveAction, detectFrequentLeaves } = require('../utils/aiLogic');
const { sendMail } = require('../utils/mailer');

const LONG_LEAVE_DAYS = 3; // leaves longer than this go to HOD instead of just the faculty advisor

// @route POST /api/leaves  (student applies)
exports.applyLeave = async (req, res, next) => {
  try {
    const { leaveType, fromDate, toDate, reason } = req.body;
    const proof = req.file ? `/uploads/${req.file.filename}` : undefined;

    const studentId = req.user._id;

    const records = await Attendance.find({ student: studentId });
    const attendancePercentage = calculateAttendancePercentage(records);
    const previousLeaves = await Leave.find({ student: studentId });
    const previousLeaveCount = previousLeaves.filter((l) => l.status === 'approved').length;
    const aiRecommendation = recommendLeaveAction({
      attendancePercentage,
      previousLeaveCount,
      hasUpcomingInternal: false,
      hasLabSchedule: false,
    });

    const durationDays = Math.ceil((new Date(toDate) - new Date(fromDate)) / (1000 * 60 * 60 * 24)) + 1;
    const requiresHodApproval = durationDays > LONG_LEAVE_DAYS;

    const leave = await Leave.create({
      student: studentId,
      leaveType,
      fromDate,
      toDate,
      reason,
      proof,
      requiresHodApproval,
      aiRecommendation,
    });

    // AI: flag frequent leave patterns for faculty/HOD visibility (does not block the request)
    const frequentFlag = detectFrequentLeaves(previousLeaves);

    res.status(201).json({ success: true, leave, durationDays, requiresHodApproval, frequentFlag });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/leaves/:id/review  (faculty advisor or HOD)
// body: { decision: 'approved' | 'rejected', remarks? }
exports.reviewLeave = async (req, res, next) => {
  try {
    const { decision, remarks } = req.body;
    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      { status: decision, facultyRemarks: remarks, reviewedBy: req.user._id, reviewedAt: new Date() },
      { new: true }
    ).populate('student', 'name parentEmail');

    if (!leave) return res.status(404).json({ success: false, message: 'Leave request not found' });

    // Notify parent of the decision
    if (leave.student?.parentEmail) {
      await sendMail({
        to: leave.student.parentEmail,
        subject: `Leave Request ${decision === 'approved' ? 'Approved' : 'Rejected'} - ${leave.student.name}`,
        html: `<p>Dear Parent,</p><p>The leave request for <b>${leave.student.name}</b> (${new Date(
          leave.fromDate
        ).toDateString()} - ${new Date(leave.toDate).toDateString()}) has been <b>${decision}</b>.</p>${
          remarks ? `<p>Remarks: ${remarks}</p>` : ''
        }`,
      });
    }

    res.json({ success: true, leave });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/leaves/student/:studentId
exports.getStudentLeaves = async (req, res, next) => {
  try {
    const leaves = await Leave.find({ student: req.params.studentId }).sort({ createdAt: -1 });
    res.json({ success: true, leaves });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/leaves/pending  (faculty advisor queue - short leaves only)
exports.getPendingLeaves = async (req, res, next) => {
  try {
    const leaves = await Leave.find({ status: 'pending', requiresHodApproval: false })
      .populate('student', 'name rollNumber department year section')
      .sort({ createdAt: 1 });
    res.json({ success: true, leaves });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/leaves/pending-hod/:department  (long leaves needing HOD sign-off)
exports.getPendingHodLeaves = async (req, res, next) => {
  try {
    const students = await require('../models/User').find({ department: req.params.department }).select('_id');
    const studentIds = students.map((s) => s._id);

    const leaves = await Leave.find({
      status: 'pending',
      requiresHodApproval: true,
      student: { $in: studentIds },
    })
      .populate('student', 'name rollNumber department year section')
      .sort({ createdAt: 1 });

    res.json({ success: true, leaves });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/leaves/department-report/:department  (HOD monthly stats)
exports.getDepartmentLeaveReport = async (req, res, next) => {
  try {
    const students = await require('../models/User').find({ department: req.params.department }).select('_id');
    const studentIds = students.map((s) => s._id);

    const leaves = await Leave.find({ student: { $in: studentIds } });

    const byType = {};
    leaves.forEach((l) => {
      byType[l.leaveType] = (byType[l.leaveType] || 0) + 1;
    });

    res.json({
      success: true,
      department: req.params.department,
      total: leaves.length,
      approved: leaves.filter((l) => l.status === 'approved').length,
      rejected: leaves.filter((l) => l.status === 'rejected').length,
      pending: leaves.filter((l) => l.status === 'pending').length,
      byType,
    });
  } catch (err) {
    next(err);
  }
};
