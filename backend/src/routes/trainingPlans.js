const express = require('express');
const TrainingPlan = require('../models/TrainingPlan');
const Student = require('../models/Student');
const generateId = require('../utils/generateId');
const { notifyStudentParents } = require('../utils/notify');
const {
  protect,
  requireRole,
  getAuthorizedStudentIds,
  canAccessStudent,
} = require('../middleware/auth');

const router = express.Router();

// GET /api/training-plans
router.get('/', protect, async (req, res, next) => {
  try {
    const { studentId, status } = req.query;
    const filter = {};

    if (req.user.role === 'parent' || req.user.role === 'specialist') {
      const authorizedIds = await getAuthorizedStudentIds(req.user);
      if (studentId) {
        if (!authorizedIds.includes(String(studentId))) {
          return res.status(403).json({ message: 'Access denied for this student.' });
        }
        filter.student = studentId;
      } else {
        filter.student = { $in: authorizedIds };
      }
    } else if (studentId) {
      filter.student = studentId;
    }

    if (status) filter.status = status;

    const plans = await TrainingPlan.find(filter)
      .populate('student', 'studentId name age')
      .populate('assessment', 'assessmentId assessmentDate assessmentType overallScore')
      .populate('specialist', 'doctorId name specialization')
      .populate('primaryTrainer', 'trainerId name trainingSpecialization')
      .populate('methods.trainingMethod', 'trainingId name durationMinutes trainingSteps category')
      .populate('methods.trainer', 'trainerId name trainingSpecialization')
      .sort({ createdAt: -1 });

    res.json(plans);
  } catch (err) {
    next(err);
  }
});

// GET /api/training-plans/:id
router.get('/:id', protect, async (req, res, next) => {
  try {
    const plan = await TrainingPlan.findById(req.params.id)
      .populate('student', 'studentId name age')
      .populate('assessment', 'assessmentId assessmentDate observations strengths areasRequiringSupport overallScore')
      .populate('specialist', 'doctorId name specialization')
      .populate('primaryTrainer', 'trainerId name trainingSpecialization')
      .populate('methods.trainingMethod', 'trainingId name durationMinutes trainingSteps')
      .populate('methods.trainer', 'trainerId name trainingSpecialization');

    if (!plan) return res.status(404).json({ message: 'Training plan not found.' });

    const allowed = await canAccessStudent(req.user, plan.student._id);
    if (!allowed) return res.status(403).json({ message: 'Access denied.' });

    res.json(plan);
  } catch (err) {
    next(err);
  }
});

// POST /api/training-plans (admin or assigned specialist)
router.post('/', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const { student, methods } = req.body;
    const specialist =
      req.user.role === 'specialist' ? req.user.specialistProfile : req.body.specialist;

    if (!student || !specialist) {
      return res.status(400).json({ message: 'Student and specialist are required.' });
    }
    const allowed = await canAccessStudent(req.user, student);
    if (!allowed) {
      return res.status(403).json({ message: 'You are not assigned to this student.' });
    }
    if (!Array.isArray(methods) || methods.length === 0) {
      return res.status(400).json({ message: 'Please assign at least one training method.' });
    }

    // If revising an existing plan, mark the old plan Superseded while preserving history
    if (req.body.revisionOf) {
      await TrainingPlan.findByIdAndUpdate(req.body.revisionOf, { status: 'Superseded' });
    }

    const planId = await generateId('ITP', 'trainingPlan');
    const cleanMethods = methods.map((m) => ({
      ...m,
      trainer: m.trainer || null,
    }));

    const cleanGoals = Array.isArray(req.body.developmentGoals)
      ? req.body.developmentGoals.filter((g) => g.title && g.title.trim())
      : [];

    const plan = await TrainingPlan.create({
      ...req.body,
      planId,
      specialist,
      assessment: req.body.assessment || null,
      revisionOf: req.body.revisionOf || null,
      primaryTrainer: req.body.primaryTrainer || null,
      methods: cleanMethods,
      developmentGoals: cleanGoals,
      createdByRole: req.user.role,
      createdBy: req.user._id,
    });

    const trainerIds = [
      req.body.primaryTrainer,
      ...cleanMethods.map((m) => m.trainer),
    ].filter(Boolean);

    const updateOps = {
      $addToSet: { assignedSpecialists: specialist },
    };
    if (trainerIds.length > 0) {
      updateOps.$addToSet.assignedTrainers = { $each: trainerIds };
    }
    const studentDoc = await Student.findByIdAndUpdate(student, updateOps, { new: true });

    await notifyStudentParents({
      studentId: student,
      type: 'progress_report',
      title: req.body.revisionOf ? 'Training Plan Revised' : 'New Personalized Training Plan',
      message: `Training plan "${plan.title}" (${plan.planId}) has been ${req.body.revisionOf ? 'revised' : 'created'} for ${studentDoc?.name || 'your student'}.`,
      link: '/parent/training-plan',
    });

    const populated = await TrainingPlan.findById(plan._id)
      .populate('student', 'studentId name age')
      .populate('assessment', 'assessmentId assessmentDate')
      .populate('specialist', 'doctorId name specialization')
      .populate('primaryTrainer', 'trainerId name trainingSpecialization')
      .populate('methods.trainingMethod', 'trainingId name durationMinutes trainingSteps')
      .populate('methods.trainer', 'trainerId name trainingSpecialization');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/training-plans/:id (admin or assigned specialist)
router.put('/:id', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const existing = await TrainingPlan.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Training plan not found.' });

    const allowed = await canAccessStudent(req.user, existing.student);
    if (!allowed) return res.status(403).json({ message: 'Access denied.' });

    const updateData = { ...req.body };
    delete updateData.planId;
    if (updateData.assessment === '') updateData.assessment = null;
    if (updateData.primaryTrainer === '') updateData.primaryTrainer = null;
    if (Array.isArray(updateData.methods)) {
      updateData.methods = updateData.methods.map((m) => ({
        ...m,
        trainer: m.trainer || null,
      }));
    }
    if (Array.isArray(updateData.developmentGoals)) {
      updateData.developmentGoals = updateData.developmentGoals.filter(
        (g) => g.title && g.title.trim()
      );
    }

    const plan = await TrainingPlan.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate('student', 'studentId name age')
      .populate('assessment', 'assessmentId assessmentDate')
      .populate('specialist', 'doctorId name specialization')
      .populate('primaryTrainer', 'trainerId name trainingSpecialization')
      .populate('methods.trainingMethod', 'trainingId name durationMinutes trainingSteps')
      .populate('methods.trainer', 'trainerId name trainingSpecialization');

    res.json(plan);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/training-plans/:id/goals/:goalId (update single goal status)
router.patch(
  '/:id/goals/:goalId',
  protect,
  requireRole('admin', 'specialist'),
  async (req, res, next) => {
    try {
      const plan = await TrainingPlan.findById(req.params.id);
      if (!plan) return res.status(404).json({ message: 'Training plan not found.' });

      const allowed = await canAccessStudent(req.user, plan.student);
      if (!allowed) return res.status(403).json({ message: 'Access denied.' });

      const goal = plan.developmentGoals.id(req.params.goalId);
      if (!goal) return res.status(404).json({ message: 'Goal not found.' });

      if (req.body.currentStatus) goal.currentStatus = req.body.currentStatus;
      if (req.body.progressNotes !== undefined) goal.progressNotes = req.body.progressNotes;
      goal.updatedAt = new Date();
      await plan.save();

      if (req.body.currentStatus === 'Achieved') {
        await notifyStudentParents({
          studentId: plan.student,
          type: 'progress_report',
          title: 'Development Goal Achieved',
          message: `Goal "${goal.title}" has been marked Achieved in training plan ${plan.planId}.`,
          link: '/parent/progress',
        });
      }

      res.json(plan);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
