const express = require('express');
const Appointment = require('../models/Appointment');
const generateId = require('../utils/generateId');
const { notifyStudentParents, notifySpecialist } = require('../utils/notify');
const {
  protect,
  requireRole,
  getAuthorizedStudentIds,
  canAccessStudent,
} = require('../middleware/auth');

const router = express.Router();

// GET /api/appointments
router.get('/', protect, async (req, res, next) => {
  try {
    const { studentId, specialistId, status } = req.query;
    const filter = {};

    if (req.user.role === 'parent') {
      const authorizedIds = await getAuthorizedStudentIds(req.user);
      if (studentId) {
        if (!authorizedIds.includes(String(studentId))) {
          return res.status(403).json({ message: 'Access denied for this student.' });
        }
        filter.student = studentId;
      } else {
        filter.student = { $in: authorizedIds };
      }
    } else if (req.user.role === 'specialist') {
      filter.specialist = req.user.specialistProfile;
      if (studentId) filter.student = studentId;
    } else if (studentId) {
      filter.student = studentId;
    }

    if (specialistId && req.user.role !== 'specialist') filter.specialist = specialistId;
    if (status) filter.status = status;

    const appointments = await Appointment.find(filter)
      .populate('student', 'studentId name')
      .populate('specialist', 'doctorId name specialization')
      .populate('requestedByParent', 'name email phone')
      .sort({ appointmentDate: -1, appointmentTime: 1 });

    res.json(appointments);
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments
router.post('/', protect, async (req, res, next) => {
  try {
    const { student, specialist, appointmentDate, appointmentTime, purpose } = req.body;
    const specId = req.user.role === 'specialist' ? req.user.specialistProfile : specialist;
    if (!student || !specId || !appointmentDate || !appointmentTime) {
      return res.status(400).json({
        message: 'Student, specialist, appointment date, and time are required.',
      });
    }

    const allowed = await canAccessStudent(req.user, student);
    if (!allowed) {
      return res.status(403).json({ message: 'Access denied for this student.' });
    }

    const appointmentId = await generateId('APT', 'appointment');
    const isParent = req.user.role === 'parent';

    const appointment = await Appointment.create({
      appointmentId,
      student,
      specialist: specId,
      requestedByParent: isParent ? req.user.parentProfile : null,
      appointmentDate,
      appointmentTime,
      purpose: purpose || '',
      status: isParent ? 'Requested' : req.body.status || 'Scheduled',
      consultationObservations: isParent ? '' : req.body.consultationObservations || '',
      recommendations: isParent ? '' : req.body.recommendations || '',
      followUpDate: isParent ? null : req.body.followUpDate || null,
      adminNotes: isParent ? '' : req.body.adminNotes || '',
    });

    await notifySpecialist({
      specialistId: specId,
      studentId: student,
      type: 'schedule',
      title: isParent ? 'Appointment Requested by Parent' : 'New Appointment Scheduled',
      message: `Appointment ${appointmentId} on ${new Date(appointmentDate).toLocaleDateString('en-IN')} at ${appointmentTime}.`,
      link: '/specialist/appointments',
    });

    const populated = await Appointment.findById(appointment._id)
      .populate('student', 'studentId name')
      .populate('specialist', 'doctorId name specialization')
      .populate('requestedByParent', 'name email phone');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/appointments/:id (admin or assigned specialist)
router.put('/:id', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const existing = await Appointment.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Appointment not found.' });

    if (
      req.user.role === 'specialist' &&
      String(existing.specialist) !== String(req.user.specialistProfile)
    ) {
      return res.status(403).json({ message: 'Access denied for this appointment.' });
    }

    const updateData = { ...req.body };
    delete updateData.appointmentId;
    if (updateData.followUpDate === '') updateData.followUpDate = null;

    const appointment = await Appointment.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate('student', 'studentId name')
      .populate('specialist', 'doctorId name specialization')
      .populate('requestedByParent', 'name email phone');

    await notifyStudentParents({
      studentId: appointment.student._id,
      type: 'schedule',
      title: `Appointment ${appointment.status}`,
      message: `Appointment ${appointment.appointmentId} with ${appointment.specialist?.name} is now ${appointment.status}.`,
      link: '/parent/appointments',
    });

    res.json(appointment);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
