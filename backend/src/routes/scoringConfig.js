const express = require('express');
const { getScoringConfig } = require('../utils/scoringUtils');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/scoring-config
router.get('/', protect, async (req, res, next) => {
  try {
    const config = await getScoringConfig();
    res.json({
      key: config.key,
      optionWeights: config.optionWeights ? Object.fromEntries(config.optionWeights) : {},
      maxOptionScore: config.maxOptionScore,
      recommendationThresholdPct: config.recommendationThresholdPct,
      reassessmentIntervalDays: config.reassessmentIntervalDays,
      supportThresholds: config.supportThresholds,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/scoring-config (admin only)
router.put('/', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const config = await getScoringConfig();
    const {
      optionWeights,
      maxOptionScore,
      recommendationThresholdPct,
      reassessmentIntervalDays,
      supportThresholds,
    } = req.body;

    if (optionWeights && typeof optionWeights === 'object') {
      for (const [k, v] of Object.entries(optionWeights)) {
        config.optionWeights.set(k, Number(v));
      }
    }
    if (maxOptionScore !== undefined) config.maxOptionScore = Number(maxOptionScore) || 4;
    if (recommendationThresholdPct !== undefined) {
      config.recommendationThresholdPct = Number(recommendationThresholdPct);
    }
    if (reassessmentIntervalDays !== undefined) {
      config.reassessmentIntervalDays = Number(reassessmentIntervalDays);
    }
    if (supportThresholds && typeof supportThresholds === 'object') {
      config.supportThresholds = {
        ...config.supportThresholds,
        ...supportThresholds,
      };
    }

    await config.save();
    res.json({
      key: config.key,
      optionWeights: Object.fromEntries(config.optionWeights),
      maxOptionScore: config.maxOptionScore,
      recommendationThresholdPct: config.recommendationThresholdPct,
      reassessmentIntervalDays: config.reassessmentIntervalDays,
      supportThresholds: config.supportThresholds,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
