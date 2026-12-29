const express = require('express');
const Parent = require('../models/Parent');
const User = require('../models/User');
const Student = require('../models/Student');
const generateId = require('../utils/generateId');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/parents (admin only)
router.get('/', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const filter = {};
    if (status && ['Active', 'Inactive'].includes(status)) {
      filter.status = status;
    }
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { parentId: regex }, { phone: regex }];
    }

    const parents = await Parent.find(filter)
      .populate('linkedStudents', 'studentId name age status')
      .populate('user', 'email role isActive')
      .sort({ createdAt: -1 });

    res.json(parents);
  } catch (err) {
    next(err);
  }
});

// POST /api/parents (admin creates parent + optional login credentials)
router.post('/', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      relationship,
      address,
      linkedStudents = [],
      authorizationDetails,
      consentRecorded = false,
      consentDate,
      createLogin = true,
      password,
    } = req.body;

    if (!name || !email || !phone) {
      return res.status(400).json({ message: 'Name, email, and phone are required.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existingParent = await Parent.findOne({ email: normalizedEmail });
    if (existingParent) {
      return res.status(400).json({ message: 'A parent with this email already exists.' });
    }

    if (createLogin) {
      if (!password || password.length < 6) {
        return res.status(400).json({
          message: 'A login password of at least 6 characters is required.',
        });
      }
      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        return res.status(400).json({ message: 'A login account with this email already exists.' });
      }
    }

    const parentId = await generateId('PAR', 'parent');
    const parent = await Parent.create({
      parentId,
      name,
      email: normalizedEmail,
      phone,
      relationship: relationship || 'Parent',
      address: address || '',
      linkedStudents,
      authorizationDetails: authorizationDetails || '',
      consentRecorded: Boolean(consentRecorded),
      consentDate: consentRecorded ? consentDate || new Date() : null,
    });

    if (createLogin) {
      const user = await User.create({
        name,
        email: normalizedEmail,
        password,
        role: 'parent',
        parentProfile: parent._id,
        isActive: true,
      });
      parent.user = user._id;
      await parent.save();
    }

    if (Array.isArray(linkedStudents) && linkedStudents.length > 0) {
      await Student.updateMany(
        { _id: { $in: linkedStudents } },
        { $addToSet: { parents: parent._id } }
      );
    }

    const populated = await Parent.findById(parent._id)
      .populate('linkedStudents', 'studentId name age status')
      .populate('user', 'email role isActive');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/parents/:id
router.put('/:id', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const existing = await Parent.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Parent not found.' });
    }

    const {
      name,
      email,
      phone,
      relationship,
      address,
      linkedStudents,
      authorizationDetails,
      consentRecorded,
      consentDate,
      password,
    } = req.body;

    const oldLinked = (existing.linkedStudents || []).map(String);
    if (name !== undefined) existing.name = name;
    if (email !== undefined) existing.email = String(email).toLowerCase().trim();
    if (phone !== undefined) existing.phone = phone;
    if (relationship !== undefined) existing.relationship = relationship;
    if (address !== undefined) existing.address = address;
    if (authorizationDetails !== undefined) existing.authorizationDetails = authorizationDetails;
    if (consentRecorded !== undefined) {
      existing.consentRecorded = Boolean(consentRecorded);
      existing.consentDate = consentRecorded
        ? consentDate || existing.consentDate || new Date()
        : null;
    }
    if (Array.isArray(linkedStudents)) {
      existing.linkedStudents = linkedStudents;
    }

    await existing.save();

    // Update linked User account email/name/password
    if (existing.user) {
      const user = await User.findById(existing.user);
      if (user) {
        user.name = existing.name;
        user.email = existing.email;
        if (password && password.length >= 6) {
          user.password = password;
        }
        await user.save();
      }
    } else if (password && password.length >= 6) {
      const user = await User.create({
        name: existing.name,
        email: existing.email,
        password,
        role: 'parent',
        parentProfile: existing._id,
        isActive: existing.status === 'Active',
      });
      existing.user = user._id;
      await existing.save();
    }

    if (Array.isArray(linkedStudents)) {
      const newIds = linkedStudents.map(String);
      const removed = oldLinked.filter((id) => !newIds.includes(id));
      const added = newIds.filter((id) => !oldLinked.includes(id));
      if (removed.length > 0) {
        await Student.updateMany(
          { _id: { $in: removed } },
          { $pull: { parents: existing._id } }
        );
      }
      if (added.length > 0) {
        await Student.updateMany(
          { _id: { $in: added } },
          { $addToSet: { parents: existing._id } }
        );
      }
    }

    const populated = await Parent.findById(existing._id)
      .populate('linkedStudents', 'studentId name age status')
      .populate('user', 'email role isActive');

    res.json(populated);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/parents/:id/status
router.patch('/:id/status', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Inactive'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Active or Inactive.' });
    }
    const parent = await Parent.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!parent) {
      return res.status(404).json({ message: 'Parent not found.' });
    }
    if (parent.user) {
      await User.findByIdAndUpdate(parent.user, { isActive: status === 'Active' });
    }
    res.json(parent);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
