const Fine = require('../models/Fine');
const User = require('../models/User');
const { detectDuplicateFine, detectRepeatOffender } = require('../utils/aiLogic');

// @route POST /api/fines  (faculty issues fine)
exports.issueFine = async (req, res, next) => {
  try {
    const { student, reason, description, amount, date } = req.body;

    const existingFines = await Fine.find({ student });
    const isDuplicate = detectDuplicateFine(existingFines, { student, reason, date: date || new Date() });

    if (isDuplicate) {
      return res.status(400).json({
        success: false,
        message: 'Duplicate fine detected: this student already has a fine for the same reason today.',
      });
    }

    const fine = await Fine.create({
      student,
      reason,
      description,
      amount,
      date: date || new Date(),
      issuedBy: req.user._id,
    });

    res.status(201).json({ success: true, fine });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/fines/:id/approve  (office)
exports.approveFine = async (req, res, next) => {
  try {
    const { decision } = req.body; // 'approved' | 'rejected'
    const fine = await Fine.findByIdAndUpdate(
      req.params.id,
      { approvalStatus: decision, approvedBy: req.user._id },
      { new: true }
    );
    if (!fine) return res.status(404).json({ success: false, message: 'Fine not found' });
    res.json({ success: true, fine });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/fines/:id/pay
// body: { receiptNumber }  -- office enters this after collecting cash/UPI payment
exports.payFine = async (req, res, next) => {
  try {
    const { receiptNumber } = req.body;
    if (!receiptNumber) {
      return res.status(400).json({ success: false, message: 'Receipt number is required to mark a fine as paid' });
    }
    const fine = await Fine.findByIdAndUpdate(
      req.params.id,
      { paymentStatus: 'paid', paidAt: new Date(), receiptNumber, markedPaidBy: req.user._id },
      { new: true }
    );
    if (!fine) return res.status(404).json({ success: false, message: 'Fine not found' });
    res.json({ success: true, fine });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/fines/search?rollNumber=CSE2A001  (office staff lookup)
exports.searchByRollNumber = async (req, res, next) => {
  try {
    const { rollNumber } = req.query;
    if (!rollNumber) {
      return res.status(400).json({ success: false, message: 'rollNumber query param is required' });
    }
    const student = await User.findOne({ rollNumber: new RegExp(`^${rollNumber}$`, 'i'), role: { $in: ['student', 'cr'] } });
    if (!student) {
      return res.status(404).json({ success: false, message: 'No student found with that roll number' });
    }
    const fines = await Fine.find({ student: student._id }).sort({ date: -1 });
    res.json({ success: true, student, fines });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/fines/student/:studentId
exports.getStudentFines = async (req, res, next) => {
  try {
    const fines = await Fine.find({ student: req.params.studentId }).sort({ date: -1 });
    const repeatOffender = detectRepeatOffender(fines);
    res.json({ success: true, fines, repeatOffender });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/fines/department-analytics/:department
exports.getDepartmentFineAnalytics = async (req, res, next) => {
  try {
    // Requires student population to filter by department
    const fines = await Fine.find().populate({
      path: 'student',
      match: { department: req.params.department },
      select: 'name department',
    });
    const filtered = fines.filter((f) => f.student);

    const totalAmount = filtered.reduce((sum, f) => sum + f.amount, 0);
    const paid = filtered.filter((f) => f.paymentStatus === 'paid').length;
    const pending = filtered.filter((f) => f.paymentStatus === 'unpaid').length;

    res.json({ success: true, totalFines: filtered.length, totalAmount, paid, pending });
  } catch (err) {
    next(err);
  }
};
