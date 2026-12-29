const mongoose = require('mongoose');

const INTERACTIVE_OPTIONS = [
  'Independently',
  'With minimal assistance',
  'With moderate assistance',
  'With substantial assistance',
  'Unable to perform currently',
  'Not applicable',
];

const LEGACY_OPTIONS = [
  'Independent',
  'Prompting required',
  'Partial assistance',
  'Full assistance',
  'Not assessed',
  'Not applicable',
  'Declined',
];

const ALL_ASSESSMENT_OPTIONS = Array.from(
  new Set([...INTERACTIVE_OPTIONS, ...LEGACY_OPTIONS])
);

const responseSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, trim: true },
    question: { type: String, required: true, trim: true },
    rating: {
      type: String,
      enum: ALL_ASSESSMENT_OPTIONS,
      default: 'Not applicable',
    },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const categoryScoreSchema = new mongoose.Schema(
  {
    category: { type: String, required: true },
    score: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    percentage: { type: Number, default: null },
    supportLevel: { type: String, default: 'Not assessed' },
    itemCount: { type: Number, default: 0 },
    assessedCount: { type: Number, default: 0 },
    specialistMapping: { type: String, default: '' },
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    specialist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialist',
      default: null,
    },
    specialization: { type: String, required: true },
    category: { type: String, default: '' },
    reason: { type: String, required: true },
    availabilitySummary: { type: String, default: '' },
    activeWorkload: { type: Number, default: 0 },
    matchScore: { type: Number, default: 0 },
    allocated: { type: Boolean, default: false },
  },
  { _id: false }
);

const assessmentSchema = new mongoose.Schema(
  {
    assessmentId: { type: String, required: true, unique: true, trim: true },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    assessmentType: {
      type: String,
      enum: [
        'Initial',
        'Parent Initial',
        'Specialist Detailed',
        'Reassessment',
        'Periodic Review',
      ],
      default: 'Initial',
    },
    assessmentDate: { type: Date, required: true, default: Date.now },
    specialist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialist',
      default: null,
    },
    submittedByRole: {
      type: String,
      enum: ['admin', 'parent', 'specialist'],
      default: 'admin',
    },
    validatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialist',
      default: null,
    },
    validatedAt: { type: Date, default: null },
    validationNotes: { type: String, trim: true, default: '' },
    previousAssessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
      default: null,
    },
    isDraft: { type: Boolean, default: false },
    currentSection: { type: Number, default: 0 },
    responses: [responseSchema],
    categoryScores: [categoryScoreSchema],
    overallScore: { type: Number, default: null },
    recommendations: [recommendationSchema],
    observations: { type: String, trim: true, default: '' },
    strengths: { type: String, trim: true, default: '' },
    areasRequiringSupport: { type: String, trim: true, default: '' },
    recommendedTrainingMethods: [
      { type: mongoose.Schema.Types.ObjectId, ref: 'TrainingMethod' },
    ],
    nextAssessmentDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ['Draft', 'Pending', 'Completed', 'Validated'],
      default: 'Completed',
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

assessmentSchema.statics.ASSESSMENT_OPTIONS = INTERACTIVE_OPTIONS;
assessmentSchema.statics.ALL_ASSESSMENT_OPTIONS = ALL_ASSESSMENT_OPTIONS;

module.exports = mongoose.model('Assessment', assessmentSchema);
