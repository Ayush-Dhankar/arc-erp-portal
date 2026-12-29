const mongoose = require('mongoose');

const trainerSchema = new mongoose.Schema(
  {
    trainerId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    qualification: { type: String, required: true, trim: true },
    experience: { type: String, trim: true, default: '' },
    trainingSpecialization: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: '' },
    availability: { type: String, trim: true, default: '' },
    availableDays: [{ type: String }],
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Trainer', trainerSchema);
