const express = require('express');
const TrainingMethod = require('../models/TrainingMethod');
const generateId = require('../utils/generateId');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/training-methods
router.get('/', protect, async (req, res, next) => {
  try {
    const { search, category, status } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (status && ['Active', 'Archived'].includes(status)) {
      filter.status = status;
    }
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ name: regex }, { trainingId: regex }, { description: regex }];
    }

    const methods = await TrainingMethod.find(filter)
      .populate('category', 'name status')
      .populate('suitableTrainer', 'trainerId name trainingSpecialization')
      .sort({ name: 1 });

    res.json(methods);
  } catch (err) {
    next(err);
  }
});

// GET /api/training-methods/:id
router.get('/:id', protect, async (req, res, next) => {
  try {
    const method = await TrainingMethod.findById(req.params.id)
      .populate('category', 'name status')
      .populate('suitableTrainer', 'trainerId name trainingSpecialization');
    if (!method) return res.status(404).json({ message: 'Training method not found.' });
    res.json(method);
  } catch (err) {
    next(err);
  }
});

// POST /api/training-methods
router.post('/', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const trainingId = await generateId('TM', 'trainingMethod');
    const trainingSteps = Array.isArray(req.body.trainingSteps)
      ? req.body.trainingSteps.map((s) => String(s).trim()).filter(Boolean)
      : typeof req.body.trainingSteps === 'string'
      ? req.body.trainingSteps
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const method = await TrainingMethod.create({
      ...req.body,
      suitableTrainer: req.body.suitableTrainer || null,
      trainingSteps,
      trainingId,
    });

    const populated = await TrainingMethod.findById(method._id)
      .populate('category', 'name status')
      .populate('suitableTrainer', 'trainerId name trainingSpecialization');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/training-methods/:id
router.put('/:id', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const updateData = { ...req.body };
    delete updateData.trainingId;
    if (updateData.suitableTrainer === '') updateData.suitableTrainer = null;
    if (typeof updateData.trainingSteps === 'string') {
      updateData.trainingSteps = updateData.trainingSteps
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    const method = await TrainingMethod.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate('category', 'name status')
      .populate('suitableTrainer', 'trainerId name trainingSpecialization');

    if (!method) return res.status(404).json({ message: 'Training method not found.' });
    res.json(method);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/training-methods/:id/status
router.patch('/:id/status', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Archived'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Active or Archived.' });
    }
    const method = await TrainingMethod.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!method) return res.status(404).json({ message: 'Training method not found.' });
    res.json(method);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
