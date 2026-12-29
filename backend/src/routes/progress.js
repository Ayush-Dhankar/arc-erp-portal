const express = require('express');
const Assessment = require('../models/Assessment');
const TrainingSession = require('../models/TrainingSession');
const TrainingPlan = require('../models/TrainingPlan');
const ProgressReport = require('../models/ProgressReport');
const Student = require('../models/Student');
const generateId = require('../utils/generateId');
const { calculateScores } = require('../utils/scoringUtils');
const { notifyStudentParents } = require('../utils/notify');
const { protect, requireRole, canAccessStudent } = require('../middleware/auth');

const router = express.Router();

const SUPPORT_RANK = {
  'Unable to perform currently': 0,
  'With substantial assistance': 1,
  'Full assistance': 1,
  'With moderate assistance': 2,
  'Partial assistance': 2,
  'With minimal assistance': 3,
  'Prompting required': 3,
  Independently: 4,
  Independent: 4,
};

function computeComparison(initialAssessment, recentAssessment) {
  if (!initialAssessment || !recentAssessment) {
    return {
      rows: [],
      categorySummary: [],
      improvedCount: 0,
      sameCount: 0,
      needsMoreSupportCount: 0,
      comparableCount: 0,
    };
  }

  const initialMap = new Map();
  for (const r of initialAssessment.responses || []) {
    initialMap.set(`${r.category.toLowerCase()}::${r.question.toLowerCase()}`, r);
  }

  const rows = [];
  let improvedCount = 0;
  let sameCount = 0;
  let needsMoreSupportCount = 0;
  let comparableCount = 0;
  const categoryMap = new Map();

  for (const r of recentAssessment.responses || []) {
    const key = `${r.category.toLowerCase()}::${r.question.toLowerCase()}`;
    const init = initialMap.get(key);
    const initRating = init ? init.rating : 'Not assessed';
    const recRating = r.rating;

    const initRank = SUPPORT_RANK[initRating] ?? null;
    const recRank = SUPPORT_RANK[recRating] ?? null;

    let change = 'Not comparable';
    if (initRank !== null && recRank !== null) {
      comparableCount++;
      if (recRank > initRank) {
        change = 'Less support needed';
        improvedCount++;
      } else if (recRank < initRank) {
        change = 'More support needed';
        needsMoreSupportCount++;
      } else {
        change = 'No change';
        sameCount++;
      }
    }

    rows.push({
      category: r.category,
      question: r.question,
      initialRating: initRating,
      recentRating: recRating,
      change,
    });

    if (!categoryMap.has(r.category)) {
      categoryMap.set(r.category, {
        category: r.category,
        totalItems: 0,
        independent: 0,
        promptingRequired: 0,
        partialAssistance: 0,
        fullAssistance: 0,
        other: 0,
      });
    }
    const c = categoryMap.get(r.category);
    c.totalItems++;
    if (recRating === 'Independent' || recRating === 'Independently') c.independent++;
    else if (recRating === 'Prompting required' || recRating === 'With minimal assistance') c.promptingRequired++;
    else if (recRating === 'Partial assistance' || recRating === 'With moderate assistance') c.partialAssistance++;
    else if (recRating === 'Full assistance' || recRating === 'With substantial assistance' || recRating === 'Unable to perform currently') c.fullAssistance++;
    else c.other++;
  }

  return {
    rows,
    categorySummary: Array.from(categoryMap.values()),
    improvedCount,
    sameCount,
    needsMoreSupportCount,
    comparableCount,
  };
}

function computeSessionMetrics(sessions) {
  const statusCounts = {
    Present: 0,
    Completed: 0,
    'Partially completed': 0,
    Absent: 0,
    Cancelled: 0,
    Declined: 0,
  };
  const methodMap = new Map();

  for (const s of sessions) {
    statusCounts[s.attendanceStatus] = (statusCounts[s.attendanceStatus] || 0) + 1;
    const mName = s.trainingMethod?.name || 'Unknown';
    if (!methodMap.has(mName)) {
      methodMap.set(mName, { method: mName, total: 0, attended: 0, absent: 0 });
    }
    const m = methodMap.get(mName);
    m.total++;
    if (['Present', 'Completed', 'Partially completed'].includes(s.attendanceStatus)) {
      m.attended++;
    } else if (s.attendanceStatus === 'Absent') {
      m.absent++;
    }
  }

  const totalSessionsRecorded = sessions.length;
  const completedOrPresentSessions =
    statusCounts.Present + statusCounts.Completed + statusCounts['Partially completed'];
  const countable = totalSessionsRecorded - statusCounts.Cancelled;
  const attendanceRate =
    countable > 0 ? Math.round((completedOrPresentSessions / countable) * 100) : null;

  return {
    totalSessionsRecorded,
    completedOrPresentSessions,
    absentSessions: statusCounts.Absent,
    partiallyCompletedSessions: statusCounts['Partially completed'],
    cancelledSessions: statusCounts.Cancelled,
    declinedSessions: statusCounts.Declined,
    attendanceRate,
    statusCounts,
    byMethod: Array.from(methodMap.values()),
  };
}

async function ensureScoresOnAssessment(a) {
  if (a.categoryScores && a.categoryScores.length > 0 && a.overallScore !== null) {
    return { categoryScores: a.categoryScores, overallScore: a.overallScore };
  }
  const computed = await calculateScores(a.responses || []);
  return { categoryScores: computed.categoryScores, overallScore: computed.overallScore };
}

// GET /api/progress/student/:studentId
router.get('/student/:studentId', protect, async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const allowed = await canAccessStudent(req.user, studentId);
    if (!allowed) {
      return res.status(403).json({ message: 'Access denied for this student.' });
    }

    const student = await Student.findById(studentId).select('studentId name age status assignedSpecialists');
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    const [assessments, sessions, plans, reports] = await Promise.all([
      Assessment.find({ student: studentId, isDraft: { $ne: true } })
        .populate('specialist', 'name specialization')
        .populate('validatedBy', 'name specialization')
        .sort({ assessmentDate: 1, createdAt: 1 }),
      TrainingSession.find({ student: studentId })
        .populate('trainingMethod', 'trainingId name')
        .populate('trainer', 'name')
        .populate('specialist', 'name specialization')
        .sort({ sessionDate: -1 }),
      TrainingPlan.find({ student: studentId }).select('planId title status developmentGoals'),
      ProgressReport.find({ student: studentId })
        .populate('specialist', 'name specialization')
        .populate('initialAssessment', 'assessmentId assessmentDate')
        .populate('recentAssessment', 'assessmentId assessmentDate')
        .sort({ reportDate: -1 }),
    ]);

    const initialAssessment = assessments.length > 0 ? assessments[0] : null;
    const recentAssessment = assessments.length > 0 ? assessments[assessments.length - 1] : null;

    // Build real score timeline & initial vs current category comparison for charts
    const scoreTimeline = [];
    const computedCache = [];
    for (const a of assessments) {
      const sc = await ensureScoresOnAssessment(a);
      computedCache.push(sc);
      scoreTimeline.push({
        assessmentId: a.assessmentId,
        date: a.assessmentDate,
        type: a.assessmentType,
        overallScore: sc.overallScore,
      });
    }

    const initialScores = computedCache.length > 0 ? computedCache[0].categoryScores : [];
    const recentScores =
      computedCache.length > 0 ? computedCache[computedCache.length - 1].categoryScores : [];
    const initCatMap = new Map(initialScores.map((c) => [c.category.toLowerCase(), c]));
    const categoryComparison = recentScores.map((c) => {
      const prev = initCatMap.get(c.category.toLowerCase());
      return {
        category: c.category,
        initialPct: prev?.percentage ?? null,
        currentPct: c.percentage ?? null,
        supportLevel: c.supportLevel,
      };
    });

    const areasNeedingContinuedSupport = recentScores
      .filter((c) => c.percentage !== null && c.percentage < 75)
      .map((c) => ({ category: c.category, percentage: c.percentage, supportLevel: c.supportLevel }));

    // Goals summary
    const goalsList = [];
    for (const p of plans) {
      if (p.status === 'Archived') continue;
      for (const g of p.developmentGoals || []) {
        goalsList.push({
          planId: p.planId,
          title: g.title,
          category: g.category,
          target: g.target,
          currentStatus: g.currentStatus,
          progressNotes: g.progressNotes,
        });
      }
    }
    const goalsSummary = {
      total: goalsList.length,
      achieved: goalsList.filter((g) => g.currentStatus === 'Achieved').length,
      inProgress: goalsList.filter((g) => g.currentStatus === 'In Progress').length,
      needsSupport: goalsList.filter((g) => g.currentStatus === 'Needs Support').length,
      goals: goalsList,
    };

    const sessionScoreTimeline = [...sessions]
      .reverse()
      .filter((s) => typeof s.sessionScore === 'number')
      .map((s) => ({
        date: s.sessionDate,
        method: s.trainingMethod?.name || 'Session',
        score: s.sessionScore,
        attendance: s.attendanceStatus,
      }));

    const specialistFeedback = sessions
      .filter(
        (s) =>
          s.performanceObservations ||
          s.improvements ||
          s.difficulties ||
          s.nextSessionRecommendations
      )
      .slice(0, 8)
      .map((s) => ({
        date: s.sessionDate,
        method: s.trainingMethod?.name || '',
        specialist: s.specialist?.name || s.trainer?.name || 'Care Team',
        observations: s.performanceObservations,
        improvements: s.improvements,
        difficulties: s.difficulties,
        recommendations: s.nextSessionRecommendations,
      }));

    const comparison = computeComparison(initialAssessment, recentAssessment);
    const sessionMetrics = computeSessionMetrics(sessions);

    res.json({
      student,
      assessmentsCount: assessments.length,
      initialAssessment,
      recentAssessment,
      assessments,
      scoreTimeline,
      categoryComparison,
      areasNeedingContinuedSupport,
      goalsSummary,
      sessionScoreTimeline,
      specialistFeedback,
      comparison,
      sessionMetrics,
      recentSessions: sessions.slice(0, 20),
      reports,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/progress/reports (admin or assigned specialist)
router.post('/reports', protect, requireRole('admin', 'specialist'), async (req, res, next) => {
  try {
    const {
      student,
      periodStart,
      periodEnd,
      specialistObservations,
      skillDevelopmentNotes,
      recommendations,
    } = req.body;

    if (!student) {
      return res.status(400).json({ message: 'Student is required.' });
    }
    const allowed = await canAccessStudent(req.user, student);
    if (!allowed) return res.status(403).json({ message: 'Access denied.' });

    const specialist =
      req.user.role === 'specialist'
        ? req.user.specialistProfile
        : req.body.specialist || null;

    const sessionFilter = { student };
    if (periodStart || periodEnd) {
      sessionFilter.sessionDate = {};
      if (periodStart) sessionFilter.sessionDate.$gte = new Date(periodStart);
      if (periodEnd) {
        const end = new Date(periodEnd);
        end.setHours(23, 59, 59, 999);
        sessionFilter.sessionDate.$lte = end;
      }
    }

    const [assessments, sessions] = await Promise.all([
      Assessment.find({ student, isDraft: { $ne: true } }).sort({ assessmentDate: 1, createdAt: 1 }),
      TrainingSession.find(sessionFilter),
    ]);

    const initialAssessment = assessments.length > 0 ? assessments[0] : null;
    const recentAssessment = assessments.length > 0 ? assessments[assessments.length - 1] : null;
    const comparison = computeComparison(initialAssessment, recentAssessment);
    const sessionMetrics = computeSessionMetrics(sessions);

    const reportId = await generateId('PRG', 'progressReport');
    const report = await ProgressReport.create({
      reportId,
      student,
      specialist: specialist || recentAssessment?.specialist || null,
      reportDate: new Date(),
      periodStart: periodStart || null,
      periodEnd: periodEnd || null,
      initialAssessment: initialAssessment?._id || null,
      recentAssessment: recentAssessment?._id || null,
      summaryMetrics: {
        totalSessionsRecorded: sessionMetrics.totalSessionsRecorded,
        completedOrPresentSessions: sessionMetrics.completedOrPresentSessions,
        absentSessions: sessionMetrics.absentSessions,
        partiallyCompletedSessions: sessionMetrics.partiallyCompletedSessions,
        attendanceRate: sessionMetrics.attendanceRate,
        skillsImprovedCount: comparison.improvedCount,
        totalComparableSkills: comparison.comparableCount,
      },
      specialistObservations: specialistObservations || '',
      skillDevelopmentNotes: skillDevelopmentNotes || '',
      recommendations: recommendations || '',
      createdBy: req.user._id,
    });

    await notifyStudentParents({
      studentId: student,
      type: 'progress_report',
      title: 'Updated Progress Report Available',
      message: `Progress report ${reportId} has been published with attendance (${sessionMetrics.attendanceRate ?? 'N/A'}%) and assessment comparison.`,
      link: '/parent/progress',
    });

    const populated = await ProgressReport.findById(report._id)
      .populate('student', 'studentId name')
      .populate('specialist', 'name specialization')
      .populate('initialAssessment', 'assessmentId assessmentDate')
      .populate('recentAssessment', 'assessmentId assessmentDate');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
