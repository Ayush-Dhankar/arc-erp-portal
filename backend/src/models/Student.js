const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    dateOfBirth: { type: Date, required: true },
    age: {
      type: Number,
      required: true,
      min: [18, 'Students must be autistic adults aged 18 or above'],
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Non-binary', 'Prefer not to say', 'Other'],
      required: true,
    },
    parents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Parent' }],
    contactDetails: {
      phone: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      address: { type: String, trim: true, default: '' },
      emergencyContactName: { type: String, trim: true, default: '' },
      emergencyContactPhone: { type: String, trim: true, default: '' },
    },
    admissionDate: { type: Date, default: Date.now },
    existingMedicalDiagnosis: { type: String, trim: true, default: '' },
    medicalHistory: { type: String, trim: true, default: '' },
    previousTrainingHistory: { type: String, trim: true, default: '' },
    interestsAndAbilities: { type: String, trim: true, default: '' },
    supportRequirements: { type: String, trim: true, default: '' },
    assignedSpecialists: [
      { type: mongoose.Schema.Types.ObjectId, ref: 'Specialist' },
    ],
    assignedTrainers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Trainer' }],
    onboardingStatus: {
      type: String,
      enum: ['Pending Approval', 'Approved', 'Needs Info', 'Rejected'],
      default: 'Approved',
    },
    submittedByParent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Parent',
      default: null,
    },
    approvalNotes: { type: String, trim: true, default: '' },
    approvedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Student', studentSchema);
