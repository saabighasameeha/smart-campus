const CollectionSession = require('../models/CollectionSession');
const Submission = require('../models/Submission');
const Assignment = require('../models/Assignment');

// @route POST /api/assignment-collection/:assignmentId/start  (faculty)
// body: { durationMinutes? }
exports.startCollection = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;
    const { durationMinutes = 10 } = req.body;

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });

    // Close any previous open session for this assignment
    await CollectionSession.updateMany(
      { assignment: assignmentId, status: 'open' },
      { status: 'closed' }
    );

    const now = new Date();
    const session = await CollectionSession.create({
      assignment: assignmentId,
      openedAt: now,
      closesAt: new Date(now.getTime() + durationMinutes * 60000),
      durationMinutes,
      status: 'open',
      openedBy: req.user._id,
    });

    res.status(201).json({ success: true, session });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/assignment-collection/:assignmentId/active
// Returns the current open (and not-yet-expired) session, plus live submitted/pending counts
exports.getActiveCollection = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;
    const now = new Date();

    let session = await CollectionSession.findOne({ assignment: assignmentId, status: 'open' }).sort({ createdAt: -1 });

    // Auto-expire if past closesAt
    if (session && session.closesAt < now) {
      session.status = 'closed';
      await session.save();
    }

    const submissions = await Submission.find({ assignment: assignmentId }).populate('student', 'name rollNumber');
    const submitted = submissions.filter((s) => s.status === 'submitted');
    const pending = submissions.filter((s) => s.status !== 'submitted');

    res.json({
      success: true,
      session: session && session.status === 'open' ? session : null,
      submittedCount: submitted.length,
      pendingCount: pending.length,
      submittedStudents: submitted.map((s) => s.student),
      pendingStudents: pending.map((s) => s.student),
    });
  } catch (err) {
    next(err);
  }
};

// @route POST /api/assignment-collection/:assignmentId/submit  (student, only while window is open)
exports.submitWithinWindow = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;
    const now = new Date();

    const session = await CollectionSession.findOne({
      assignment: assignmentId,
      status: 'open',
      closesAt: { $gte: now },
    }).sort({ createdAt: -1 });

    if (!session) {
      return res.status(403).json({
        success: false,
        message: 'Collection window is not open right now. Ask your faculty to start collection.',
      });
    }

    const submission = await Submission.findOneAndUpdate(
      { assignment: assignmentId, student: req.user._id },
      { status: 'submitted', submittedAt: now },
      { new: true, upsert: true }
    );

    res.json({ success: true, message: 'Collected Successfully', submission });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/assignment-collection/:assignmentId/close  (faculty)
exports.closeCollection = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;
    await CollectionSession.updateMany({ assignment: assignmentId, status: 'open' }, { status: 'closed' });
    res.json({ success: true, message: 'Collection window closed' });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/assignment-collection/:assignmentId/confirm  (CR confirms collection is done)
exports.confirmCollection = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;
    const session = await CollectionSession.findOneAndUpdate(
      { assignment: assignmentId },
      { confirmedByCR: true },
      { new: true, sort: { createdAt: -1 } }
    );
    res.json({ success: true, session });
  } catch (err) {
    next(err);
  }
};
