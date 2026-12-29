const mongoose = require('mongoose');

const SUPPORT_LEVELS = [
  'Independently',
  'With minimal assistance',
  'With moderate assistance',
  'With substantial assistance',
  'Unable to perform currently',
  'Independent',
  'Prompting required',
  'Partial assistance',
  'Full assistance',
  'Not assessed',
  'Not applicable',
  'Declined',
];

const ATTENDANCE_STATUSES = [
  'Present',
  'Absent',
  'Completed',
  'Partially completed',
  'Cancelled',
  'Declined',
];

const stepRecordSchema = new mongoose.Schema(
  {
    stepName: { type: String, required: true, trim: true },
    supportLevel: {
      type: String,
      enum: SUPPORT_LEVELS,
      default: 'Not assessed',
    },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const goalEvaluationSchema = new mongoose.Schema(
  {
    goalId: { type: mongoose.Schema.Types.ObjectId, default: null },
    goalTitle: { type: String, required: true, trim: true },
    rating: {
      type: String,
      enum: ['Achieved', 'Progressing', 'Needs Support', 'Not Practiced'],
      default: 'Progressing',
    },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const trainingSessionSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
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
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      default: null,
    },
    mode: {
      type: String,
      enum: ['Online', 'Offline'],
      default: 'Offline',
    },
    sessionDate: { type: Date, required: true, default: Date.now },
    attendanceStatus: {
      type: String,
      enum: ATTENDANCE_STATUSES,
      required: true,
      default: 'Present',
    },
    participation: {
      type: String,
      enum: ['High', 'Moderate', 'Low', 'Minimal', 'Declined'],
      default: 'Moderate',
    },
    activitiesPerformed: { type: String, trim: true, default: '' },
    assistanceRequired: {
      type: String,
      enum: SUPPORT_LEVELS,
      default: 'Not assessed',
    },
    stepRecords: [stepRecordSchema],
    goalEvaluations: [goalEvaluationSchema],
    sessionScore: { type: Number, default: null },
    performanceObservations: { type: String, trim: true, default: '' },
    achievements: { type: String, trim: true, default: '' },
    improvements: { type: String, trim: true, default: '' },
    difficulties: { type: String, trim: true, default: '' },
    nextSessionRecommendations: { type: String, trim: true, default: '' },
    additionalRemarks: { type: String, trim: true, default: '' },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'trainingSessions' }
);

trainingSessionSchema.statics.ATTENDANCE_STATUSES = ATTENDANCE_STATUSES;
trainingSessionSchema.statics.SUPPORT_LEVELS = SUPPORT_LEVELS;

module.exports = mongoose.model('TrainingSession', trainingSessionSchema);
