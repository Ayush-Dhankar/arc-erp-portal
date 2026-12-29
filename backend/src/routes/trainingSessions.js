const express = require('express');
const TrainingSession = require('../models/TrainingSession');
const Schedule = require('../models/Schedule');
const { notifyStudentParents } = require('../utils/notify');
const { protect, requireRole, getAuthorizedStudentIds, canAccessStudent } = require('../middleware/auth');

const router = express.Router();

const PARTICIPATION_SCORE = {
  High: 100,
  Moderate: 75,
  Low: 45,
  Minimal: 25,
  Declined: 0,
};

const GOAL_RATING_SCORE = {
  Achieved: 100,
  Progressing: 70,
  'Needs Support': 35,
  'Not Practiced': null,
};

function computeSessionScore(body) {
  const parts = [];
  if (body.participation && PARTICIPATION_SCORE[body.participation] !== undefined) {
    parts.push(PARTICIPATION_SCORE[body.participation]);
  }
  if (Array.isArray(body.goalEvaluations)) {
    for (const ge of body.goalEvaluations) {
      const val = GOAL_RATING_SCORE[ge.rating];
      if (typeof val === 'number') parts.push(val);
    }
  }
  if (parts.length === 0) return null;
  return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
}

// GET /api/training-sessions/meta/options
router.get('/meta/options', protect, (req, res) => {
  res.json({
    attendanceStatuses: TrainingSession.ATTENDANCE_STATUSES,
    supportLevels: TrainingSession.SUPPORT_LEVELS,
  });
});

// GET /api/training-sessions
router.get('/', protect, async (req, res, next) => {
  try {
    const { studentId, trainingMethodId, trainerId, specialistId, status, startDate, endDate } =
      req.query;
    const filter = {};

    if (req.user.role === 'parent' || req.user.role === 'specialist') {
      const authorizedIds = await getAuthorizedStudentIds(req.user);
      if (studentId) {
        if (!authorizedIds.includes(String(studentId))) {
          return res.status(403).json({ message: 'Access denied for this student.' });
        }
        filter.student = studentId;
      } else {
        filter.student = { $in: authorizedIds };
      }
    } else if (studentId) {
      filter.student = studentId;
    }

    if (trainingMethodId) filter.trainingMethod = trainingMethodId;
    if (trainerId) filter.trainer = trainerId;
    if (specialistId) filter.specialist = specialistId;
    if (status) filter.attendanceStatus = status;

    if (startDate || endDate) {
      filter.sessionDate = {};
      if (startDate) filter.sessionDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.sessionDate.$lte = end;
      }
    }

    const sessions = await TrainingSession.find(filter)
      .populate('student', 'studentId name')
      .populate('trainingMethod', 'trainingId name trainingSteps')
      .populate('trainer', 'trainerId name')
      .populate('specialist', 'doctorId name specialization')
      .sort({ sessionDate: -1, createdAt: -1 });

    res.json(sessions);
  } catch (err) {
    next(err);
  }
});

// POST /api/training-sessions (admin or assigned specialist records evaluation)
router.post('/', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const { student, trainingMethod, trainer } = req.body;
    const specialist =
      req.user.role === 'specialist'
        ? req.user.specialistProfile
        : req.body.specialist || null;

    if (!student || !trainingMethod) {
      return res.status(400).json({
        message: 'Student and training method are required.',
      });
    }
    if (!trainer && !specialist) {
      return res.status(400).json({
        message: 'Either a trainer or a specialist must be selected.',
      });
    }
    const allowed = await canAccessStudent(req.user, student);
    if (!allowed) {
      return res.status(403).json({ message: 'You are not assigned to this student.' });
    }

    const sessionScore = computeSessionScore(req.body);
    const session = await TrainingSession.create({
      ...req.body,
      trainer: trainer || null,
      specialist: specialist || null,
      schedule: req.body.schedule || null,
      sessionScore,
      recordedBy: req.user._id,
    });

    if (req.body.schedule) {
      await Schedule.findByIdAndUpdate(req.body.schedule, {
        status: 'Completed',
        endedAt: new Date(),
      });
    }

    const populated = await TrainingSession.findById(session._id)
      .populate('student', 'studentId name')
      .populate('trainingMethod', 'trainingId name trainingSteps')
      .populate('trainer', 'trainerId name')
      .populate('specialist', 'doctorId name specialization');

    await notifyStudentParents({
      studentId: student,
      type: 'feedback',
      title: 'New Session Evaluation Posted',
      message: `${populated.trainingMethod?.name || 'Training'} evaluation recorded (${populated.attendanceStatus}).${populated.improvements ? ` Improvements: ${populated.improvements}` : ''}`,
      link: '/parent/attendance',
    });

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/training-sessions/:id
router.put('/:id', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const existing = await TrainingSession.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Training session not found.' });
    const allowed = await canAccessStudent(req.user, existing.student);
    if (!allowed) return res.status(403).json({ message: 'Access denied.' });

    const sessionScore = computeSessionScore({ ...existing.toObject(), ...req.body });
    const session = await TrainingSession.findByIdAndUpdate(
      req.params.id,
      {
        ...req.body,
        trainer: req.body.trainer !== undefined ? req.body.trainer || null : existing.trainer,
        specialist:
          req.body.specialist !== undefined ? req.body.specialist || null : existing.specialist,
        schedule: req.body.schedule || null,
        sessionScore,
      },
      { new: true, runValidators: true }
    )
      .populate('student', 'studentId name')
      .populate('trainingMethod', 'trainingId name trainingSteps')
      .populate('trainer', 'trainerId name')
      .populate('specialist', 'doctorId name specialization');

    res.json(session);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
