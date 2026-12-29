const mongoose = require('mongoose');

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const scheduleSchema = new mongoose.Schema(
  {
    sessionType: {
      type: String,
      enum: ['Individual', 'Group'],
      default: 'Individual',
    },
    mode: {
      type: String,
      enum: ['Online', 'Offline'],
      default: 'Offline',
    },
    meetingLink: { type: String, trim: true, default: '' },
    students: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: true,
      },
    ],
    trainingMethod: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingMethod',
      required: true,
    },
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trainer',
      default: null,
    },
    specialist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialist',
      default: null,
    },
    trainingPlan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingPlan',
      default: null,
    },
    isRecurring: { type: Boolean, default: true },
    date: { type: Date, default: null },
    recurringDays: [{ type: String, enum: DAYS_OF_WEEK }],
    startTime: { type: String, required: true }, // "HH:MM"
    endTime: { type: String, required: true }, // "HH:MM"
    durationMinutes: { type: Number, default: 60 },
    notes: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['Scheduled', 'Live', 'Cancelled', 'Completed'],
      default: 'Scheduled',
    },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

scheduleSchema.statics.DAYS_OF_WEEK = DAYS_OF_WEEK;

module.exports = mongoose.model('Schedule', scheduleSchema);
