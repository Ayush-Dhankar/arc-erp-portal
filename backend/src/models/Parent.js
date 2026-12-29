const mongoose = require('mongoose');

const parentSchema = new mongoose.Schema(
  {
    parentId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: true, trim: true },
    relationship: {
      type: String,
      required: true,
      trim: true,
      default: 'Parent',
    },
    address: { type: String, trim: true, default: '' },
    linkedStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
    authorizationDetails: { type: String, trim: true, default: '' },
    consentRecorded: { type: Boolean, default: false },
    consentDate: { type: Date, default: null },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Parent', parentSchema);
