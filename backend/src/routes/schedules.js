const express = require('express');
const Schedule = require('../models/Schedule');
const TrainingMethod = require('../models/TrainingMethod');
const { toMinutes, findScheduleConflicts } = require('../utils/scheduleUtils');
const { notifyStudentParents, notifySpecialist } = require('../utils/notify');
const { protect, requireRole, getAuthorizedStudentIds, canAccessStudent } = require('../middleware/auth');

const router = express.Router();

// GET /api/schedules
router.get('/', protect, async (req, res, next) => {
  try {
    const { studentId, trainerId, specialistId, mode, day, status } = req.query;
    const filter = {};

    if (req.user.role === 'parent') {
      const authorizedIds = await getAuthorizedStudentIds(req.user);
      if (studentId) {
        if (!authorizedIds.includes(String(studentId))) {
          return res.status(403).json({ message: 'Access denied for this student.' });
        }
        filter.students = studentId;
      } else {
        filter.students = { $in: authorizedIds };
      }
    } else if (req.user.role === 'specialist') {
      const authorizedIds = await getAuthorizedStudentIds(req.user);
      if (studentId) {
        if (!authorizedIds.includes(String(studentId))) {
          return res.status(403).json({ message: 'Access denied for this student.' });
        }
        filter.students = studentId;
      } else {
        filter.$or = [
          { specialist: req.user.specialistProfile },
          { students: { $in: authorizedIds } },
        ];
      }
    } else if (studentId) {
      filter.students = studentId;
    }

    if (trainerId) filter.trainer = trainerId;
    if (specialistId) filter.specialist = specialistId;
    if (mode) filter.mode = mode;
    if (status) filter.status = status;
    if (day) filter.recurringDays = day;

    const schedules = await Schedule.find(filter)
      .populate('students', 'studentId name')
      .populate('trainingMethod', 'trainingId name category trainingSteps durationMinutes')
      .populate('trainer', 'trainerId name trainingSpecialization')
      .populate('specialist', 'doctorId name specialization')
      .populate('trainingPlan', 'planId title')
      .sort({ date: -1, startTime: 1 });

    res.json(schedules);
  } catch (err) {
    next(err);
  }
});

// POST /api/schedules (admin or specialist)
router.post('/', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const {
      students,
      trainingMethod,
      trainer,
      mode = 'Offline',
      meetingLink = '',
      isRecurring = false,
      date,
      recurringDays,
      startTime,
      endTime,
    } = req.body;

    const specialist =
      req.user.role === 'specialist'
        ? req.user.specialistProfile
        : req.body.specialist || null;

    if (!Array.isArray(students) || students.length === 0 || !trainingMethod) {
      return res.status(400).json({
        message: 'At least one student and training method are required.',
      });
    }
    if (!trainer && !specialist) {
      return res.status(400).json({
        message: 'Assign either a trainer or a specialist to the session.',
      });
    }

    for (const sId of students) {
      const allowed = await canAccessStudent(req.user, sId);
      if (!allowed) {
        return res.status(403).json({ message: 'You are not assigned to one of the selected students.' });
      }
    }

    if (mode === 'Online' && meetingLink && !/^https?:\/\//i.test(meetingLink.trim())) {
      return res.status(400).json({
        message: 'Meeting link must start with https:// or http:// (e.g. Google Meet link).',
      });
    }

    const startMin = toMinutes(startTime);
    const endMin = toMinutes(endTime);
    if (Number.isNaN(startMin) || Number.isNaN(endMin) || startMin >= endMin) {
      return res.status(400).json({
        message: 'Valid start and end times are required (end time must be after start time).',
      });
    }

    if (isRecurring && (!Array.isArray(recurringDays) || recurringDays.length === 0)) {
      return res.status(400).json({
        message: 'Select at least one day for a recurring schedule.',
      });
    }
    if (!isRecurring && !date) {
      return res.status(400).json({
        message: 'Date is required for a single-date session.',
      });
    }

    const candidate = {
      ...req.body,
      mode,
      meetingLink: mode === 'Online' ? meetingLink.trim() : '',
      trainer: trainer || null,
      specialist: specialist || null,
      isRecurring: Boolean(isRecurring),
      trainingPlan: req.body.trainingPlan || null,
      date: isRecurring ? null : date,
      recurringDays: isRecurring ? recurringDays : [],
      durationMinutes: endMin - startMin,
      createdBy: req.user._id,
    };

    const conflicts = await findScheduleConflicts(Schedule, candidate);
    if (conflicts.length > 0) {
      return res.status(409).json({
        message: `Schedule conflict detected: ${conflicts.join('; ')}`,
        conflicts,
      });
    }

    const schedule = await Schedule.create(candidate);
    const methodDoc = await TrainingMethod.findById(trainingMethod).select('name');

    for (const sId of students) {
      await notifyStudentParents({
        studentId: sId,
        type: 'session',
        title: `New ${mode} Session Scheduled`,
        message: `${methodDoc?.name || 'Training'} (${mode}) scheduled at ${startTime}-${endTime}${isRecurring ? ` on ${recurringDays.join(', ')}` : ` on ${new Date(date).toLocaleDateString('en-IN')}`}.`,
        link: '/parent/schedule',
      });
    }
    if (specialist && req.user.role === 'admin') {
      await notifySpecialist({
        specialistId: specialist,
        studentId: students[0],
        type: 'session',
        title: `New ${mode} Session Assigned`,
        message: `${methodDoc?.name || 'Training'} scheduled at ${startTime}-${endTime}.`,
        link: '/specialist/sessions',
      });
    }

    const populated = await Schedule.findById(schedule._id)
      .populate('students', 'studentId name')
      .populate('trainingMethod', 'trainingId name')
      .populate('trainer', 'trainerId name trainingSpecialization')
      .populate('specialist', 'doctorId name specialization')
      .populate('trainingPlan', 'planId title');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/schedules/:id (admin or assigned specialist)
router.put('/:id', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const existing = await Schedule.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Schedule not found.' });

    const merged = {
      students: req.body.students ?? existing.students,
      trainingMethod: req.body.trainingMethod ?? existing.trainingMethod,
      trainer: req.body.trainer !== undefined ? req.body.trainer || null : existing.trainer,
      specialist:
        req.body.specialist !== undefined ? req.body.specialist || null : existing.specialist,
      mode: req.body.mode ?? existing.mode,
      meetingLink: req.body.meetingLink !== undefined ? req.body.meetingLink : existing.meetingLink,
      isRecurring: req.body.isRecurring ?? existing.isRecurring,
      date: req.body.date !== undefined ? req.body.date : existing.date,
      recurringDays: req.body.recurringDays ?? existing.recurringDays,
      startTime: req.body.startTime ?? existing.startTime,
      endTime: req.body.endTime ?? existing.endTime,
      status: req.body.status ?? existing.status,
      sessionType: req.body.sessionType ?? existing.sessionType,
      notes: req.body.notes ?? existing.notes,
      trainingPlan:
        req.body.trainingPlan !== undefined
          ? req.body.trainingPlan || null
          : existing.trainingPlan,
    };

    if (merged.status !== 'Cancelled') {
      const startMin = toMinutes(merged.startTime);
      const endMin = toMinutes(merged.endTime);
      if (Number.isNaN(startMin) || Number.isNaN(endMin) || startMin >= endMin) {
        return res.status(400).json({ message: 'End time must be after start time.' });
      }
      merged.durationMinutes = endMin - startMin;
      const conflicts = await findScheduleConflicts(Schedule, merged, req.params.id);
      if (conflicts.length > 0) {
        return res.status(409).json({
          message: `Schedule conflict detected: ${conflicts.join('; ')}`,
          conflicts,
        });
      }
    }

    const updated = await Schedule.findByIdAndUpdate(req.params.id, merged, {
      new: true,
      runValidators: true,
    })
      .populate('students', 'studentId name')
      .populate('trainingMethod', 'trainingId name')
      .populate('trainer', 'trainerId name trainingSpecialization')
      .populate('specialist', 'doctorId name specialization')
      .populate('trainingPlan', 'planId title');

    for (const s of updated.students || []) {
      await notifyStudentParents({
        studentId: s._id || s,
        type: 'schedule',
        title: 'Training Schedule Updated',
        message: `${updated.trainingMethod?.name || 'Session'} schedule was updated (${updated.startTime}-${updated.endTime}, ${updated.mode}).`,
        link: '/parent/schedule',
      });
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/schedules/:id/start (specialist/admin starts an online or offline session)
router.patch('/:id/start', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const schedule = await Schedule.findById(req.params.id).populate('trainingMethod', 'name');
    if (!schedule) return res.status(404).json({ message: 'Schedule not found.' });

    schedule.status = 'Live';
    schedule.startedAt = new Date();
    if (req.body.meetingLink) {
      schedule.meetingLink = req.body.meetingLink.trim();
    }
    await schedule.save();

    for (const sId of schedule.students || []) {
      await notifyStudentParents({
        studentId: sId,
        type: 'session',
        title: 'Online Training Session Started',
        message: `${schedule.trainingMethod?.name || 'Training'} session is now live. You can join from your schedule.`,
        link: '/parent/schedule',
      });
    }

    res.json(schedule);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/schedules/:id/complete
router.patch('/:id/complete', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const schedule = await Schedule.findByIdAndUpdate(
      req.params.id,
      { status: 'Completed', endedAt: new Date() },
      { new: true }
    );
    if (!schedule) return res.status(404).json({ message: 'Schedule not found.' });
    res.json(schedule);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/schedules/:id/cancel
router.patch('/:id/cancel', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const schedule = await Schedule.findByIdAndUpdate(
      req.params.id,
      { status: 'Cancelled' },
      { new: true }
    ).populate('trainingMethod', 'name');
    if (!schedule) return res.status(404).json({ message: 'Schedule not found.' });

    for (const sId of schedule.students || []) {
      await notifyStudentParents({
        studentId: sId,
        type: 'schedule',
        title: 'Training Session Cancelled',
        message: `${schedule.trainingMethod?.name || 'Training'} (${schedule.startTime}-${schedule.endTime}) has been cancelled.`,
        link: '/parent/schedule',
      });
    }

    res.json(schedule);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
