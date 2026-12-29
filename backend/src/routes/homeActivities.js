const express = require('express');
const HomeActivity = require('../models/HomeActivity');
const { notifyStudentParents } = require('../utils/notify');
const { protect, getAuthorizedStudentIds, canAccessStudent } = require('../middleware/auth');

const router = express.Router();

// GET /api/home-activities
router.get('/', protect, async (req, res, next) => {
  try {
    const { studentId } = req.query;
    const filter = {};

    if (req.user.role === 'parent' || req.user.role === 'specialist') {
      const authorizedIds = await getAuthorizedStudentIds(req.user);
      if (studentId) {
        if (!authorizedIds.includes(String(studentId))) {
          return res.status(403).json({ message: 'Access denied.' });
        }
        filter.student = studentId;
      } else {
        filter.student = { $in: authorizedIds };
      }
    } else if (studentId) {
      filter.student = studentId;
    }

    const activities = await HomeActivity.find(filter)
      .populate('student', 'studentId name')
      .populate('trainingMethod', 'trainingId name')
      .populate('parent', 'name')
      .sort({ assignedDate: -1, createdAt: -1 });

    res.json(activities);
  } catch (err) {
    next(err);
  }
});

// POST /api/home-activities (admin/specialist assigns, parent logs)
router.post('/', protect, async (req, res, next) => {
  try {
    const { student, activityTitle } = req.body;
    if (!student || !activityTitle) {
      return res.status(400).json({ message: 'Student and activity title are required.' });
    }

    const allowed = await canAccessStudent(req.user, student);
    if (!allowed) {
      return res.status(403).json({ message: 'Access denied for this student.' });
    }

    const isParent = req.user.role === 'parent';
    const activity = await HomeActivity.create({
      student,
      trainingMethod: req.body.trainingMethod || null,
      parent: isParent ? req.user.parentProfile : req.body.parent || null,
      activityTitle,
      description: req.body.description || '',
      assignedDate: req.body.assignedDate || new Date(),
      completedDate:
        req.body.status === 'Completed' || req.body.status === 'Partially Completed'
          ? req.body.completedDate || new Date()
          : null,
      status: req.body.status || (isParent ? 'Completed' : 'Assigned'),
      supportLevel: req.body.supportLevel || 'Not assessed',
      parentNotes: req.body.parentNotes || '',
      assignedByAdmin: !isParent,
    });

    if (!isParent) {
      await notifyStudentParents({
        studentId: student,
        type: 'home_activity',
        title: 'New Home Activity Assigned',
        message: `Activity assigned: "${activityTitle}".`,
        link: '/parent/home-activities',
      });
    }

    const populated = await HomeActivity.findById(activity._id)
      .populate('student', 'studentId name')
      .populate('trainingMethod', 'trainingId name')
      .populate('parent', 'name');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/home-activities/:id
router.put('/:id', protect, async (req, res, next) => {
  try {
    const activity = await HomeActivity.findById(req.params.id);
    if (!activity) return res.status(404).json({ message: 'Home activity not found.' });

    const allowed = await canAccessStudent(req.user, activity.student);
    if (!allowed) return res.status(403).json({ message: 'Access denied.' });

    if (req.user.role === 'parent') {
      activity.status = req.body.status ?? activity.status;
      activity.supportLevel = req.body.supportLevel ?? activity.supportLevel;
      activity.parentNotes = req.body.parentNotes ?? activity.parentNotes;
      activity.completedDate =
        ['Completed', 'Partially Completed'].includes(activity.status)
          ? req.body.completedDate || activity.completedDate || new Date()
          : null;
      activity.parent = req.user.parentProfile;
    } else {
      Object.assign(activity, {
        activityTitle: req.body.activityTitle ?? activity.activityTitle,
        description: req.body.description ?? activity.description,
        status: req.body.status ?? activity.status,
        supportLevel: req.body.supportLevel ?? activity.supportLevel,
        parentNotes: req.body.parentNotes ?? activity.parentNotes,
        trainingMethod:
          req.body.trainingMethod !== undefined
            ? req.body.trainingMethod || null
            : activity.trainingMethod,
      });
    }

    await activity.save();
    const populated = await HomeActivity.findById(activity._id)
      .populate('student', 'studentId name')
      .populate('trainingMethod', 'trainingId name')
      .populate('parent', 'name');

    res.json(populated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
