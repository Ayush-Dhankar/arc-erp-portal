const express = require('express');
const Trainer = require('../models/Trainer');
const Student = require('../models/Student');
const generateId = require('../utils/generateId');
const { protect, requireRole, getAuthorizedStudentIds } = require('../middleware/auth');

const router = express.Router();

// GET /api/trainers
router.get('/', protect, async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const filter = {};

    if (req.user.role === 'parent') {
      const authorizedIds = await getAuthorizedStudentIds(req.user);
      const students = await Student.find({ _id: { $in: authorizedIds } }).select(
        'assignedTrainers'
      );
      const trainerIds = students.flatMap((s) => s.assignedTrainers || []);
      filter._id = { $in: trainerIds };
    }

    if (status && ['Active', 'Inactive'].includes(status)) filter.status = status;
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [
        { name: regex },
        { trainerId: regex },
        { trainingSpecialization: regex },
      ];
    }

    const trainers = await Trainer.find(filter).sort({ name: 1 });
    res.json(trainers);
  } catch (err) {
    next(err);
  }
});

// POST /api/trainers
router.post('/', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const trainerId = await generateId('TRN', 'trainer');
    const trainer = await Trainer.create({ ...req.body, trainerId });
    res.status(201).json(trainer);
  } catch (err) {
    next(err);
  }
});

// PUT /api/trainers/:id
router.put('/:id', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const updateData = { ...req.body };
    delete updateData.trainerId;
    const trainer = await Trainer.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!trainer) {
      return res.status(404).json({ message: 'Trainer not found.' });
    }
    res.json(trainer);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/trainers/:id/status
router.patch('/:id/status', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Inactive'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Active or Inactive.' });
    }
    const trainer = await Trainer.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!trainer) {
      return res.status(404).json({ message: 'Trainer not found.' });
    }
    res.json(trainer);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
