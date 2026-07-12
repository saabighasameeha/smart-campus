const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const User = require('../models/User');
const { calculateAttendancePercentage, predictAttendanceShortage, buildRiskProfile } = require('../utils/aiLogic');
const { sendMail } = require('../utils/mailer');

// @route POST /api/attendance/mark  (faculty)
// body: { subject, date, records: [{ student, status }] }
exports.markAttendance = async (req, res, next) => {
  try {
    const { subject, date, records } = req.body;

    const ops = records.map((r) => ({
      updateOne: {
        filter: { student: r.student, subject, date: new Date(date) },
        update: {
          $set: {
            status: r.status,
            markedBy: req.user._id,
          },
        },
        upsert: true,
      },
    }));

    await Attendance.bulkWrite(ops);

    // Notify parents for absentees and flag low-attendance students
    const absentees = records.filter((r) => r.status === 'absent');
    for (const a of absentees) {
      const student = await User.findById(a.student);
      if (student && student.parentEmail) {
        const periodName = subject ? `First Period` : 'Attendance';
        await sendMail({
          to: student.parentEmail,
          subject: `Absence Alert - ${student.name}`,
          html: `<p>Dear Parent,</p><p>Your ward <b>${student.name}</b> (Roll No: <b>${student.rollNumber || 'N/A'}</b>, Department: <b>${student.department || 'N/A'}</b>) was marked <b>absent</b> on <b>${new Date(date).toDateString()}</b> for <b>${periodName}</b>.</p><p>Attendance Status: Absent</p><p>Kindly contact the college office if you need further details.</p>`,
        });
      }
    }

    const attendanceRecords = await Attendance.find({ student: { $in: records.map((r) => r.student) } });
    for (const record of records) {
      const studentRecords = attendanceRecords.filter((item) => item.student.toString() === record.student.toString());
      const percentage = calculateAttendancePercentage(studentRecords);
      const prediction = predictAttendanceShortage(percentage);
      if (prediction.atRisk) {
        const student = await User.findById(record.student);
        if (student?.parentEmail) {
          await sendMail({
            to: [student.email, student.parentEmail],
            subject: `Attendance Warning - ${student.name}`,
            html: `<p>Dear Student/Parent,</p><p>${student.name} currently has <b>${percentage}%</b> attendance and requires immediate attention.</p><p>${prediction.message}</p>`,
          });
        }
      }
    }

    res.json({ success: true, message: 'Attendance marked successfully' });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/attendance/student/:studentId
exports.getStudentAttendance = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { subject } = req.query;

    const filter = { student: studentId };
    if (subject) filter.subject = subject;

    const records = await Attendance.find(filter).populate('subject', 'name code').sort({ date: -1 });
    const percentage = calculateAttendancePercentage(records);
    const prediction = predictAttendanceShortage(percentage);
    const riskProfile = buildRiskProfile({ attendancePercentage: percentage, assignmentScore: 100, internalMarksPercentage: 0, fineCount: 0 });

    res.json({ success: true, percentage, prediction, records, riskProfile });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/attendance/subject/:subjectId?date=YYYY-MM-DD
exports.getSubjectAttendance = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const { date } = req.query;

    const filter = { subject: subjectId };
    if (date) filter.date = new Date(date);

    const records = await Attendance.find(filter).populate('student', 'name rollNumber').sort({ date: -1 });
    res.json({ success: true, records });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/attendance/analytics/:department
exports.getDepartmentAnalytics = async (req, res, next) => {
  try {
    const { department } = req.params;

    const subjects = await Subject.find({ department });
    const subjectIds = subjects.map((s) => s._id);

    const records = await Attendance.find({ subject: { $in: subjectIds } });
    const total = records.length;
    const present = records.filter((r) => r.status === 'present' || r.status === 'late').length;

    res.json({
      success: true,
      department,
      totalRecords: total,
      overallPercentage: total > 0 ? Math.round((present / total) * 10000) / 100 : 0,
    });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/attendance/:id  (edit a single attendance record)
exports.editAttendance = async (req, res, next) => {
  try {
    const { status } = req.body;
    const record = await Attendance.findByIdAndUpdate(
      req.params.id,
      { status, markedBy: req.user._id },
      { new: true }
    );
    if (!record) return res.status(404).json({ success: false, message: 'Record not found' });
    res.json({ success: true, record });
  } catch (err) {
    next(err);
  }
};
