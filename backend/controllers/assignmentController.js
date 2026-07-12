const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const User = require('../models/User');
const { predictAssignmentCompletion, predictDeadlineMissRisk } = require('../utils/aiLogic');
const { sendMail } = require('../utils/mailer');

// @route POST /api/assignments  (faculty)
exports.createAssignment = async (req, res, next) => {
  try {
    const { subject, title, description, dueDate, department, year, section } = req.body;
    const attachment = req.file ? `/uploads/${req.file.filename}` : undefined;

    const assignment = await Assignment.create({
      subject,
      title,
      description,
      dueDate,
      attachment,
      department,
      year,
      section,
      createdBy: req.user._id,
    });

    const students = await User.find({ role: 'student', department, year, section });
    const subs = students.map((s) => ({
      assignment: assignment._id,
      student: s._id,
      status: 'pending',
    }));
    if (subs.length) await Submission.insertMany(subs);

    for (const student of students) {
      await sendMail({
        to: student.email,
        subject: `New Assignment: ${title}`,
        html: `<p>Dear ${student.name},</p><p>A new assignment <b>${title}</b> has been published for your class.</p><p>Submission deadline: ${new Date(dueDate).toDateString()}</p>`,
      });
    }

    res.status(201).json({ success: true, assignment });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/assignments/class?department=&year=&section=
exports.getClassAssignments = async (req, res, next) => {
  try {
    const { department, year, section } = req.query;
    const assignments = await Assignment.find({ department, year, section })
      .populate('subject', 'name code')
      .sort({ dueDate: 1 });
    res.json({ success: true, assignments });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/assignments/faculty/:facultyId
exports.getFacultyAssignments = async (req, res, next) => {
  try {
    const assignments = await Assignment.find({ createdBy: req.params.facultyId })
      .populate('subject', 'name code')
      .sort({ createdAt: -1 });
    res.json({ success: true, assignments });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/assignments/student/:studentId
exports.getStudentAssignments = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const submissions = await Submission.find({ student: studentId })
      .populate({ path: 'assignment', populate: { path: 'subject', select: 'name code' } })
      .sort({ createdAt: -1 });

    // mark late if past due date and still pending
    const now = new Date();
    const enriched = submissions.map((s) => {
      const obj = s.toObject();
      if (obj.status === 'pending' && obj.assignment && new Date(obj.assignment.dueDate) < now) {
        obj.status = 'late';
      }
      return obj;
    });

    res.json({ success: true, submissions: enriched });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/assignments/submission/:id  (CR marks received)
exports.markSubmission = async (req, res, next) => {
  try {
    const { status } = req.body; // 'submitted' | 'pending' | 'late'
    const submission = await Submission.findByIdAndUpdate(
      req.params.id,
      { status, submittedAt: status === 'submitted' ? new Date() : null, markedBy: req.user._id },
      { new: true }
    ).populate('student', 'name email');
    if (!submission) return res.status(404).json({ success: false, message: 'Submission not found' });

    if (status === 'submitted' && submission.student?.email) {
      await sendMail({
        to: submission.student.email,
        subject: 'Assignment Submitted Successfully',
        html: `<p>Hi ${submission.student.name},</p><p>Your assignment has been received successfully.</p>`,
      });
    }

    res.json({ success: true, submission });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/assignments/faculty-analytics/:assignmentId
exports.getFacultyAnalytics = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;
    const submissions = await Submission.find({ assignment: assignmentId }).populate('student', 'name rollNumber');

    const total = submissions.length;
    const submitted = submissions.filter((s) => s.status === 'submitted').length;
    const pending = submissions.filter((s) => s.status === 'pending').length;
    const late = submissions.filter((s) => s.status === 'late').length;

    res.json({
      success: true,
      total,
      submitted,
      pending,
      late,
      submissionPercentage: total > 0 ? Math.round((submitted / total) * 10000) / 100 : 0,
      pendingStudents: submissions.filter((s) => s.status !== 'submitted').map((s) => s.student),
    });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/assignments/ai/completion-score/:studentId
exports.getCompletionScore = async (req, res, next) => {
  try {
    const { studentId } = req.params;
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

    const completion = predictAssignmentCompletion({
      totalAssigned: submissions.length,
      submittedOnTime,
      submittedLate,
      missed,
    });

    const deadlineRisk = predictDeadlineMissRisk({
      pastLateCount: submittedLate,
      pastMissedCount: missed,
      totalPast: submissions.length,
    });

    res.json({ success: true, completion, deadlineRisk });
  } catch (err) {
    next(err);
  }
};
