const mongoose = require('mongoose');

const fineSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: {
      type: String,
      enum: ['uniform', 'haircut', 'id_card', 'late_entry', 'library', 'lab_damage', 'discipline', 'other'],
      required: true,
    },
    description: { type: String },
    amount: { type: Number, required: true, default: 0 },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    paidAt: { type: Date },
    receiptNumber: { type: String, default: null },
    markedPaidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Fine', fineSchema);
