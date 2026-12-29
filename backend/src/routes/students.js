const express = require('express');
const Student = require('../models/Student');
const Parent = require('../models/Parent');
const Assessment = require('../models/Assessment');
const TrainingPlan = require('../models/TrainingPlan');
const Schedule = require('../models/Schedule');
const TrainingSession = require('../models/TrainingSession');
const ProgressReport = require('../models/ProgressReport');
const Appointment = require('../models/Appointment');
const generateId = require('../utils/generateId');
const {
  protect,
  requireRole,
  getAuthorizedStudentIds,
  canAccessStudent,
} = require('../middleware/auth');
const { notifyAdmins, notifyStudentParents } = require('../utils/notify');

const router = express.Router();

function calculateAge(dob) {
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

// GET /api/students
router.get('/', protect, async (req, res, next) => {
  try {
    const { search, status, onboardingStatus } = req.query;
    const filter = {};

    if (req.user.role === 'parent' || req.user.role === 'specialist') {
      const authorizedIds = await getAuthorizedStudentIds(req.user);
      filter._id = { $in: authorizedIds };
    }

    if (status && ['Active', 'Inactive'].includes(status)) {
      filter.status = status;
    }
    if (onboardingStatus) {
      filter.onboardingStatus = onboardingStatus;
    }

    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ name: regex }, { studentId: regex }];
    }

    const students = await Student.find(filter)
      .populate('parents', 'parentId name email phone relationship consentRecorded status')
      .populate('assignedSpecialists', 'doctorId name specialization')
      .populate('assignedTrainers', 'trainerId name trainingSpecialization')
      .populate('submittedByParent', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(students);
  } catch (err) {
    next(err);
  }
});

// POST /api/students/onboard (parent submits adult student onboarding)
router.post('/onboard', protect, requireRole('parent'), async (req, res, next) => {
  try {
    const { dateOfBirth } = req.body;
    if (!dateOfBirth) {
      return res.status(400).json({ message: 'Date of birth is required.' });
    }
    const age = calculateAge(dateOfBirth);
    if (Number.isNaN(age) || age < 18) {
      return res.status(400).json({
        message: 'This portal is for autistic adults aged 18 and above.',
      });
    }

    const studentId = await generateId('STU', 'student');
    const student = await Student.create({
      ...req.body,
      studentId,
      age,
      parents: [req.user.parentProfile],
      submittedByParent: req.user.parentProfile,
      onboardingStatus: 'Pending Approval',
      status: 'Active',
    });

    await Parent.findByIdAndUpdate(req.user.parentProfile, {
      $addToSet: { linkedStudents: student._id },
      consentRecorded: true,
      consentDate: new Date(),
    });

    await notifyAdmins({
      student: student._id,
      type: 'admission',
      title: 'New Student Onboarding Application',
      message: `${student.name} (${student.studentId}) was submitted for onboarding approval.`,
      link: '/admin/students',
    });

    const populated = await Student.findById(student._id)
      .populate('parents', 'parentId name email phone')
      .populate('assignedSpecialists', 'doctorId name specialization');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// GET /api/students/:id (full profile)
router.get('/:id', protect, async (req, res, next) => {
  try {
    const allowed = await canAccessStudent(req.user, req.params.id);
    if (!allowed) {
      return res.status(403).json({ message: 'You are not authorized to view this student.' });
    }

    const student = await Student.findById(req.params.id)
      .populate('parents', 'parentId name email phone relationship address authorizationDetails consentRecorded consentDate status')
      .populate('assignedSpecialists', 'doctorId name specialization qualification experience phone email availableDays availableTimings status')
      .populate('assignedTrainers', 'trainerId name qualification experience trainingSpecialization phone email availability status');

    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    const [assessments, trainingPlans, schedules, sessions, progressReports, appointments] =
      await Promise.all([
        Assessment.find({ student: student._id })
          .populate('specialist', 'doctorId name specialization')
          .populate('validatedBy', 'name specialization')
          .populate('recommendedTrainingMethods', 'trainingId name')
          .sort({ assessmentDate: -1 }),
        TrainingPlan.find({ student: student._id })
          .populate('specialist', 'name specialization')
          .populate('primaryTrainer', 'name trainingSpecialization')
          .populate('assessment', 'assessmentId assessmentDate')
          .populate('methods.trainingMethod', 'trainingId name category durationMinutes trainingSteps')
          .populate('methods.trainer', 'name trainingSpecialization')
          .sort({ startDate: -1 }),
        Schedule.find({ students: student._id })
          .populate('trainingMethod', 'trainingId name')
          .populate('trainer', 'name')
          .populate('specialist', 'name specialization')
          .sort({ startTime: 1 }),
        TrainingSession.find({ student: student._id })
          .populate('trainingMethod', 'trainingId name')
          .populate('trainer', 'name')
          .populate('specialist', 'name specialization')
          .sort({ sessionDate: -1 })
          .limit(30),
        ProgressReport.find({ student: student._id })
          .populate('specialist', 'name specialization')
          .sort({ reportDate: -1 }),
        Appointment.find({ student: student._id })
          .populate('specialist', 'name specialization')
          .sort({ appointmentDate: -1 }),
      ]);

    res.json({
      student,
      assessments,
      trainingPlans,
      schedules,
      sessions,
      progressReports,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/students (admin only)
router.post('/', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { dateOfBirth } = req.body;
    if (!dateOfBirth) {
      return res.status(400).json({ message: 'Date of birth is required.' });
    }

    const age = calculateAge(dateOfBirth);
    if (Number.isNaN(age) || age < 18) {
      return res.status(400).json({
        message: 'This portal is for autistic adults aged 18 and above.',
      });
    }

    const studentId = await generateId('STU', 'student');
    const student = await Student.create({
      ...req.body,
      studentId,
      age,
      onboardingStatus: req.body.onboardingStatus || 'Approved',
      approvedAt: new Date(),
    });

    if (Array.isArray(req.body.parents) && req.body.parents.length > 0) {
      await Parent.updateMany(
        { _id: { $in: req.body.parents } },
        { $addToSet: { linkedStudents: student._id } }
      );
    }

    const populated = await Student.findById(student._id)
      .populate('parents', 'parentId name email phone')
      .populate('assignedSpecialists', 'doctorId name specialization')
      .populate('assignedTrainers', 'trainerId name trainingSpecialization');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/students/:id (admin only)
router.put('/:id', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const existing = await Student.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    const updateData = { ...req.body };
    delete updateData.studentId;

    if (updateData.dateOfBirth) {
      const age = calculateAge(updateData.dateOfBirth);
      if (Number.isNaN(age) || age < 18) {
        return res.status(400).json({
          message: 'This portal is for autistic adults aged 18 and above.',
        });
      }
      updateData.age = age;
    }

    const updated = await Student.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate('parents', 'parentId name email phone')
      .populate('assignedSpecialists', 'doctorId name specialization')
      .populate('assignedTrainers', 'trainerId name trainingSpecialization');

    if (Array.isArray(req.body.parents)) {
      const newIds = req.body.parents.map(String);
      const oldIds = (existing.parents || []).map(String);
      const removed = oldIds.filter((id) => !newIds.includes(id));
      const added = newIds.filter((id) => !oldIds.includes(id));

      if (removed.length > 0) {
        await Parent.updateMany(
          { _id: { $in: removed } },
          { $pull: { linkedStudents: existing._id } }
        );
      }
      if (added.length > 0) {
        await Parent.updateMany(
          { _id: { $in: added } },
          { $addToSet: { linkedStudents: existing._id } }
        );
      }
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/students/:id/onboarding (admin approves/requests info/rejects)
router.patch('/:id/onboarding', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { onboardingStatus, approvalNotes = '' } = req.body;
    if (!['Approved', 'Needs Info', 'Rejected', 'Pending Approval'].includes(onboardingStatus)) {
      return res.status(400).json({ message: 'Invalid onboarding status.' });
    }

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      {
        onboardingStatus,
        approvalNotes,
        approvedAt: onboardingStatus === 'Approved' ? new Date() : null,
      },
      { new: true }
    );
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    await notifyStudentParents({
      studentId: student._id,
      type: 'admission',
      title: `Onboarding ${onboardingStatus}`,
      message: `${student.name}'s onboarding status was updated to ${onboardingStatus}.${approvalNotes ? ` Notes: ${approvalNotes}` : ''}`,
      link: '/parent/assessments',
    });

    res.json(student);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/students/:id/status (admin only)
router.patch('/:id/status', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Inactive'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Active or Inactive.' });
    }
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }
    res.json(student);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
