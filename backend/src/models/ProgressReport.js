const mongoose = require('mongoose');

const progressReportSchema = new mongoose.Schema(
  {
    reportId: { type: String, required: true, unique: true, trim: true },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    specialist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialist',
      default: null,
    },
    reportDate: { type: Date, required: true, default: Date.now },
    periodStart: { type: Date, default: null },
    periodEnd: { type: Date, default: null },
    initialAssessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
      default: null,
    },
    recentAssessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
      default: null,
    },
    summaryMetrics: {
      totalSessionsRecorded: { type: Number, default: 0 },
      completedOrPresentSessions: { type: Number, default: 0 },
      absentSessions: { type: Number, default: 0 },
      partiallyCompletedSessions: { type: Number, default: 0 },
      attendanceRate: { type: Number, default: null },
      skillsImprovedCount: { type: Number, default: 0 },
      totalComparableSkills: { type: Number, default: 0 },
    },
    specialistObservations: { type: String, trim: true, default: '' },
    skillDevelopmentNotes: { type: String, trim: true, default: '' },
    recommendations: { type: String, trim: true, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'progressReports' }
);

module.exports = mongoose.model('ProgressReport', progressReportSchema);
