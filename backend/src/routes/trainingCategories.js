const express = require('express');
const TrainingCategory = require('../models/TrainingCategory');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, async (req, res, next) => {
  try {
    const filter = req.query.includeArchived === 'true' ? {} : { status: 'Active' };
    const categories = await TrainingCategory.find(filter).sort({ name: 1 });
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

router.post('/', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: 'Category name is required.' });
    const category = await TrainingCategory.create({ name: name.trim(), description: description || '' });
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const category = await TrainingCategory.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!category) return res.status(404).json({ message: 'Training category not found.' });
    res.json(category);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Archived'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Active or Archived.' });
    }
    const category = await TrainingCategory.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!category) return res.status(404).json({ message: 'Training category not found.' });
    res.json(category);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
