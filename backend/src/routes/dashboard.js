const express = require('express');
const Student = require('../models/Student');
const Parent = require('../models/Parent');
const Specialist = require('../models/Specialist');
const Trainer = require('../models/Trainer');
const TrainingMethod = require('../models/TrainingMethod');
const Assessment = require('../models/Assessment');
const Schedule = require('../models/Schedule');
const TrainingSession = require('../models/TrainingSession');
const TrainingPlan = require('../models/TrainingPlan');
const Appointment = require('../models/Appointment');
const Feedback = require('../models/Feedback');
const Notification = require('../models/Notification');
const { protect, requireRole, getAuthorizedStudentIds } = require('../middleware/auth');
const { getDayName } = require('../utils/scheduleUtils');

const router = express.Router();

// GET /api/dashboard/admin
router.get('/admin', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const soonDate = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
    const todayName = getDayName(today);

    const [
      totalStudents,
      activeStudents,
      totalParents,
      totalSpecialists,
      totalTrainers,
      totalTrainingMethods,
      pendingAssessments,
      completedAssessments,
      openFeedback,
      requestedAppointments,
      pendingOnboarding,
      unassignedStudents,
      todaySchedules,
      todaySessions,
      recentAssessments,
      recentFeedback,
      reassessmentDue,
      unreadNotifications,
    ] = await Promise.all([
      Student.countDocuments(),
      Student.countDocuments({ status: 'Active' }),
      Parent.countDocuments({ status: 'Active' }),
      Specialist.countDocuments({ status: 'Active' }),
      Trainer.countDocuments({ status: 'Active' }),
      TrainingMethod.countDocuments({ status: 'Active' }),
      Assessment.countDocuments({ status: { $in: ['Pending', 'Draft'] } }),
      Assessment.find({ status: { $in: ['Completed', 'Validated'] } })
        .populate('student', 'studentId name assignedSpecialists')
        .populate('specialist', 'name specialization')
        .populate('recommendations.specialist', 'name specialization doctorId')
        .sort({ assessmentDate: -1 })
        .limit(8),
      Feedback.countDocuments({ status: 'Open' }),
      Appointment.countDocuments({ status: 'Requested' }),
      Student.find({ onboardingStatus: { $in: ['Pending Approval', 'Needs Info'] } })
        .populate('submittedByParent', 'name email phone')
        .sort({ createdAt: -1 }),
      Student.find({
        status: 'Active',
        onboardingStatus: 'Approved',
        $or: [
          { assignedSpecialists: { $exists: false } },
          { assignedSpecialists: { $size: 0 } },
        ],
      }).select('studentId name age admissionDate onboardingStatus'),
      Schedule.find({
        status: { $in: ['Scheduled', 'Live'] },
        $or: [
          { isRecurring: true, recurringDays: todayName },
          { isRecurring: false, date: { $gte: startOfDay, $lt: endOfDay } },
        ],
      })
        .populate('students', 'name studentId')
        .populate('trainingMethod', 'name')
        .populate('trainer', 'name')
        .populate('specialist', 'name specialization')
        .sort({ startTime: 1 }),
      TrainingSession.find({
        sessionDate: { $gte: startOfDay, $lt: endOfDay },
      })
        .populate('student', 'name studentId')
        .populate('trainingMethod', 'name')
        .populate('trainer', 'name'),
      Assessment.find()
        .populate('student', 'name studentId')
        .populate('specialist', 'name specialization')
        .sort({ assessmentDate: -1 })
        .limit(5),
      Feedback.find()
        .populate('parent', 'name')
        .populate('student', 'name studentId')
        .sort({ createdAt: -1 })
        .limit(5),
      Assessment.find({
        status: { $in: ['Completed', 'Validated'] },
        nextAssessmentDate: { $ne: null, $lte: soonDate },
      })
        .populate('student', 'studentId name')
        .populate('specialist', 'name specialization')
        .sort({ nextAssessmentDate: 1 })
        .limit(10),
      Notification.countDocuments({ recipientUser: req.user._id, isRead: false }),
    ]);

    res.json({
      stats: {
        totalStudents,
        activeStudents,
        totalParents,
        totalSpecialists,
        totalTrainers,
        totalTrainingMethods,
        pendingAssessments,
        todaysTrainingSessions: todaySchedules.length,
        recordedSessionsToday: todaySessions.length,
        openFeedback,
        requestedAppointments,
        pendingOnboardingCount: pendingOnboarding.length,
        unassignedStudentsCount: unassignedStudents.length,
        reassessmentDueCount: reassessmentDue.length,
        unreadNotifications,
      },
      todayName,
      pendingOnboarding,
      unassignedStudents,
      completedAssessments,
      reassessmentDue,
      todaySchedules,
      recentAssessments,
      recentFeedback,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/specialist
router.get('/specialist', protect, requireRole('specialist'), async (req, res, next) => {
  try {
    const specId = req.user.specialistProfile;
    const today = new Date();
    const todayName = getDayName(today);
    const soonDate = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);

    const assignedStudents = await Student.find({
      assignedSpecialists: specId,
      status: 'Active',
    }).select('studentId name age gender onboardingStatus interestsAndAbilities supportRequirements');

    const studentIds = assignedStudents.map((s) => s._id);

    const [
      pendingValidations,
      upcomingSessions,
      activePlans,
      recentEvaluations,
      reassessmentDue,
      appointments,
      unreadNotifications,
    ] = await Promise.all([
      Assessment.find({
        student: { $in: studentIds },
        status: { $in: ['Completed', 'Pending'] },
        submittedByRole: 'parent',
        validatedBy: null,
      })
        .populate('student', 'studentId name age')
        .sort({ assessmentDate: -1 }),
      Schedule.find({
        status: { $in: ['Scheduled', 'Live'] },
        $or: [{ specialist: specId }, { students: { $in: studentIds } }],
      })
        .populate('students', 'studentId name')
        .populate('trainingMethod', 'name')
        .populate('trainer', 'name')
        .populate('specialist', 'name specialization')
        .sort({ date: 1, startTime: 1 })
        .limit(12),
      TrainingPlan.find({
        student: { $in: studentIds },
        status: 'Active',
      }).select('planId student developmentGoals'),
      TrainingSession.find({
        student: { $in: studentIds },
      })
        .populate('student', 'studentId name')
        .populate('trainingMethod', 'name')
        .sort({ sessionDate: -1 })
        .limit(6),
      Assessment.find({
        student: { $in: studentIds },
        nextAssessmentDate: { $ne: null, $lte: soonDate },
      })
        .populate('student', 'studentId name')
        .sort({ nextAssessmentDate: 1 })
        .limit(6),
      Appointment.find({
        specialist: specId,
        status: { $in: ['Requested', 'Scheduled', 'Rescheduled'] },
      })
        .populate('student', 'studentId name')
        .sort({ appointmentDate: 1 })
        .limit(5),
      Notification.countDocuments({ recipientUser: req.user._id, isRead: false }),
    ]);

    let totalGoals = 0;
    let achievedGoals = 0;
    for (const p of activePlans) {
      for (const g of p.developmentGoals || []) {
        totalGoals++;
        if (g.currentStatus === 'Achieved') achievedGoals++;
      }
    }

    res.json({
      specialist: req.specialistProfile,
      todayName,
      stats: {
        assignedStudents: assignedStudents.length,
        pendingValidations: pendingValidations.length,
        upcomingSessions: upcomingSessions.length,
        activePlans: activePlans.length,
        achievedGoals,
        totalGoals,
        reassessmentDue: reassessmentDue.length,
        unreadNotifications,
      },
      assignedStudents,
      pendingValidations,
      upcomingSessions,
      recentEvaluations,
      reassessmentDue,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/parent
router.get('/parent', protect, requireRole('parent'), async (req, res, next) => {
  try {
    const parent = await Parent.findById(req.user.parentProfile).populate({
      path: 'linkedStudents',
      populate: [
        { path: 'assignedSpecialists', select: 'name specialization qualification phone email availableDays availableTimings' },
        { path: 'assignedTrainers', select: 'name trainingSpecialization qualification phone availability' },
      ],
    });

    if (!parent) {
      return res.status(404).json({ message: 'Parent profile not found.' });
    }

    const authorizedIds = await getAuthorizedStudentIds(req.user);
    const unreadNotifications = await Notification.countDocuments({
      recipientUser: req.user._id,
      isRead: false,
    });

    if (!parent.consentRecorded || authorizedIds.length === 0) {
      return res.json({
        parent,
        consentPending: !parent.consentRecorded,
        students: [],
        stats: {
          assessmentsCount: 0,
          todayScheduleCount: 0,
          attendanceRate: null,
          upcomingAppointments: 0,
          openFeedback: 0,
          totalGoals: 0,
          achievedGoals: 0,
          unreadNotifications,
        },
        upcomingSessions: [],
        todaySchedules: [],
        upcomingAppointments: [],
        recentFeedback: [],
        reassessmentReminders: [],
        homeActivitiesCount: 0,
      });
    }

    const today = new Date();
    const todayName = getDayName(today);
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const soonDate = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

    const [
      assessmentsCount,
      latestAssessments,
      todaySchedules,
      upcomingSessions,
      sessions,
      activePlans,
      upcomingAppointments,
      openFeedback,
      reassessmentReminders,
    ] = await Promise.all([
      Assessment.countDocuments({ student: { $in: authorizedIds } }),
      Assessment.find({ student: { $in: authorizedIds } })
        .select('assessmentId student overallScore status assessmentDate assessmentType isDraft')
        .sort({ assessmentDate: -1 })
        .limit(5),
      Schedule.find({
        students: { $in: authorizedIds },
        status: { $in: ['Scheduled', 'Live'] },
        $or: [
          { isRecurring: true, recurringDays: todayName },
          { isRecurring: false, date: { $gte: startOfDay, $lt: endOfDay } },
        ],
      })
        .populate('students', 'name studentId')
        .populate('trainingMethod', 'name')
        .populate('trainer', 'name')
        .populate('specialist', 'name specialization')
        .sort({ startTime: 1 }),
      Schedule.find({
        students: { $in: authorizedIds },
        status: { $in: ['Scheduled', 'Live'] },
      })
        .populate('students', 'name studentId')
        .populate('trainingMethod', 'name')
        .populate('trainer', 'name')
        .populate('specialist', 'name specialization')
        .sort({ date: 1, startTime: 1 })
        .limit(8),
      TrainingSession.find({ student: { $in: authorizedIds } })
        .populate('trainingMethod', 'name')
        .populate('specialist', 'name specialization')
        .sort({ sessionDate: -1 }),
      TrainingPlan.find({
        student: { $in: authorizedIds },
        status: 'Active',
      }).select('planId title developmentGoals'),
      Appointment.find({
        student: { $in: authorizedIds },
        status: { $in: ['Requested', 'Scheduled', 'Rescheduled'] },
      })
        .populate('specialist', 'name specialization')
        .populate('student', 'name studentId')
        .sort({ appointmentDate: 1 })
        .limit(5),
      Feedback.countDocuments({ parent: parent._id, status: 'Open' }),
      Assessment.find({
        student: { $in: authorizedIds },
        nextAssessmentDate: { $ne: null, $lte: soonDate },
      })
        .populate('student', 'name studentId')
        .sort({ nextAssessmentDate: 1 })
        .limit(3),
    ]);

    const attended = sessions.filter((s) =>
      ['Present', 'Completed', 'Partially completed'].includes(s.attendanceStatus)
    ).length;
    const countable = sessions.filter((s) => s.attendanceStatus !== 'Cancelled').length;
    const attendanceRate = countable > 0 ? Math.round((attended / countable) * 100) : null;

    let totalGoals = 0;
    let achievedGoals = 0;
    for (const p of activePlans) {
      for (const g of p.developmentGoals || []) {
        totalGoals++;
        if (g.currentStatus === 'Achieved') achievedGoals++;
      }
    }

    const recentSpecialistNotes = sessions
      .filter((s) => s.performanceObservations || s.improvements || s.nextSessionRecommendations)
      .slice(0, 4);

    res.json({
      parent,
      consentPending: false,
      students: parent.linkedStudents,
      todayName,
      stats: {
        assessmentsCount,
        todayScheduleCount: todaySchedules.length,
        attendanceRate,
        upcomingAppointments: upcomingAppointments.length,
        openFeedback,
        totalGoals,
        achievedGoals,
        unreadNotifications,
        hasAssignedSpecialist: (parent.linkedStudents || []).some(
          (s) => (s.assignedSpecialists || []).length > 0
        ),
        hasActivePlan: activePlans.length > 0,
      },
      latestAssessments,
      todaySchedules,
      upcomingSessions,
      upcomingAppointments,
      recentSpecialistNotes,
      reassessmentReminders,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
