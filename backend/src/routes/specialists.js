const express = require('express');
const Specialist = require('../models/Specialist');
const Student = require('../models/Student');
const User = require('../models/User');
const generateId = require('../utils/generateId');
const { protect, requireRole, getAuthorizedStudentIds } = require('../middleware/auth');

const router = express.Router();

// GET /api/specialists
router.get('/', protect, async (req, res, next) => {
  try {
    const { search, specialization, status } = req.query;
    const filter = {};

    if (req.user.role === 'parent') {
      const authorizedIds = await getAuthorizedStudentIds(req.user);
      const students = await Student.find({ _id: { $in: authorizedIds } }).select(
        'assignedSpecialists'
      );
      const specIds = students.flatMap((s) => s.assignedSpecialists || []);
      filter._id = { $in: specIds };
    } else if (req.user.role === 'specialist') {
      filter._id = req.user.specialistProfile;
    }

    if (specialization) filter.specialization = specialization;
    if (status && ['Active', 'Inactive'].includes(status)) filter.status = status;
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [
        { name: regex },
        { doctorId: regex },
        { specialization: regex },
        { qualification: regex },
      ];
    }

    const [specialists, students] = await Promise.all([
      Specialist.find(filter).populate('user', 'email role isActive').sort({ name: 1 }),
      Student.find({ status: 'Active' }).select('assignedSpecialists'),
    ]);

    const workloadMap = new Map();
    for (const s of students) {
      for (const spId of s.assignedSpecialists || []) {
        const k = String(spId);
        workloadMap.set(k, (workloadMap.get(k) || 0) + 1);
      }
    }

    const enriched = specialists.map((sp) => ({
      ...sp.toObject(),
      activeWorkload: workloadMap.get(String(sp._id)) || 0,
    }));

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

// GET /api/specialists/meta/options
router.get('/meta/options', protect, (req, res) => {
  res.json({ specializations: Specialist.SPECIALIZATIONS });
});

// POST /api/specialists (admin creates specialist + optional independent login account)
router.post('/', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { createLogin, password, email, name } = req.body;
    const doctorId = await generateId('DOC', 'specialist');
    const normalizedEmail = email ? String(email).toLowerCase().trim() : '';

    if (createLogin) {
      if (!normalizedEmail) {
        return res.status(400).json({ message: 'Email is required to create a specialist login account.' });
      }
      if (!password || String(password).length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
      }
      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        return res.status(400).json({ message: 'A login account with this email already exists.' });
      }
    }

    const specialist = await Specialist.create({
      ...req.body,
      email: normalizedEmail,
      doctorId,
    });

    if (createLogin) {
      const user = await User.create({
        name: name || specialist.name,
        email: normalizedEmail,
        password,
        role: 'specialist',
        specialistProfile: specialist._id,
        isActive: true,
      });
      specialist.user = user._id;
      await specialist.save();
    }

    const populated = await Specialist.findById(specialist._id).populate(
      'user',
      'email role isActive'
    );
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/specialists/:id (admin updates details & optionally creates/resets login)
router.put('/:id', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const existing = await Specialist.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Specialist not found.' });
    }

    const updateData = { ...req.body };
    const { password, createLogin } = updateData;
    delete updateData.doctorId;
    delete updateData.password;
    delete updateData.createLogin;
    delete updateData.user;

    if (updateData.email !== undefined) {
      updateData.email = String(updateData.email).toLowerCase().trim();
    }

    Object.assign(existing, updateData);
    await existing.save();

    if (existing.user) {
      const user = await User.findById(existing.user);
      if (user) {
        user.name = existing.name;
        if (existing.email) user.email = existing.email;
        if (password && String(password).length >= 6) {
          user.password = password;
        }
        await user.save();
      }
    } else if ((createLogin || password) && password && String(password).length >= 6) {
      if (!existing.email) {
        return res.status(400).json({ message: 'Email is required to create a login account.' });
      }
      const dup = await User.findOne({ email: existing.email });
      if (dup) {
        return res.status(400).json({ message: 'A login account with this email already exists.' });
      }
      const user = await User.create({
        name: existing.name,
        email: existing.email,
        password,
        role: 'specialist',
        specialistProfile: existing._id,
        isActive: existing.status === 'Active',
      });
      existing.user = user._id;
      await existing.save();
    }

    const populated = await Specialist.findById(existing._id).populate(
      'user',
      'email role isActive'
    );
    res.json(populated);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/specialists/:id/status
router.patch('/:id/status', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Inactive'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Active or Inactive.' });
    }
    const specialist = await Specialist.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!specialist) {
      return res.status(404).json({ message: 'Specialist not found.' });
    }
    if (specialist.user) {
      await User.findByIdAndUpdate(specialist.user, { isActive: status === 'Active' });
    }
    res.json(specialist);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
