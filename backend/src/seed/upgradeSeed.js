// Non-destructive upgrade seed: adds 9-category functional templates, scoring config,
// missing specialist specializations, and specialist login accounts WITHOUT deleting existing records.
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const AssessmentTemplate = require('../models/AssessmentTemplate');
const Assessment = require('../models/Assessment');
const Specialist = require('../models/Specialist');
const User = require('../models/User');
const Counter = require('../models/Counter');
const { getScoringConfig, calculateScores, generateSpecialistRecommendations } = require('../utils/scoringUtils');
const generateId = require('../utils/generateId');

const UPGRADE_TEMPLATES = [
  {
    category: 'Communication skills',
    description: 'Functional communication and self-advocacy support needs.',
    order: 1,
    weight: 1.2,
    specialistMapping: 'Speech Therapist',
    questions: [
      'Can the student communicate their basic needs independently?',
      'Can the student understand simple spoken or visual instructions?',
      'Can the student request assistance when experiencing difficulty?',
      'Can the student communicate preferences and choices clearly?',
    ],
  },
  {
    category: 'Social interaction',
    description: 'Interpersonal engagement, turn-taking, and personal boundaries.',
    order: 2,
    weight: 1,
    specialistMapping: 'Special Educator',
    questions: [
      'Does the student participate comfortably in structured group activities?',
      'Can the student initiate or respond to everyday greetings?',
      'Can the student express personal boundaries appropriately?',
      'Can the student take turns during shared activities?',
    ],
  },
  {
    category: 'Daily living skills',
    description: 'Self-care, grooming, and everyday personal routines.',
    order: 3,
    weight: 1.2,
    specialistMapping: 'Occupational Therapist',
    questions: [
      'Can the student eat meals independently?',
      'Can the student dress and manage fasteners appropriately?',
      'Can the student complete personal hygiene routines (brushing, bathing, washing)?',
      'Can the student organize personal belongings in designated spaces?',
    ],
  },
  {
    category: 'Cognitive abilities',
    description: 'Attention, sequencing, time awareness, and practical problem-solving.',
    order: 4,
    weight: 1,
    specialistMapping: 'Special Educator',
    questions: [
      'Can the student follow a multi-step visual or written sequence?',
      'Can the student recognize common signs, labels, or functional text?',
      'Does the student demonstrate basic time awareness (morning, afternoon, schedule)?',
      'Can the student identify basic currency and manage simple mock transactions?',
    ],
  },
  {
    category: 'Motor skills',
    description: 'Fine motor precision, gross motor stamina, and coordination.',
    order: 5,
    weight: 1,
    specialistMapping: 'Physiotherapist',
    questions: [
      'Can the student perform fine motor tasks (gripping brush, threading, writing)?',
      'Does the student maintain steady balance and gross motor stamina during walking?',
      'Can the student coordinate hand-eye movements during craft or sports activities?',
      'Can the student handle everyday tools and objects safely?',
    ],
  },
  {
    category: 'Sensory support needs',
    description: 'Sensory comfort and environmental accommodation requirements.',
    order: 6,
    weight: 1,
    specialistMapping: 'Occupational Therapist',
    questions: [
      'How comfortably does the student manage typical environmental sounds?',
      'How comfortably does the student adapt to regular indoor/outdoor lighting?',
      'How comfortably does the student handle textures during daily or craft tasks?',
      'Can the student communicate when a sensory break or accommodation is needed?',
    ],
  },
  {
    category: 'Emotional regulation',
    description: 'Coping strategies, transition adaptability, and self-calming.',
    order: 7,
    weight: 1.1,
    specialistMapping: 'Psychologist',
    questions: [
      'Can the student manage changes or transitions between activities calmly?',
      'Can the student recognize and express frustration or discomfort safely?',
      'Does the student use preferred calming strategies when prompted?',
      'Can the student return to an activity after a short break?',
    ],
  },
  {
    category: 'Vocational abilities',
    description: 'Work readiness, craft skills, sorting, and task persistence.',
    order: 8,
    weight: 1,
    specialistMapping: 'Vocational Specialist',
    questions: [
      'Does the student show consistent interest in a creative or practical activity?',
      'Can the student sort objects or materials accurately by category?',
      'Can the student stay focused to complete an assigned task step?',
      'Can the student follow safety rules while using craft or work materials?',
    ],
  },
  {
    category: 'Independent living skills',
    description: 'Household chores, laundry, meal prep, and community readiness.',
    order: 9,
    weight: 1.1,
    specialistMapping: 'Occupational Therapist',
    questions: [
      'Can the student assist with or perform simple food/beverage preparation?',
      'Can the student sort, fold, or manage personal laundry tasks?',
      'Can the student maintain room cleanliness and simple household chores?',
      'Can the student follow basic home and community safety routines?',
    ],
  },
];

const EXTRA_SPECIALISTS = [
  {
    name: 'Dr. Ramesh Babu',
    specialization: 'Physiotherapist',
    qualification: 'MPT (Neurology)',
    experience: '10 years',
    phone: '9840100105',
    email: 'ramesh.pt@example.org',
    availableDays: ['Monday', 'Wednesday', 'Friday', 'Saturday'],
    availableTimings: '9:00 AM - 2:00 PM',
  },
  {
    name: 'Ms. Priya Venkatesh',
    specialization: 'Special Educator',
    qualification: 'M.Ed (Special Education)',
    experience: '9 years',
    phone: '9840100106',
    email: 'priya.se@example.org',
    availableDays: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
    availableTimings: '10:00 AM - 4:00 PM',
  },
  {
    name: 'Mr. Karthik Sundaram',
    specialization: 'Vocational Specialist',
    qualification: 'PG Diploma in Vocational Rehabilitation',
    experience: '8 years',
    phone: '9840100107',
    email: 'karthik.vs@example.org',
    availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    availableTimings: '9:30 AM - 4:30 PM',
  },
];

async function runUpgradeSeed() {
  await connectDB();
  await getScoringConfig();
  console.log('ScoringConfig verified.');

  // 1. Ensure 9 standardized interactive categories exist (without deleting legacy templates)
  for (const t of UPGRADE_TEMPLATES) {
    const existing = await AssessmentTemplate.findOne({
      category: { $regex: `^${t.category}$`, $options: 'i' },
    });
    if (!existing) {
      await AssessmentTemplate.create({
        category: t.category,
        description: t.description,
        order: t.order,
        weight: t.weight,
        specialistMapping: t.specialistMapping,
        questions: t.questions.map((text) => ({ text, isActive: true })),
        isActive: true,
      });
      console.log(`Added template category: ${t.category}`);
    } else {
      // Preserve existing questions, just add specialist mapping and weight if missing
      existing.specialistMapping = existing.specialistMapping || t.specialistMapping;
      existing.weight = existing.weight || t.weight;
      existing.order = t.order;
      // Add new questions if existing has fewer than 3
      const existingTexts = new Set(existing.questions.map((q) => q.text.toLowerCase()));
      for (const qText of t.questions) {
        if (!existingTexts.has(qText.toLowerCase()) && existing.questions.length < 4) {
          existing.questions.push({ text: qText, isActive: true });
        }
      }
      await existing.save();
    }
  }

  // 2. Ensure counter matches existing specialist count before inserting new ones
  const existingSpecs = await Specialist.find({});
  const maxDocNum = existingSpecs.reduce((max, s) => {
    const n = parseInt(String(s.doctorId || '').replace(/\D/g, ''), 10);
    return Number.isNaN(n) ? max : Math.max(max, n);
  }, 0);
  await Counter.findByIdAndUpdate('specialist', { $max: { seq: maxDocNum } }, { upsert: true });

  // 3. Ensure Physiotherapist, Special Educator & Vocational Specialist exist
  for (const spData of EXTRA_SPECIALISTS) {
    const exists = await Specialist.findOne({
      specialization: { $regex: `^${spData.specialization}$`, $options: 'i' },
    });
    if (!exists) {
      const doctorId = await generateId('DOC', 'specialist');
      await Specialist.create({ ...spData, doctorId, status: 'Active' });
      console.log(`Added specialist: ${spData.name} (${spData.specialization})`);
    }
  }

  // 4. Create independent login accounts for active specialists missing one (only when SEED_SPECIALIST_PASSWORD is provided)
  const specialistPassword = process.env.SEED_SPECIALIST_PASSWORD;
  const allSpecs = await Specialist.find({ status: 'Active' });
  for (const sp of allSpecs) {
    if (!sp.user && sp.email && specialistPassword) {
      const email = sp.email.toLowerCase().trim();
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({
          name: sp.name,
          email,
          password: specialistPassword,
          role: 'specialist',
          specialistProfile: sp._id,
          isActive: true,
        });
        console.log(`Created specialist login: ${email} (password from SEED_SPECIALIST_PASSWORD)`);
      }
      sp.user = user._id;
      await sp.save();
    }
  }

  // 5. Backfill categoryScores / overallScore / recommendations on existing completed assessments if missing
  const assessments = await Assessment.find({ isDraft: { $ne: true } });
  for (const a of assessments) {
    if (!a.categoryScores || a.categoryScores.length === 0 || a.overallScore === null) {
      const { categoryScores, overallScore } = await calculateScores(a.responses || []);
      const recommendations = await generateSpecialistRecommendations(categoryScores, a.student);
      a.categoryScores = categoryScores;
      a.overallScore = overallScore;
      a.recommendations = recommendations;
      await a.save();
      console.log(`Backfilled functional scores for assessment ${a.assessmentId}: ${overallScore}%`);
    }
  }

  console.log('Non-destructive upgrade seed complete.');
  await mongoose.disconnect();
}

if (require.main === module) {
  runUpgradeSeed().catch((err) => {
    console.error('Upgrade seed failed:', err);
    process.exit(1);
  });
}

module.exports = runUpgradeSeed;
