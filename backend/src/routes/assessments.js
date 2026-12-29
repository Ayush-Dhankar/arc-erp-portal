const express = require('express');
const Assessment = require('../models/Assessment');
const Student = require('../models/Student');
const generateId = require('../utils/generateId');
const {
  calculateScores,
  generateSpecialistRecommendations,
  getScoringConfig,
} = require('../utils/scoringUtils');
const {
  notifyAdmins,
  notifyStudentParents,
  notifySpecialist,
} = require('../utils/notify');
const {
  protect,
  requireRole,
  getAuthorizedStudentIds,
  canAccessStudent,
} = require('../middleware/auth');

const router = express.Router();

// GET /api/assessments/meta/options
router.get('/meta/options', protect, (req, res) => {
  res.json({
    options: Assessment.ASSESSMENT_OPTIONS,
    allOptions: Assessment.ALL_ASSESSMENT_OPTIONS,
  });
});

// GET /api/assessments
router.get('/', protect, async (req, res, next) => {
  try {
    const { studentId, status, assessmentType } = req.query;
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
    if (assessmentType) filter.assessmentType = assessmentType;

    const assessments = await Assessment.find(filter)
      .populate('student', 'studentId name age gender assignedSpecialists')
      .populate('specialist', 'doctorId name specialization')
      .populate('validatedBy', 'doctorId name specialization')
      .populate('recommendations.specialist', 'doctorId name specialization availableDays availableTimings')
      .populate('recommendedTrainingMethods', 'trainingId name')
      .sort({ assessmentDate: -1, createdAt: -1 });

    res.json(assessments);
  } catch (err) {
    next(err);
  }
});

// GET /api/assessments/:id
router.get('/:id', protect, async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id)
      .populate('student', 'studentId name age gender assignedSpecialists')
      .populate('specialist', 'doctorId name specialization qualification')
      .populate('validatedBy', 'doctorId name specialization')
      .populate('recommendations.specialist', 'doctorId name specialization availableDays availableTimings phone email')
      .populate('recommendedTrainingMethods', 'trainingId name description');

    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found.' });
    }

    const allowed = await canAccessStudent(req.user, assessment.student._id);
    if (!allowed) {
      return res.status(403).json({ message: 'Access denied for this assessment.' });
    }

    res.json(assessment);
  } catch (err) {
    next(err);
  }
});

// POST /api/assessments (parent initial, specialist detailed/reassessment, admin)
router.post('/', protect, async (req, res, next) => {
  try {
    const { student, isDraft = false, responses = [] } = req.body;
    if (!student) {
      return res.status(400).json({ message: 'Student is required.' });
    }

    const allowed = await canAccessStudent(req.user, student);
    if (!allowed) {
      return res.status(403).json({ message: 'Access denied for this student.' });
    }

    const role = req.user.role;
    let specialistId = req.body.specialist || null;
    if (role === 'specialist') {
      specialistId = req.user.specialistProfile;
    }

    let assessmentType = req.body.assessmentType;
    if (!assessmentType) {
      assessmentType =
        role === 'parent'
          ? 'Parent Initial'
          : role === 'specialist'
          ? 'Specialist Detailed'
          : 'Initial';
    }

    const config = await getScoringConfig();
    const defaultNextDate = req.body.nextAssessmentDate
      ? new Date(req.body.nextAssessmentDate)
      : !isDraft
      ? new Date(Date.now() + (config.reassessmentIntervalDays || 180) * 86400000)
      : null;

    // Link previous completed assessment if this is a reassessment/follow-up
    const prev = await Assessment.findOne({
      student,
      status: { $in: ['Completed', 'Validated'] },
    }).sort({ assessmentDate: -1 });

    const { categoryScores, overallScore } = await calculateScores(responses);
    const recommendations = isDraft
      ? []
      : await generateSpecialistRecommendations(categoryScores, student);

    const lowCats = categoryScores
      .filter((c) => c.percentage !== null && c.percentage < (config.recommendationThresholdPct || 75))
      .map((c) => `${c.category} (${c.percentage}%)`);
    const strongCats = categoryScores
      .filter((c) => c.percentage !== null && c.percentage >= (config.supportThresholds?.independentMin || 85))
      .map((c) => `${c.category} (${c.percentage}%)`);

    const assessmentId = await generateId('ASM', 'assessment');
    const status = isDraft
      ? 'Draft'
      : req.body.status || (role === 'specialist' ? 'Validated' : 'Completed');

    const assessment = await Assessment.create({
      ...req.body,
      assessmentId,
      student,
      specialist: specialistId,
      submittedByRole: role,
      assessmentType,
      assessmentDate: req.body.assessmentDate || new Date(),
      nextAssessmentDate: defaultNextDate,
      previousAssessment: prev?._id || null,
      isDraft: Boolean(isDraft),
      currentSection: Number(req.body.currentSection) || 0,
      responses,
      categoryScores,
      overallScore,
      recommendations,
      strengths: req.body.strengths || (strongCats.length ? `Relative strengths in: ${strongCats.join(', ')}.` : ''),
      areasRequiringSupport:
        req.body.areasRequiringSupport ||
        (lowCats.length ? `Support suggested in: ${lowCats.join(', ')}.` : ''),
      validatedBy: role === 'specialist' && !isDraft ? req.user.specialistProfile : null,
      validatedAt: role === 'specialist' && !isDraft ? new Date() : null,
      status,
      createdBy: req.user._id,
    });

    const studentDoc = await Student.findById(student).select('name studentId assignedSpecialists');

    if (!isDraft) {
      if (role === 'parent') {
        await notifyAdmins({
          student,
          type: 'assessment',
          title: 'Initial Assessment Completed by Parent',
          message: `${studentDoc?.name || 'Student'}'s initial functional assessment (${assessmentId}) was submitted. Review specialist recommendations.`,
          link: '/admin/assessments',
        });
      } else {
        await notifyStudentParents({
          studentId: student,
          type: assessmentType === 'Reassessment' ? 'reassessment' : 'assessment',
          title: assessmentType === 'Reassessment' ? 'Reassessment Completed' : 'Specialist Assessment Completed',
          message: `A ${assessmentType.toLowerCase()} (${assessmentId}) for ${studentDoc?.name || 'your student'} has been completed. Overall functional score: ${overallScore !== null ? overallScore + '%' : 'Recorded'}.`,
          link: '/parent/assessments',
        });
      }
    }

    const populated = await Assessment.findById(assessment._id)
      .populate('student', 'studentId name age assignedSpecialists')
      .populate('specialist', 'doctorId name specialization')
      .populate('validatedBy', 'doctorId name specialization')
      .populate('recommendations.specialist', 'doctorId name specialization availableDays availableTimings')
      .populate('recommendedTrainingMethods', 'trainingId name');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

// PUT /api/assessments/:id (resume draft, update, validate)
router.put('/:id', protect, async (req, res, next) => {
  try {
    const existing = await Assessment.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Assessment not found.' });
    }

    const allowed = await canAccessStudent(req.user, existing.student);
    if (!allowed) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    // Parents can only update their own Draft assessments (never validated specialist records)
    if (req.user.role === 'parent') {
      if (existing.submittedByRole !== 'parent' || existing.status === 'Validated') {
        return res.status(403).json({
          message: 'Parents cannot modify official or validated specialist assessments.',
        });
      }
    }

    const responses = Array.isArray(req.body.responses)
      ? req.body.responses
      : existing.responses;
    const isDraft = req.body.isDraft !== undefined ? Boolean(req.body.isDraft) : existing.isDraft;

    const { categoryScores, overallScore, config } = await calculateScores(responses);
    const recommendations = isDraft
      ? []
      : await generateSpecialistRecommendations(categoryScores, existing.student);

    existing.responses = responses;
    existing.categoryScores = categoryScores;
    existing.overallScore = overallScore;
    existing.recommendations = recommendations;
    existing.isDraft = isDraft;

    if (req.body.currentSection !== undefined) {
      existing.currentSection = Number(req.body.currentSection) || 0;
    }
    if (req.body.observations !== undefined) existing.observations = req.body.observations;
    if (req.body.strengths !== undefined) existing.strengths = req.body.strengths;
    if (req.body.areasRequiringSupport !== undefined) {
      existing.areasRequiringSupport = req.body.areasRequiringSupport;
    }
    if (req.body.recommendedTrainingMethods !== undefined) {
      existing.recommendedTrainingMethods = req.body.recommendedTrainingMethods;
    }
    if (req.body.nextAssessmentDate !== undefined) {
      existing.nextAssessmentDate = req.body.nextAssessmentDate || null;
    } else if (!isDraft && !existing.nextAssessmentDate) {
      existing.nextAssessmentDate = new Date(
        Date.now() + (config.reassessmentIntervalDays || 180) * 86400000
      );
    }

    if (req.body.validationNotes !== undefined) {
      existing.validationNotes = req.body.validationNotes;
    }

    const wasDraft = existing.status === 'Draft';
    if (!isDraft && req.body.validate === true && (req.user.role === 'specialist' || req.user.role === 'admin')) {
      existing.status = 'Validated';
      existing.validatedBy = req.user.specialistProfile || req.body.specialist || existing.specialist;
      existing.validatedAt = new Date();
    } else if (!isDraft && existing.status === 'Draft') {
      existing.status = 'Completed';
    } else if (req.body.status) {
      existing.status = req.body.status;
    }

    if (req.user.role === 'admin' && req.body.specialist) {
      existing.specialist = req.body.specialist;
    }

    await existing.save();

    if (wasDraft && !isDraft && req.user.role === 'parent') {
      const studentDoc = await Student.findById(existing.student).select('name');
      await notifyAdmins({
        student: existing.student,
        type: 'assessment',
        title: 'Parent Initial Assessment Submitted',
        message: `${studentDoc?.name || 'Student'}'s initial assessment (${existing.assessmentId}) is ready for specialist recommendation and allocation.`,
        link: '/admin/assessments',
      });
    }

    if (req.body.validate === true && (req.user.role === 'specialist' || req.user.role === 'admin')) {
      const studentDoc = await Student.findById(existing.student).select('name');
      await notifyStudentParents({
        studentId: existing.student,
        type: 'assessment',
        title: 'Assessment Validated by Specialist',
        message: `Assessment ${existing.assessmentId} for ${studentDoc?.name || 'your student'} has been validated by the assigned specialist.`,
        link: '/parent/assessments',
      });
    }

    const populated = await Assessment.findById(existing._id)
      .populate('student', 'studentId name age assignedSpecialists')
      .populate('specialist', 'doctorId name specialization')
      .populate('validatedBy', 'doctorId name specialization')
      .populate('recommendations.specialist', 'doctorId name specialization availableDays availableTimings')
      .populate('recommendedTrainingMethods', 'trainingId name');

    res.json(populated);
  } catch (err) {
    next(err);
  }
});

// POST /api/assessments/:id/allocate (admin confirms specialist assignment from recommendations)
router.post('/:id/allocate', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { specialistIds } = req.body;
    if (!Array.isArray(specialistIds) || specialistIds.length === 0) {
      return res.status(400).json({ message: 'Select at least one specialist to assign.' });
    }

    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) return res.status(404).json({ message: 'Assessment not found.' });

    const student = await Student.findByIdAndUpdate(
      assessment.student,
      {
        $addToSet: { assignedSpecialists: { $each: specialistIds } },
        onboardingStatus: 'Approved',
      },
      { new: true }
    ).populate('assignedSpecialists', 'name specialization');

    // Mark matching recommendations as allocated
    assessment.recommendations = (assessment.recommendations || []).map((rec) => {
      const obj = rec.toObject ? rec.toObject() : rec;
      if (obj.specialist && specialistIds.map(String).includes(String(obj.specialist))) {
        obj.allocated = true;
      }
      return obj;
    });
    if (!assessment.specialist) {
      assessment.specialist = specialistIds[0];
    }
    await assessment.save();

    // Notify allocated specialists & parents
    for (const spId of specialistIds) {
      await notifySpecialist({
        specialistId: spId,
        studentId: student._id,
        type: 'allocation',
        title: 'New Student Assigned',
        message: `${student.name} (${student.studentId}) has been assigned to you following assessment ${assessment.assessmentId}.`,
        link: '/specialist/students',
      });
    }

    await notifyStudentParents({
      studentId: student._id,
      type: 'allocation',
      title: 'Specialist Assigned',
      message: `Specialist(s) assigned to ${student.name}: ${(student.assignedSpecialists || []).map((s) => `${s.name} (${s.specialization})`).join(', ')}.`,
      link: '/parent/student',
    });

    res.json({ message: 'Specialist allocation confirmed.', student, assessment });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
