const express = require('express');
const Feedback = require('../models/Feedback');
const { notifyStudentParents } = require('../utils/notify');
const { protect, requireRole, getAuthorizedStudentIds } = require('../middleware/auth');

const router = express.Router();

// GET /api/feedback
router.get('/', protect, async (req, res, next) => {
  try {
    const { status, category } = req.query;
    const filter = {};

    if (req.user.role === 'parent') {
      filter.parent = req.user.parentProfile;
    } else if (req.user.role === 'specialist') {
      const ids = await getAuthorizedStudentIds(req.user);
      filter.student = { $in: ids };
    }
    if (status) filter.status = status;
    if (category) filter.category = category;

    const feedbackList = await Feedback.find(filter)
      .populate('parent', 'parentId name email phone')
      .populate('student', 'studentId name')
      .populate('repliedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.json(feedbackList);
  } catch (err) {
    next(err);
  }
});

// POST /api/feedback (parent submits)
router.post('/', protect, requireRole('parent'), async (req, res, next) => {
  try {
    const { student, category, subject, message } = req.body;
    if (!student || !subject || !message) {
      return res.status(400).json({ message: 'Student, subject, and message are required.' });
    }

    const authorizedIds = await getAuthorizedStudentIds(req.user);
    if (!authorizedIds.includes(String(student))) {
      return res.status(403).json({ message: 'Access denied for this student.' });
    }

    const fb = await Feedback.create({
      parent: req.user.parentProfile,
      student,
      category: category || 'Training Feedback',
      subject,
      message,
      status: 'Open',
    });

    const populated = await Feedback.findById(fb._id)
      .populate('parent', 'parentId name email')
      .populate('student', 'studentId name');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/feedback/:id/reply (admin or specialist replies)
router.put('/:id/reply', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const { adminReply, status } = req.body;
    if (!adminReply || !adminReply.trim()) {
      return res.status(400).json({ message: 'Reply message is required.' });
    }

    const fb = await Feedback.findByIdAndUpdate(
      req.params.id,
      {
        adminReply: adminReply.trim(),
        status: status || 'Replied',
        repliedAt: new Date(),
        repliedBy: req.user._id,
      },
      { new: true, runValidators: true }
    )
      .populate('parent', 'parentId name email')
      .populate('student', 'studentId name')
      .populate('repliedBy', 'name email role');

    if (!fb) return res.status(404).json({ message: 'Feedback record not found.' });

    await notifyStudentParents({
      studentId: fb.student._id,
      type: 'feedback',
      title: 'Reply to Your Feedback',
      message: `Reply received on "${fb.subject}".`,
      link: '/parent/feedback',
    });

    res.json(fb);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
