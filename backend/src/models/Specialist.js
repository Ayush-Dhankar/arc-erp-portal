const mongoose = require('mongoose');

const SPECIALIZATIONS = [
  'Psychiatrist',
  'Psychologist',
  'Occupational Therapist',
  'Speech Therapist',
  'Physiotherapist',
  'Special Educator',
  'Vocational Specialist',
  'General Physician',
  'Other',
];

const specialistSchema = new mongoose.Schema(
  {
    doctorId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    specialization: {
      type: String,
      required: true,
      trim: true,
    },
    qualification: { type: String, required: true, trim: true },
    experience: { type: String, trim: true, default: '' },
    phone: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: '' },
    availableDays: [{ type: String }],
    availableTimings: { type: String, trim: true, default: '' },
    maxActiveStudents: { type: Number, default: 12 },
    notes: { type: String, trim: true, default: '' },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

specialistSchema.statics.SPECIALIZATIONS = SPECIALIZATIONS;

module.exports = mongoose.model('Specialist', specialistSchema);
