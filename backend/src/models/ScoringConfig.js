const mongoose = require('mongoose');

const scoringConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    optionWeights: {
      type: Map,
      of: Number,
      default: {
        Independently: 4,
        'With minimal assistance': 3,
        'With moderate assistance': 2,
        'With substantial assistance': 1,
        'Unable to perform currently': 0,
        Independent: 4,
        'Prompting required': 3,
        'Partial assistance': 2,
        'Full assistance': 1,
      },
    },
    maxOptionScore: { type: Number, default: 4 },
    recommendationThresholdPct: { type: Number, default: 75 },
    reassessmentIntervalDays: { type: Number, default: 180 },
    supportThresholds: {
      independentMin: { type: Number, default: 85 },
      minimalMin: { type: Number, default: 65 },
      moderateMin: { type: Number, default: 40 },
    },
  },
  { timestamps: true, collection: 'scoringConfigs' }
);

module.exports = mongoose.model('ScoringConfig', scoringConfigSchema);
