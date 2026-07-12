const mongoose = require('mongoose');

const attendanceSessionSchema = new mongoose.Schema(
  {
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    date: { type: Date, required: true }, // normalized to midnight of the class day
    startedAt: { type: Date, required: true }, // exact moment faculty opened the session (class start time)
    presentWindowMinutes: { type: Number, default: 10 }, // e.g. 9:00-9:10 => present
    lateWindowMinutes: { type: Number, default: 20 }, // e.g. 9:10-9:20 => late, after => absent
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    closedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AttendanceSession', attendanceSessionSchema);
