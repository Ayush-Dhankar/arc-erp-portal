const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Parent',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    category: {
      type: String,
      enum: [
        'Training Feedback',
        'Home Observation',
        'Concern',
        'Question',
        'Appointment Request',
      ],
      required: true,
      default: 'Training Feedback',
    },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Open', 'Replied', 'Closed'],
      default: 'Open',
    },
    adminReply: { type: String, trim: true, default: '' },
    repliedAt: { type: Date, default: null },
    repliedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'feedback' }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
