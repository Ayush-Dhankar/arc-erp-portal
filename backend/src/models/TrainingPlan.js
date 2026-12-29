const mongoose = require('mongoose');

const assignedMethodSchema = new mongoose.Schema(
  {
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
    objective: { type: String, trim: true, default: '' },
    frequency: { type: String, trim: true, default: '3 times a week' },
    sessionDurationMinutes: { type: Number, default: 60 },
    specialInstructions: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const developmentGoalSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: 'General' },
    baseline: { type: String, trim: true, default: '' },
    target: { type: String, trim: true, default: '' },
    currentStatus: {
      type: String,
      enum: ['Not Started', 'In Progress', 'Achieved', 'Needs Support'],
      default: 'In Progress',
    },
    progressNotes: { type: String, trim: true, default: '' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const trainingPlanSchema = new mongoose.Schema(
  {
    planId: { type: String, required: true, unique: true, trim: true },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
      default: null,
    },
    revisionOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingPlan',
      default: null,
    },
    specialist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialist',
      required: true,
    },
    primaryTrainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trainer',
      default: null,
    },
    trainingCategory: { type: String, trim: true, default: '' },
    title: { type: String, trim: true, default: 'Individualized Training Plan' },
    objectives: { type: String, trim: true, default: '' },
    initialPerformance: { type: String, trim: true, default: '' },
    targetPerformance: { type: String, trim: true, default: '' },
    frequency: { type: String, trim: true, default: 'Weekly' },
    sessionDurationMinutes: { type: Number, default: 60 },
    startDate: { type: Date, required: true, default: Date.now },
    reviewDate: { type: Date, default: null },
    specialInstructions: { type: String, trim: true, default: '' },
    methods: [assignedMethodSchema],
    developmentGoals: [developmentGoalSchema],
    status: {
      type: String,
      enum: ['Active', 'Completed', 'Superseded', 'Archived'],
      default: 'Active',
    },
    createdByRole: {
      type: String,
      enum: ['admin', 'specialist'],
      default: 'admin',
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'trainingPlans' }
);

module.exports = mongoose.model('TrainingPlan', trainingPlanSchema);
