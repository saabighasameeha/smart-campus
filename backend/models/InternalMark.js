const mongoose = require('mongoose');

const internalMarkSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    examName: { type: String, required: true }, // e.g. Internal 1, Internal 2
    marksObtained: { type: Number, required: true },
    maxMarks: { type: Number, required: true, default: 100 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InternalMark', internalMarkSchema);
