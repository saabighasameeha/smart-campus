const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    department: { type: String, required: true },
    year: { type: Number, required: true },
    section: { type: String, required: true },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Live attendance check-in window (opened by faculty when class starts)
    attendanceWindowOpen: { type: Boolean, default: false },
    attendanceWindowStart: { type: Date, default: null }, // scheduled class start time (9:00 AM etc.)
    attendanceWindowOpenedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subject', subjectSchema);
