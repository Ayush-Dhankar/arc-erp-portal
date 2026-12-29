const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const assessmentTemplateSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, unique: true, trim: true },
    description: { type: String, trim: true, default: '' },
    order: { type: Number, default: 0 },
    weight: { type: Number, default: 1 },
    specialistMapping: { type: String, trim: true, default: 'Special Educator' },
    questions: [questionSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'assessmentTemplates' }
);

module.exports = mongoose.model('AssessmentTemplate', assessmentTemplateSchema);
