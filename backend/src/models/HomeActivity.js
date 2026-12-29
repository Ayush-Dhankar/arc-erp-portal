const mongoose = require('mongoose');

const homeActivitySchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    trainingMethod: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingMethod',
      default: null,
    },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Parent',
      default: null,
    },
    activityTitle: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    assignedDate: { type: Date, default: Date.now },
    completedDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ['Assigned', 'Completed', 'Partially Completed', 'Skipped'],
      default: 'Assigned',
    },
    supportLevel: {
      type: String,
      enum: [
        'Independent',
        'Prompting required',
        'Partial assistance',
        'Full assistance',
        'Not assessed',
        'Not applicable',
        'Declined',
      ],
      default: 'Not assessed',
    },
    parentNotes: { type: String, trim: true, default: '' },
    assignedByAdmin: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'homeActivities' }
);

module.exports = mongoose.model('HomeActivity', homeActivitySchema);
