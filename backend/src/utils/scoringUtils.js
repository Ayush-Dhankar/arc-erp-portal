const ScoringConfig = require('../models/ScoringConfig');
const AssessmentTemplate = require('../models/AssessmentTemplate');
const Specialist = require('../models/Specialist');
const Student = require('../models/Student');

const DEFAULT_WEIGHTS = {
  Independently: 4,
  'With minimal assistance': 3,
  'With moderate assistance': 2,
  'With substantial assistance': 1,
  'Unable to perform currently': 0,
  Independent: 4,
  'Prompting required': 3,
  'Partial assistance': 2,
  'Full assistance': 1,
};

const DEFAULT_SPECIALIST_MAP = {
  'Communication skills': 'Speech Therapist',
  'Communication Skills': 'Speech Therapist',
  'Social interaction': 'Special Educator',
  'Social Skills': 'Special Educator',
  'Daily living skills': 'Occupational Therapist',
  'Daily Living Skills': 'Occupational Therapist',
  'Cognitive abilities': 'Special Educator',
  'Functional Academics': 'Special Educator',
  'Motor skills': 'Physiotherapist',
  'Motor Skills': 'Physiotherapist',
  'Sensory support needs': 'Occupational Therapist',
  'Sensory Support': 'Occupational Therapist',
  'Emotional regulation': 'Psychologist',
  'Vocational abilities': 'Vocational Specialist',
  'Vocational Skills': 'Vocational Specialist',
  'Independent living skills': 'Occupational Therapist',
};

async function getScoringConfig() {
  let config = await ScoringConfig.findOne({ key: 'default' });
  if (!config) {
    config = await ScoringConfig.create({ key: 'default' });
  }
  return config;
}

function classifySupportLevel(percentage, thresholds) {
  if (percentage === null || percentage === undefined) return 'Not assessed';
  const ind = thresholds?.independentMin ?? 85;
  const min = thresholds?.minimalMin ?? 65;
  const mod = thresholds?.moderateMin ?? 40;
  if (percentage >= ind) return 'Mostly Independent';
  if (percentage >= min) return 'Minimal Support Recommended';
  if (percentage >= mod) return 'Moderate Support Recommended';
  return 'Substantial Support Recommended';
}

async function calculateScores(responses = []) {
  const [config, templates] = await Promise.all([
    getScoringConfig(),
    AssessmentTemplate.find({}),
  ]);

  const weightsMap = {};
  for (const [k, v] of Object.entries(DEFAULT_WEIGHTS)) {
    weightsMap[k] = v;
  }
  if (config.optionWeights) {
    for (const [k, v] of config.optionWeights.entries()) {
      weightsMap[k] = Number(v);
    }
  }

  const maxOpt = Number(config.maxOptionScore) || 4;
  const templateMap = new Map();
  for (const t of templates) {
    templateMap.set(t.category.toLowerCase(), t);
  }

  const byCat = new Map();
  for (const r of responses) {
    const cat = r.category || 'General';
    if (!byCat.has(cat)) {
      const tmpl = templateMap.get(cat.toLowerCase());
      byCat.set(cat, {
        category: cat,
        score: 0,
        maxScore: 0,
        itemCount: 0,
        assessedCount: 0,
        weight: tmpl?.weight || 1,
        specialistMapping:
          tmpl?.specialistMapping ||
          DEFAULT_SPECIALIST_MAP[cat] ||
          'Special Educator',
      });
    }
    const bucket = byCat.get(cat);
    bucket.itemCount++;
    const w = weightsMap[r.rating];
    if (typeof w === 'number' && !Number.isNaN(w)) {
      bucket.score += w;
      bucket.maxScore += maxOpt;
      bucket.assessedCount++;
    }
  }

  const categoryScores = [];
  let weightedTotal = 0;
  let weightedMax = 0;

  for (const bucket of byCat.values()) {
    const percentage =
      bucket.maxScore > 0
        ? Math.round((bucket.score / bucket.maxScore) * 100)
        : null;
    if (percentage !== null) {
      weightedTotal += bucket.score * bucket.weight;
      weightedMax += bucket.maxScore * bucket.weight;
    }
    categoryScores.push({
      category: bucket.category,
      score: bucket.score,
      maxScore: bucket.maxScore,
      percentage,
      supportLevel: classifySupportLevel(percentage, config.supportThresholds),
      itemCount: bucket.itemCount,
      assessedCount: bucket.assessedCount,
      specialistMapping: bucket.specialistMapping,
    });
  }

  const overallScore =
    weightedMax > 0 ? Math.round((weightedTotal / weightedMax) * 100) : null;

  return {
    categoryScores,
    overallScore,
    config,
  };
}

async function generateSpecialistRecommendations(categoryScores = [], studentId = null) {
  const config = await getScoringConfig();
  const threshold = Number(config.recommendationThresholdPct) || 75;

  const [specialists, students] = await Promise.all([
    Specialist.find({ status: 'Active' }),
    Student.find({ status: 'Active' }).select('assignedSpecialists'),
  ]);

  // Compute active workload per specialist
  const workloadMap = new Map();
  for (const s of students) {
    for (const spId of s.assignedSpecialists || []) {
      const k = String(spId);
      workloadMap.set(k, (workloadMap.get(k) || 0) + 1);
    }
  }

  const studentAssignedSet = new Set();
  if (studentId) {
    const st = await Student.findById(studentId).select('assignedSpecialists');
    for (const spId of st?.assignedSpecialists || []) {
      studentAssignedSet.add(String(spId));
    }
  }

  // Group needy categories by mapped specialization
  const needed = categoryScores.filter(
    (c) => c.percentage !== null && c.percentage < threshold
  );
  // If all categories are strong, still offer top review specialist(s) for lowest category
  const candidates =
    needed.length > 0
      ? needed
      : [...categoryScores]
          .filter((c) => c.percentage !== null)
          .sort((a, b) => a.percentage - b.percentage)
          .slice(0, 1);

  const groupedBySpec = new Map();
  for (const c of candidates) {
    const spec =
      c.specialistMapping ||
      DEFAULT_SPECIALIST_MAP[c.category] ||
      'Special Educator';
    if (!groupedBySpec.has(spec)) {
      groupedBySpec.set(spec, []);
    }
    groupedBySpec.get(spec).push(c);
  }

  const recommendations = [];
  for (const [specName, cats] of groupedBySpec.entries()) {
    const catSummary = cats
      .map((c) => `${c.category} (${c.percentage}%)`)
      .join(', ');
    const avgPct = Math.round(
      cats.reduce((acc, c) => acc + c.percentage, 0) / cats.length
    );
    const reason =
      needed.length > 0
        ? `Functional support score indicates assistance needed in: ${catSummary}.`
        : `Routine professional review suggested for lowest category: ${catSummary}.`;

    const matchingSpecialists = specialists
      .filter((sp) =>
        sp.specialization.toLowerCase().includes(specName.toLowerCase()) ||
        specName.toLowerCase().includes(sp.specialization.toLowerCase())
      )
      .map((sp) => {
        const wl = workloadMap.get(String(sp._id)) || 0;
        const maxWl = sp.maxActiveStudents || 12;
        const availDays = (sp.availableDays || []).length;
        const capacityScore = Math.max(0, Math.round(((maxWl - wl) / maxWl) * 50));
        const availScore = Math.min(30, availDays * 5);
        const needScore = Math.round(((100 - avgPct) / 100) * 20);
        return {
          sp,
          wl,
          matchScore: Math.min(100, capacityScore + availScore + needScore),
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore);

    if (matchingSpecialists.length > 0) {
      const best = matchingSpecialists[0];
      recommendations.push({
        specialist: best.sp._id,
        specialization: best.sp.specialization,
        category: cats.map((c) => c.category).join(', '),
        reason,
        availabilitySummary: `${(best.sp.availableDays || []).join(', ') || 'On request'} ${best.sp.availableTimings ? `(${best.sp.availableTimings})` : ''}`.trim(),
        activeWorkload: best.wl,
        matchScore: best.matchScore,
        allocated: studentAssignedSet.has(String(best.sp._id)),
      });
    } else {
      recommendations.push({
        specialist: null,
        specialization: specName,
        category: cats.map((c) => c.category).join(', '),
        reason: `${reason} (No active ${specName} currently available in directory.)`,
        availabilitySummary: 'Unassigned — add specialist in directory',
        activeWorkload: 0,
        matchScore: 50,
        allocated: false,
      });
    }
  }

  return recommendations;
}

module.exports = {
  DEFAULT_WEIGHTS,
  DEFAULT_SPECIALIST_MAP,
  getScoringConfig,
  calculateScores,
  generateSpecialistRecommendations,
  classifySupportLevel,
};
