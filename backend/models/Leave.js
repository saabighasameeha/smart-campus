const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    leaveType: { type: String, enum: ['sick', 'on_duty', 'personal', 'emergency'], required: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    reason: { type: String, required: true },
    proof: { type: String }, // uploaded medical certificate / OD proof, optional
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    // Long leaves (beyond a configurable number of days) require HOD approval instead of just faculty advisor
    requiresHodApproval: { type: Boolean, default: false },
    facultyRemarks: { type: String },
    aiRecommendation: {
      label: { type: String, enum: ['Recommended to Approve', 'Review Required', 'High Attendance Risk'] },
      details: { type: mongoose.Schema.Types.Mixed },
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Leave', leaveSchema);
