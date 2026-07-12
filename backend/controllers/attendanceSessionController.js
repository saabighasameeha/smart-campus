const AttendanceSession = require('../models/AttendanceSession');
const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const User = require('../models/User');
const { classifyAttendanceByTime } = require('../utils/aiLogic');

// @route POST /api/attendance-sessions/start  (faculty)
// body: { subject, presentWindowMinutes?, lateWindowMinutes? }
exports.startSession = async (req, res, next) => {
  try {
    const { subject, presentWindowMinutes = 10, lateWindowMinutes = 20 } = req.body;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Auto-close any previous open session for this subject/date to avoid duplicates
    await AttendanceSession.updateMany(
      { subject, date: today, status: 'open' },
      { status: 'closed', closedAt: new Date() }
    );

    const session = await AttendanceSession.create({
      subject,
      date: today,
      startedAt: new Date(),
      presentWindowMinutes,
      lateWindowMinutes,
      status: 'open',
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, session });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/attendance-sessions/active/:subjectId
exports.getActiveSession = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const session = await AttendanceSession.findOne({
      subject: req.params.subjectId,
      date: today,
      status: 'open',
    }).sort({ createdAt: -1 });

    if (!session) return res.json({ success: true, session: null });

    // Include roster with live status so faculty/CR see present/late/absent-so-far
    const subject = await Subject.findById(req.params.subjectId);
    const students = await User.find({
      role: { $in: ['student', 'cr'] },
      department: subject.department,
      year: subject.year,
      section: subject.section,
    }).select('name rollNumber');

    const marked = await Attendance.find({ session: session._id });
    const markedMap = new Map(marked.map((m) => [m.student.toString(), m.status]));

    const roster = students.map((s) => ({
      student: s,
      status: markedMap.get(s._id.toString()) || 'not_marked',
    }));

    res.json({ success: true, session, roster });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/attendance-sessions/mark  (faculty marks a student as arrived, right now)
// body: { sessionId, student }
exports.markArrival = async (req, res, next) => {
  try {
    const { sessionId, student } = req.body;
    const session = await AttendanceSession.findById(sessionId);
    if (!session || session.status !== 'open') {
      return res.status(400).json({ success: false, message: 'Attendance session is not open' });
    }

    const now = new Date();
    const status = classifyAttendanceByTime(session.startedAt, now, session.presentWindowMinutes, session.lateWindowMinutes);

    const record = await Attendance.findOneAndUpdate(
      { student, subject: session.subject, date: session.date },
      { status, markedBy: req.user._id, session: session._id },
      { new: true, upsert: true }
    );

    res.json({ success: true, record, computedStatus: status });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/attendance-sessions/:id/close  (faculty ends the session)
// Any student in the class not yet marked is auto-marked absent.
exports.closeSession = async (req, res, next) => {
  try {
    const session = await AttendanceSession.findById(req.params.id);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' });

    session.status = 'closed';
    session.closedAt = new Date();
    await session.save();

    const subject = await Subject.findById(session.subject);
    const students = await User.find({
      role: { $in: ['student', 'cr'] },
      department: subject.department,
      year: subject.year,
      section: subject.section,
    });

    const alreadyMarked = await Attendance.find({ subject: session.subject, date: session.date }).select('student');
    const markedIds = new Set(alreadyMarked.map((m) => m.student.toString()));

    const absentees = students.filter((s) => !markedIds.has(s._id.toString()));
    const ops = absentees.map((s) => ({
      insertOne: {
        document: {
          student: s._id,
          subject: session.subject,
          date: session.date,
          status: 'absent',
          markedBy: req.user._id,
          session: session._id,
        },
      },
    }));
    if (ops.length) await Attendance.bulkWrite(ops);

    res.json({ success: true, session, autoMarkedAbsent: absentees.length });
  } catch (err) {
    next(err);
  }
};
