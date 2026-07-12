const mongoose = require('mongoose');

const collectionSessionSchema = new mongoose.Schema(
  {
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
    openedAt: { type: Date, required: true },
    closesAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 10 },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    openedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    confirmedByCR: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CollectionSession', collectionSessionSchema);
