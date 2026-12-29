const mongoose = require('mongoose');

const trainingMethodSchema = new mongoose.Schema(
  {
    trainingId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingCategory',
      required: true,
    },
    description: { type: String, trim: true, default: '' },
    objective: { type: String, trim: true, default: '' },
    durationMinutes: { type: Number, default: 60 },
    requiredMaterials: { type: String, trim: true, default: '' },
    trainingSteps: [{ type: String, trim: true }],
    suitableTrainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trainer',
      default: null,
    },
    status: {
      type: String,
      enum: ['Active', 'Archived'],
      default: 'Active',
    },
  },
  { timestamps: true, collection: 'trainingMethods' }
);

module.exports = mongoose.model('TrainingMethod', trainingMethodSchema);
