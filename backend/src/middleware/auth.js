const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Parent = require('../models/Parent');
const Specialist = require('../models/Specialist');
const Student = require('../models/Student');

const protect = async (req, res, next) => {
  try {
    let token = null;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Account is inactive or not found.' });
    }

    req.user = user;
    if (user.role === 'parent' && user.parentProfile) {
      req.parentProfile = await Parent.findById(user.parentProfile);
      if (!req.parentProfile || req.parentProfile.status !== 'Active') {
        return res.status(403).json({ message: 'Parent account is deactivated.' });
      }
    }
    if (user.role === 'specialist' && user.specialistProfile) {
      req.specialistProfile = await Specialist.findById(user.specialistProfile);
      if (!req.specialistProfile || req.specialistProfile.status !== 'Active') {
        return res.status(403).json({ message: 'Specialist account is deactivated.' });
      }
    }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Access denied for your role.' });
  }
  next();
};

const getAuthorizedStudentIds = async (user) => {
  if (user.role === 'admin') return null; // unrestricted
  if (user.role === 'parent') {
    if (!user.parentProfile) return [];
    const parent = await Parent.findById(user.parentProfile);
    if (!parent || parent.status !== 'Active' || !parent.consentRecorded) return [];
    return (parent.linkedStudents || []).map((id) => String(id));
  }
  if (user.role === 'specialist') {
    if (!user.specialistProfile) return [];
    const students = await Student.find({
      assignedSpecialists: user.specialistProfile,
    }).select('_id');
    return students.map((s) => String(s._id));
  }
  return [];
};

const canAccessStudent = async (user, studentId) => {
  if (user.role === 'admin') return true;
  const ids = await getAuthorizedStudentIds(user);
  return ids.includes(String(studentId));
};

module.exports = {
  protect,
  requireRole,
  getAuthorizedStudentIds,
  canAccessStudent,
};
