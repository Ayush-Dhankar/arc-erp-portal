const express = require('express');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/notifications
router.get('/', protect, async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const filter = { recipientUser: req.user._id };
    if (req.query.unreadOnly === 'true') filter.isRead = false;

    const [items, unreadCount] = await Promise.all([
      Notification.find(filter)
        .populate('student', 'studentId name')
        .sort({ createdAt: -1 })
        .limit(limit),
      Notification.countDocuments({ recipientUser: req.user._id, isRead: false }),
    ]);

    res.json({ items, unreadCount });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notifications/read-all
router.patch('/read-all', protect, async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipientUser: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', protect, async (req, res, next) => {
  try {
    const item = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientUser: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!item) return res.status(404).json({ message: 'Notification not found.' });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
