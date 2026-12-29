const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Parent = require('../models/Parent');
const Specialist = require('../models/Specialist');
const generateId = require('../utils/generateId');
const { protect } = require('../middleware/auth');
const { notifyAdmins } = require('../utils/notify');

const router = express.Router();

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

async function buildUserPayload(user) {
  let parentProfile = null;
  let specialistProfile = null;

  if (user.role === 'parent' && user.parentProfile) {
    parentProfile = await Parent.findById(user.parentProfile).populate(
      'linkedStudents',
      'studentId name age gender status onboardingStatus assignedSpecialists assignedTrainers'
    );
  }
  if (user.role === 'specialist' && user.specialistProfile) {
    specialistProfile = await Specialist.findById(user.specialistProfile);
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    parentProfile,
    specialistProfile,
  };
}

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid credentials or account inactive.' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const payload = await buildUserPayload(user);
    if (user.role === 'parent' && (!payload.parentProfile || payload.parentProfile.status !== 'Active')) {
      return res.status(403).json({ message: 'Parent account is deactivated.' });
    }
    if (user.role === 'specialist' && (!payload.specialistProfile || payload.specialistProfile.status !== 'Active')) {
      return res.status(403).json({ message: 'Specialist account is deactivated.' });
    }

    const token = signToken(user);
    return res.json({ token, user: payload });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/register-parent
router.post('/register-parent', async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      relationship = 'Parent',
      address = '',
      consentRecorded = true,
      authorizationDetails = '',
    } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        message: 'Name, email, phone, and password are required.',
      });
    }
    if (String(password).length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters long.',
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists.' });
    }

    const parentId = await generateId('PAR', 'parent');
    const parent = await Parent.create({
      parentId,
      name: String(name).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      relationship,
      address,
      authorizationDetails:
        authorizationDetails || 'Self-registered via parent portal (adult consent confirmed).',
      consentRecorded: Boolean(consentRecorded),
      consentDate: consentRecorded ? new Date() : null,
      status: 'Active',
    });

    const user = await User.create({
      name: parent.name,
      email: normalizedEmail,
      password,
      role: 'parent',
      parentProfile: parent._id,
      isActive: true,
    });
    parent.user = user._id;
    await parent.save();

    await notifyAdmins({
      type: 'admission',
      title: 'New Parent Registered',
      message: `${parent.name} (${parent.parentId}) registered via the parent portal.`,
      link: '/admin/parents',
    });

    const token = signToken(user);
    const payload = await buildUserPayload(user);
    return res.status(201).json({ token, user: payload });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res, next) => {
  try {
    const payload = await buildUserPayload(req.user);
    return res.json({ user: payload });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/change-password
router.post('/change-password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({
        message: 'Current password and a new password of at least 6 characters are required.',
      });
    }
    const user = await User.findById(req.user._id);
    const match = await user.matchPassword(currentPassword);
    if (!match) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
