require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Counter = require('../models/Counter');
const User = require('../models/User');
const Student = require('../models/Student');
const Parent = require('../models/Parent');
const Specialist = require('../models/Specialist');
const Trainer = require('../models/Trainer');
const AssessmentTemplate = require('../models/AssessmentTemplate');
const Assessment = require('../models/Assessment');
const TrainingCategory = require('../models/TrainingCategory');
const TrainingMethod = require('../models/TrainingMethod');
const TrainingPlan = require('../models/TrainingPlan');
const Schedule = require('../models/Schedule');
const TrainingSession = require('../models/TrainingSession');
const ProgressReport = require('../models/ProgressReport');
const Appointment = require('../models/Appointment');
const HomeActivity = require('../models/HomeActivity');
const Feedback = require('../models/Feedback');

const INITIAL_TEMPLATES = [
  {
    category: 'Communication Skills',
    description: 'Functional communication and self-advocacy observations (proposed category, not an official diagnostic instrument).',
    order: 1,
    questions: [
      'Expressing basic needs',
      'Understanding instructions',
      'Requesting assistance',
      'Communicating preferences',
    ],
  },
  {
    category: 'Daily Living Skills',
    description: 'Everyday independent living routines.',
    order: 2,
    questions: [
      'Eating',
      'Dressing',
      'Personal hygiene',
      'Organizing personal belongings',
      'Performing daily activities',
    ],
  },
  {
    category: 'Motor Skills',
    description: 'Fine and gross motor coordination during activities.',
    order: 3,
    questions: [
      'Fine motor skills',
      'Gross motor skills',
      'Hand-eye coordination',
      'Handling objects',
    ],
  },
  {
    category: 'Social Skills',
    description: 'Group participation and personal boundary expression.',
    order: 4,
    questions: [
      'Participating in group activities',
      'Communicating with others',
      'Expressing personal boundaries',
    ],
  },
  {
    category: 'Functional Academics',
    description: 'Practical literacy, numeracy, money, and time awareness.',
    order: 5,
    questions: [
      'Reading',
      'Writing',
      'Basic mathematics',
      'Money handling',
      'Time awareness',
    ],
  },
  {
    category: 'Vocational Skills',
    description: 'Work habits, craft interests, and supported task completion.',
    order: 6,
    questions: [
      'Interests',
      'Painting skills',
      'Craft skills',
      'Sorting objects',
      'Task completion',
      'Ability to perform activities with support',
    ],
  },
  {
    category: 'Sensory Support',
    description: 'Sensory sensitivities and environmental accommodations.',
    order: 7,
    questions: [
      'Sound sensitivity',
      'Light sensitivity',
      'Touch preferences',
      'Required accommodations',
    ],
  },
];

const INITIAL_TRAINING_DATA = [
  {
    category: 'Daily Living Training',
    description: 'Practical independence skills for daily personal and home routines.',
    methods: [
      {
        name: 'Personal hygiene',
        durationMinutes: 45,
        objective: 'Build consistent personal grooming and hygiene routines.',
        requiredMaterials: 'Soap, towel, toothbrush, comb, visual routine chart',
        steps: [
          'Review visual hygiene checklist',
          'Wash face and hands thoroughly',
          'Brush teeth properly',
          'Dry with towel and groom hair',
          'Return items to designated shelf',
        ],
      },
      {
        name: 'Dressing',
        durationMinutes: 40,
        objective: 'Support independent clothing selection and dressing.',
        requiredMaterials: 'Appropriate clothing, dressing mirror',
        steps: ['Select weather-appropriate clothes', 'Identify front and back', 'Put on shirt/bottoms', 'Manage buttons or fasteners', 'Place used clothes in hamper'],
      },
      {
        name: 'Laundry',
        durationMinutes: 60,
        objective: 'Learn sorting, washing, drying, and folding clothes.',
        requiredMaterials: 'Laundry basket, detergent, drying rack',
        steps: ['Sort dark and light clothes', 'Measure detergent', 'Load and start cycle', 'Hang clothes to dry', 'Fold dry clothes neatly'],
      },
      {
        name: 'Room organization',
        durationMinutes: 45,
        objective: 'Maintain a tidy, structured personal living space.',
        requiredMaterials: 'Storage bins, labels, broom, duster',
        steps: ['Make the bed', 'Sort items into labeled bins', 'Wipe table surface', 'Sweep the floor', 'Check visual room checklist'],
      },
      {
        name: 'Food preparation',
        durationMinutes: 60,
        objective: 'Practice safe, simple meal and beverage preparation.',
        requiredMaterials: 'Utensils, bowls, dry ingredients, kitchen towel',
        steps: ['Wash hands and tie apron', 'Collect ingredients', 'Follow simple recipe steps', 'Serve food safely', 'Wash and dry utensils'],
      },
      {
        name: 'Household activities',
        durationMinutes: 50,
        objective: 'Participate in routine household upkeep tasks.',
        requiredMaterials: 'Dust cloth, watering can, broom, mop',
        steps: ['Review assigned chore list', 'Gather cleaning tools', 'Complete assigned chore', 'Inspect completion with trainer', 'Store tools properly'],
      },
    ],
  },
  {
    category: 'Vocational Training',
    description: 'Creative craft and vocational skill-building inspired by ARC Vellore practices.',
    methods: [
      {
        name: 'Pottery painting',
        durationMinutes: 60,
        objective: 'Develop hand-eye coordination, colour selection, and task completion through pottery painting.',
        requiredMaterials: 'Terracotta pots, acrylic paints, brushes, water cup, palette, apron',
        steps: [
          'Selecting colours',
          'Preparing materials',
          'Painting the pot',
          'Completing the activity',
          'Cleaning the workspace',
        ],
      },
      {
        name: 'Canvas painting',
        durationMinutes: 60,
        objective: 'Encourage visual expression and sustained focus on canvas artwork.',
        requiredMaterials: 'Canvas board, acrylic paints, brushes, easel, palette',
        steps: ['Select reference or theme', 'Set up canvas and paints', 'Sketch or base coat', 'Add colour details', 'Clean brushes and store canvas'],
      },
      {
        name: 'Jewellery making',
        durationMinutes: 60,
        objective: 'Strengthen fine motor control through beading and jewellery assembly.',
        requiredMaterials: 'Beads, elastic/wire thread, clasps, sorting tray',
        steps: ['Choose bead colours and pattern', 'Sort beads into tray', 'Thread beads carefully', 'Secure knot or clasp', 'Pack finished piece'],
      },
      {
        name: 'Wooden crafts',
        durationMinutes: 60,
        objective: 'Practice sanding, assembly, and decorating wooden craft items.',
        requiredMaterials: 'Pre-cut wooden shapes, sandpaper, wood glue, paints',
        steps: ['Inspect wooden pieces', 'Light sanding of edges', 'Apply paint or finish', 'Allow drying time', 'Clean workbench'],
      },
      {
        name: 'Jute bag making',
        durationMinutes: 60,
        objective: 'Build sequential craft skills in assembling and decorating jute bags.',
        requiredMaterials: 'Pre-cut jute panels, stencils, fabric paint, handles, glue',
        steps: ['Prepare jute panels', 'Stencil or draw design', 'Paint decorative motif', 'Attach handles', 'Inspect and neatly fold'],
      },
      {
        name: 'Handicrafts',
        durationMinutes: 60,
        objective: 'Explore varied paper, cloth, and eco-friendly craft production.',
        requiredMaterials: 'Chart paper, eco-materials, scissors, glue, ribbons',
        steps: ['Review sample item', 'Organize craft tools', 'Assemble components', 'Finish decorative detail', 'Clear materials'],
      },
    ],
  },
  {
    category: 'Communication Training',
    description: 'Functional, visual, and verbal communication strategies.',
    methods: [
      {
        name: 'Expressing needs',
        durationMinutes: 45,
        objective: 'Support clear communication of basic comfort, food, and rest needs.',
        requiredMaterials: 'Need cards, communication board',
        steps: ['Identify current need', 'Select cue card or verbal phrase', 'Gain listener attention', 'Express need clearly', 'Acknowledge response'],
      },
      {
        name: 'Functional communication',
        durationMinutes: 45,
        objective: 'Practice practical everyday greetings, answers, and requests.',
        requiredMaterials: 'Scenario flashcards, notebook',
        steps: ['Listen to prompt', 'Respond using preferred modality', 'Practice greeting/farewell', 'Role-play daily interaction', 'Reflect on session'],
      },
      {
        name: 'Visual communication',
        durationMinutes: 45,
        objective: 'Use picture schedules and visual cues for clarity and autonomy.',
        requiredMaterials: 'PECS/visual cards, Velcro board',
        steps: ['Review visual schedule board', 'Match icon to activity', 'Sequence upcoming tasks', 'Use break/help cards', 'Update completed tasks'],
      },
      {
        name: 'Requesting assistance',
        durationMinutes: 30,
        objective: 'Encourage proactively asking for help when tasks feel difficult.',
        requiredMaterials: 'Help card, practice task items',
        steps: ['Notice a difficulty or barrier', 'Pause calmly', 'Use help card or phrase', 'Wait for trainer support', 'Continue task with guidance'],
      },
    ],
  },
  {
    category: 'Physical Activities',
    description: 'Movement, fitness, and outdoor physical routines.',
    methods: [
      {
        name: 'Walking',
        durationMinutes: 40,
        objective: 'Build daily stamina and outdoor walking routine.',
        requiredMaterials: 'Walking shoes, water bottle',
        steps: ['Warm-up stretches', 'Follow safe walking route', 'Maintain comfortable pace', 'Hydration break', 'Cool-down stretches'],
      },
      {
        name: 'Cycling',
        durationMinutes: 45,
        objective: 'Develop balance, coordination, and cardiovascular fitness.',
        requiredMaterials: 'Bicycle/stationary bike, helmet, water bottle',
        steps: ['Safety check and helmet', 'Warm-up mounting', 'Guided cycling interval', 'Slow down and dismount', 'Hydration and rest'],
      },
      {
        name: 'Exercise',
        durationMinutes: 45,
        objective: 'Follow structured stretching and mobility exercises.',
        requiredMaterials: 'Exercise mat, visual exercise cards',
        steps: ['Warm-up breathing', 'Upper body stretches', 'Light strength exercises', 'Balance practice', 'Cool-down relaxation'],
      },
      {
        name: 'Sports',
        durationMinutes: 60,
        objective: 'Encourage active recreation and turn-taking in gentle sports.',
        requiredMaterials: 'Soft ball, cones, shuttlecock/rackets',
        steps: ['Review simple game rules', 'Warm-up toss/movement', 'Participate in guided drill', 'Turn-taking rally', 'Cool-down and tidy gear'],
      },
    ],
  },
  {
    category: 'Social and Recreational Activities',
    description: 'Structured peer interaction, art, music, and leisure.',
    methods: [
      {
        name: 'Group activities',
        durationMinutes: 45,
        objective: 'Practice turn-taking, shared attention, and personal boundaries.',
        requiredMaterials: 'Board games, group prompt cards',
        steps: ['Greet group members', 'Follow activity sequence', 'Take turns patiently', 'Respect personal space', 'Wrap up and thank group'],
      },
      {
        name: 'Art activities',
        durationMinutes: 60,
        objective: 'Relaxing creative expression through drawing and colour.',
        requiredMaterials: 'Drawing sheets, crayons, markers, watercolours',
        steps: ['Choose art supplies', 'Explore creative theme', 'Work at own pace', 'Share artwork if willing', 'Clean up desk'],
      },
      {
        name: 'Music activities',
        durationMinutes: 45,
        objective: 'Engage rhythm, listening, and calm expression through music.',
        requiredMaterials: 'Keyboard/percussion instruments, audio player',
        steps: ['Listen to welcome rhythm', 'Clap or tap along', 'Explore simple instrument', 'Group song participation', 'Quiet closing track'],
      },
      {
        name: 'Recreational activities',
        durationMinutes: 60,
        objective: 'Support healthy leisure choices and relaxation.',
        requiredMaterials: 'Puzzles, indoor games, storybooks',
        steps: ['Choose leisure option', 'Set up activity corner', 'Engage independently or with peer', 'Signal break if needed', 'Store game neatly'],
      },
    ],
  },
  {
    category: 'Functional Academic Training',
    description: 'Everyday reading, writing, numeracy, and money skills.',
    methods: [
      {
        name: 'Reading',
        durationMinutes: 45,
        objective: 'Strengthen recognition of functional signs, lists, and short texts.',
        requiredMaterials: 'Flashcards, signage book, reading worksheets',
        steps: ['Read common safety signs', 'Match words to pictures', 'Read short sentence aloud/silently', 'Answer simple check prompt', 'Log completed sheet'],
      },
      {
        name: 'Writing',
        durationMinutes: 45,
        objective: 'Practice writing name, basic notes, and daily lists.',
        requiredMaterials: 'Ruled notebook, pen/pencil, grip aid if needed',
        steps: ['Hold writing tool comfortably', 'Write name and date', 'Copy short functional list', 'Review legibility', 'Store notebook'],
      },
      {
        name: 'Basic mathematics',
        durationMinutes: 45,
        objective: 'Apply counting, addition, subtraction, and sorting in daily tasks.',
        requiredMaterials: 'Counters, number cards, worksheets',
        steps: ['Count real objects', 'Group items by quantity', 'Solve simple everyday sum', 'Check answer with trainer', 'Store materials'],
      },
      {
        name: 'Money handling',
        durationMinutes: 45,
        objective: 'Identify currency notes/coins and practice simple mock purchases.',
        requiredMaterials: 'Sample currency notes/coins, price tags, mock shop items',
        steps: ['Identify currency denominations', 'Match price tag to amount', 'Practice paying exact amount', 'Check simple change', 'Put money safely in wallet'],
      },
    ],
  },
];

async function setCounter(key, seq) {
  await Counter.findByIdAndUpdate(key, { seq }, { upsert: true, new: true });
}

async function seedDatabase() {
  const shouldReset = process.argv.includes('--reset');

  await connectDB();

  const existingAdmin = await User.findOne({ email: 'admin@arcerp.org' });
  if (existingAdmin && !shouldReset) {
    console.log('Database already appears seeded. Run with --reset to clear and re-seed.');
    await mongoose.disconnect();
    return;
  }

  if (shouldReset) {
    console.log('Clearing existing collections before re-seeding...');
    await Promise.all([
      Counter.deleteMany({}),
      User.deleteMany({}),
      Student.deleteMany({}),
      Parent.deleteMany({}),
      Specialist.deleteMany({}),
      Trainer.deleteMany({}),
      AssessmentTemplate.deleteMany({}),
      Assessment.deleteMany({}),
      TrainingCategory.deleteMany({}),
      TrainingMethod.deleteMany({}),
      TrainingPlan.deleteMany({}),
      Schedule.deleteMany({}),
      TrainingSession.deleteMany({}),
      ProgressReport.deleteMany({}),
      Appointment.deleteMany({}),
      HomeActivity.deleteMany({}),
      Feedback.deleteMany({}),
    ]);
  }

  // 1. Admin account
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@arcerp.org';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const parentPassword = process.env.SEED_PARENT_PASSWORD;
  if (!adminPassword || !parentPassword) {
    throw new Error('Set SEED_ADMIN_PASSWORD and SEED_PARENT_PASSWORD env vars before running seed.');
  }

  const adminUser = await User.create({
    name: 'ERP Administrator',
    email: adminEmail,
    password: adminPassword,
    role: 'admin',
    isActive: true,
  });

  // 2. Assessment templates
  await AssessmentTemplate.insertMany(
    INITIAL_TEMPLATES.map((t) => ({
      category: t.category,
      description: t.description,
      order: t.order,
      questions: t.questions.map((q) => ({ text: q, isActive: true })),
      isActive: true,
    }))
  );

  // 3. Specialists
  const specialists = await Specialist.insertMany([
    {
      doctorId: 'DOC-001',
      name: 'Dr. Kavitha Ramanathan',
      specialization: 'Psychiatrist',
      qualification: 'MBBS, MD (Psychiatry)',
      experience: '14 years',
      phone: '9840100101',
      email: 'kavitha.r@example.org',
      availableDays: ['Monday', 'Wednesday', 'Friday'],
      availableTimings: '9:30 AM - 1:30 PM',
      status: 'Active',
    },
    {
      doctorId: 'DOC-002',
      name: 'Ms. Meera Subramanian',
      specialization: 'Occupational Therapist',
      qualification: 'MOT (Neurosciences)',
      experience: '9 years',
      phone: '9840100102',
      email: 'meera.ot@example.org',
      availableDays: ['Tuesday', 'Thursday', 'Saturday'],
      availableTimings: '10:00 AM - 4:00 PM',
      status: 'Active',
    },
    {
      doctorId: 'DOC-003',
      name: 'Mr. Prakash Nair',
      specialization: 'Speech Therapist',
      qualification: 'MASLP',
      experience: '11 years',
      phone: '9840100103',
      email: 'prakash.st@example.org',
      availableDays: ['Monday', 'Tuesday', 'Thursday'],
      availableTimings: '10:00 AM - 3:00 PM',
      status: 'Active',
    },
    {
      doctorId: 'DOC-004',
      name: 'Dr. Anitha George',
      specialization: 'Psychologist',
      qualification: 'M.Phil Clinical Psychology',
      experience: '8 years',
      phone: '9840100104',
      email: 'anitha.psy@example.org',
      availableDays: ['Wednesday', 'Friday'],
      availableTimings: '11:00 AM - 5:00 PM',
      status: 'Active',
    },
  ]);
  await setCounter('specialist', specialists.length);

  // 4. Trainers
  const trainers = await Trainer.insertMany([
    {
      trainerId: 'TRN-001',
      name: 'Mr. Senthil Kumar',
      qualification: 'B.Ed (Special Education)',
      experience: '7 years',
      trainingSpecialization: 'Daily Living & Communication Training',
      phone: '9840200201',
      email: 'senthil@example.org',
      availability: 'Mon-Sat, 8:30 AM - 4:30 PM',
      availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      status: 'Active',
    },
    {
      trainerId: 'TRN-002',
      name: 'Ms. Divya Krishnan',
      qualification: 'Diploma in Vocational Crafts',
      experience: '6 years',
      trainingSpecialization: 'Pottery, Canvas Painting & Handicrafts',
      phone: '9840200202',
      email: 'divya@example.org',
      availability: 'Mon-Fri, 9:00 AM - 4:00 PM',
      availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      status: 'Active',
    },
    {
      trainerId: 'TRN-003',
      name: 'Mr. Manoj Joseph',
      qualification: 'B.P.Ed',
      experience: '5 years',
      trainingSpecialization: 'Physical Activities & Sports',
      phone: '9840200203',
      email: 'manoj@example.org',
      availability: 'Mon-Sat, 7:00 AM - 3:30 PM',
      availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      status: 'Active',
    },
  ]);
  await setCounter('trainer', trainers.length);

  // 5. Training categories & methods
  const methodsByName = {};
  let tmCount = 0;
  for (const catData of INITIAL_TRAINING_DATA) {
    const category = await TrainingCategory.create({
      name: catData.category,
      description: catData.description,
      status: 'Active',
    });

    for (const m of catData.methods) {
      tmCount++;
      const suitableTrainer =
        catData.category === 'Vocational Training'
          ? trainers[1]._id
          : catData.category === 'Physical Activities'
          ? trainers[2]._id
          : trainers[0]._id;

      const createdMethod = await TrainingMethod.create({
        trainingId: `TM-${String(tmCount).padStart(3, '0')}`,
        name: m.name,
        category: category._id,
        description: `${m.name} under ${catData.category}.`,
        objective: m.objective,
        durationMinutes: m.durationMinutes,
        requiredMaterials: m.requiredMaterials,
        trainingSteps: m.steps,
        suitableTrainer,
        status: 'Active',
      });
      methodsByName[m.name] = createdMethod;
    }
  }
  await setCounter('trainingMethod', tmCount);

  // 6. Fictional Students (adults aged 18+)
  const studentA = await Student.create({
    studentId: 'STU-001',
    name: 'Arjun Menon',
    dateOfBirth: new Date('2003-04-12'),
    age: 23,
    gender: 'Male',
    contactDetails: {
      phone: '9840300301',
      email: '',
      address: '14 Gandhi Road, Vellore, Tamil Nadu',
      emergencyContactName: 'Rajesh Menon',
      emergencyContactPhone: '9840300301',
    },
    admissionDate: new Date('2025-08-10'),
    existingMedicalDiagnosis: 'Autism Spectrum Condition (Level 2 support needs)',
    medicalHistory: 'No known drug allergies. Prefers calm transition warnings.',
    previousTrainingHistory: 'Attended basic special school art club until age 18.',
    interestsAndAbilities: 'Enjoys pottery painting, bright colour mixing, and evening walks.',
    supportRequirements: 'Visual routine charts, quiet workspace, verbal prompts for new tasks.',
    assignedSpecialists: [specialists[0]._id, specialists[1]._id, specialists[2]._id],
    assignedTrainers: [trainers[0]._id, trainers[1]._id, trainers[2]._id],
    status: 'Active',
  });

  const studentB = await Student.create({
    studentId: 'STU-002',
    name: 'Lakshmi Narayanan',
    dateOfBirth: new Date('2001-11-20'),
    age: 25,
    gender: 'Female',
    contactDetails: {
      phone: '9840300302',
      email: '',
      address: '28 Katpadi Main Road, Vellore, Tamil Nadu',
      emergencyContactName: 'Sudha Narayanan',
      emergencyContactPhone: '9840300302',
    },
    admissionDate: new Date('2025-10-05'),
    existingMedicalDiagnosis: 'Autism Spectrum Condition (Level 1-2 support needs)',
    medicalHistory: 'Sensitive to sudden loud noises. Wears noise-dampening headphones when needed.',
    previousTrainingHistory: 'Completed home-based kitchen helper routines.',
    interestsAndAbilities: 'Interested in jewellery making, music listening, and simple baking.',
    supportRequirements: 'Low-noise environment and step-by-step written checklist.',
    assignedSpecialists: [specialists[1]._id, specialists[3]._id],
    assignedTrainers: [trainers[0]._id, trainers[1]._id],
    status: 'Active',
  });
  await setCounter('student', 2);

  // 7. Fictional Parents with recorded consent & login credentials
  const parentA = await Parent.create({
    parentId: 'PAR-001',
    name: 'Rajesh Menon',
    email: 'parent.arjun@example.org',
    phone: '9840300301',
    relationship: 'Father',
    address: '14 Gandhi Road, Vellore, Tamil Nadu',
    linkedStudents: [studentA._id],
    authorizationDetails: 'Signed adult care & guardian information-sharing consent form #C-2025-014.',
    consentRecorded: true,
    consentDate: new Date('2025-08-10'),
    status: 'Active',
  });

  const parentUserA = await User.create({
    name: parentA.name,
    email: parentA.email,
    password: parentPassword,
    role: 'parent',
    parentProfile: parentA._id,
    isActive: true,
  });
  parentA.user = parentUserA._id;
  await parentA.save();

  const parentB = await Parent.create({
    parentId: 'PAR-002',
    name: 'Sudha Narayanan',
    email: 'parent.lakshmi@example.org',
    phone: '9840300302',
    relationship: 'Mother',
    address: '28 Katpadi Main Road, Vellore, Tamil Nadu',
    linkedStudents: [studentB._id],
    authorizationDetails: 'Signed adult student consent form #C-2025-029.',
    consentRecorded: true,
    consentDate: new Date('2025-10-05'),
    status: 'Active',
  });

  const parentUserB = await User.create({
    name: parentB.name,
    email: parentB.email,
    password: parentPassword,
    role: 'parent',
    parentProfile: parentB._id,
    isActive: true,
  });
  parentB.user = parentUserB._id;
  await parentB.save();

  await setCounter('parent', 2);

  studentA.parents = [parentA._id];
  await studentA.save();
  studentB.parents = [parentB._id];
  await studentB.save();

  // 8. Assessments (Initial + Reassessment for Arjun, Pending for Lakshmi)
  const buildResponses = (overrideMap = {}) => {
    const res = [];
    for (const t of INITIAL_TEMPLATES) {
      for (const q of t.questions) {
        res.push({
          category: t.category,
          question: q,
          rating: overrideMap[q] || 'Prompting required',
          notes: '',
        });
      }
    }
    return res;
  };

  const assessmentA1 = await Assessment.create({
    assessmentId: 'ASM-001',
    student: studentA._id,
    assessmentType: 'Initial',
    assessmentDate: new Date('2025-08-20'),
    specialist: specialists[1]._id,
    responses: buildResponses({
      'Expressing basic needs': 'Prompting required',
      'Understanding instructions': 'Partial assistance',
      'Requesting assistance': 'Full assistance',
      'Communicating preferences': 'Prompting required',
      Eating: 'Independent',
      Dressing: 'Partial assistance',
      'Personal hygiene': 'Partial assistance',
      'Organizing personal belongings': 'Full assistance',
      'Performing daily activities': 'Partial assistance',
      'Fine motor skills': 'Prompting required',
      'Gross motor skills': 'Independent',
      'Hand-eye coordination': 'Prompting required',
      'Handling objects': 'Independent',
      'Participating in group activities': 'Partial assistance',
      'Communicating with others': 'Full assistance',
      'Expressing personal boundaries': 'Not assessed',
      Reading: 'Prompting required',
      Writing: 'Partial assistance',
      'Basic mathematics': 'Partial assistance',
      'Money handling': 'Full assistance',
      'Time awareness': 'Partial assistance',
      Interests: 'Independent',
      'Painting skills': 'Prompting required',
      'Craft skills': 'Partial assistance',
      'Sorting objects': 'Independent',
      'Task completion': 'Partial assistance',
      'Ability to perform activities with support': 'Independent',
      'Sound sensitivity': 'Partial assistance',
      'Light sensitivity': 'Independent',
      'Touch preferences': 'Not assessed',
      'Required accommodations': 'Not applicable',
    }),
    observations: 'Arjun engages enthusiastically with visual tasks and painting. Requires structured prompting for personal hygiene sequence and requesting assistance.',
    strengths: 'Strong interest in painting, good gross motor stamina, responds well to visual checklists.',
    areasRequiringSupport: 'Personal hygiene sequencing, requesting assistance proactively, money handling awareness.',
    recommendedTrainingMethods: [
      methodsByName['Personal hygiene']._id,
      methodsByName['Pottery painting']._id,
      methodsByName['Requesting assistance']._id,
      methodsByName['Walking']._id,
    ],
    nextAssessmentDate: new Date('2026-02-20'),
    status: 'Completed',
    createdBy: adminUser._id,
  });

  const assessmentA2 = await Assessment.create({
    assessmentId: 'ASM-002',
    student: studentA._id,
    assessmentType: 'Reassessment',
    assessmentDate: new Date('2026-12-10'),
    specialist: specialists[1]._id,
    responses: buildResponses({
      'Expressing basic needs': 'Independent',
      'Understanding instructions': 'Prompting required',
      'Requesting assistance': 'Prompting required',
      'Communicating preferences': 'Independent',
      Eating: 'Independent',
      Dressing: 'Prompting required',
      'Personal hygiene': 'Prompting required',
      'Organizing personal belongings': 'Partial assistance',
      'Performing daily activities': 'Prompting required',
      'Fine motor skills': 'Independent',
      'Gross motor skills': 'Independent',
      'Hand-eye coordination': 'Independent',
      'Handling objects': 'Independent',
      'Participating in group activities': 'Prompting required',
      'Communicating with others': 'Partial assistance',
      'Expressing personal boundaries': 'Prompting required',
      Reading: 'Prompting required',
      Writing: 'Partial assistance',
      'Basic mathematics': 'Prompting required',
      'Money handling': 'Partial assistance',
      'Time awareness': 'Prompting required',
      Interests: 'Independent',
      'Painting skills': 'Independent',
      'Craft skills': 'Prompting required',
      'Sorting objects': 'Independent',
      'Task completion': 'Prompting required',
      'Ability to perform activities with support': 'Independent',
      'Sound sensitivity': 'Prompting required',
      'Light sensitivity': 'Independent',
      'Touch preferences': 'Not assessed',
      'Required accommodations': 'Not applicable',
    }),
    observations: 'Follow-up review indicates Arjun now completes pottery painting steps with minimal prompting and uses his help card more consistently.',
    strengths: 'Independent colour selection and painting brush control; consistent attendance in morning routines.',
    areasRequiringSupport: 'Continuing support with organizing personal items and handling mock currency.',
    recommendedTrainingMethods: [
      methodsByName['Personal hygiene']._id,
      methodsByName['Pottery painting']._id,
      methodsByName['Expressing needs']._id,
      methodsByName['Money handling']._id,
    ],
    nextAssessmentDate: new Date('2027-06-10'),
    status: 'Completed',
    createdBy: adminUser._id,
  });

  await Assessment.create({
    assessmentId: 'ASM-003',
    student: studentB._id,
    assessmentType: 'Initial',
    assessmentDate: new Date('2026-12-27'),
    specialist: specialists[3]._id,
    responses: buildResponses({
      'Sound sensitivity': 'Full assistance',
      'Painting skills': 'Prompting required',
    }),
    observations: 'Initial observation scheduled to finalize vocational preferences.',
    strengths: 'Calm focus with bead sorting.',
    areasRequiringSupport: 'Acoustic sensory accommodations.',
    recommendedTrainingMethods: [methodsByName['Jewellery making']._id],
    nextAssessmentDate: new Date('2027-01-15'),
    status: 'Pending',
    createdBy: adminUser._id,
  });
  await setCounter('assessment', 3);

  // 9. Training Plans
  const planA = await TrainingPlan.create({
    planId: 'ITP-001',
    student: studentA._id,
    assessment: assessmentA2._id,
    specialist: specialists[1]._id,
    primaryTrainer: trainers[0]._id,
    title: 'Arjun — Daily Living & Vocational Support Plan',
    objectives: 'Build greater comfort with morning hygiene routines, continue pottery painting craft skills, and reinforce visual communication.',
    frequency: 'Monday to Friday',
    sessionDurationMinutes: 60,
    startDate: new Date('2026-12-12'),
    reviewDate: new Date('2027-03-12'),
    specialInstructions: 'Provide visual checklist before starting each session. Keep workspace uncluttered.',
    methods: [
      {
        trainingMethod: methodsByName['Personal hygiene']._id,
        trainer: trainers[0]._id,
        objective: 'Follow 5-step visual hygiene routine.',
        frequency: 'Daily (Mon-Fri)',
        sessionDurationMinutes: 45,
        specialInstructions: 'Use laminated checklist near sink.',
      },
      {
        trainingMethod: methodsByName['Requesting assistance']._id,
        trainer: trainers[0]._id,
        objective: 'Use help card when encountering a new step.',
        frequency: 'Mon, Wed, Fri',
        sessionDurationMinutes: 45,
        specialInstructions: 'Allow extra wait time after giving prompt.',
      },
      {
        trainingMethod: methodsByName['Pottery painting']._id,
        trainer: trainers[1]._id,
        objective: 'Independently select colours and paint terracotta pots.',
        frequency: 'Mon, Tue, Thu, Fri',
        sessionDurationMinutes: 60,
        specialInstructions: 'Offer apron and quiet corner table.',
      },
      {
        trainingMethod: methodsByName['Walking']._id,
        trainer: trainers[2]._id,
        objective: 'Complete guided 30-40 minute outdoor walking session.',
        frequency: 'Mon, Wed, Fri',
        sessionDurationMinutes: 45,
        specialInstructions: 'Include hydration break halfway.',
      },
    ],
    status: 'Active',
    createdBy: adminUser._id,
  });

  await TrainingPlan.create({
    planId: 'ITP-002',
    student: studentB._id,
    specialist: specialists[1]._id,
    primaryTrainer: trainers[1]._id,
    title: 'Lakshmi — Vocational & Sensory-Friendly Plan',
    objectives: 'Introduce jewellery making and structured music breaks in a quiet setting.',
    frequency: 'Mon, Wed, Fri',
    sessionDurationMinutes: 60,
    startDate: new Date('2026-12-01'),
    reviewDate: new Date('2027-03-01'),
    specialInstructions: 'Keep headphones available during group transitions.',
    methods: [
      {
        trainingMethod: methodsByName['Jewellery making']._id,
        trainer: trainers[1]._id,
        objective: 'Thread simple 3-colour bead patterns.',
        frequency: 'Mon, Wed, Fri',
        sessionDurationMinutes: 60,
        specialInstructions: 'Provide high-contrast sorting tray.',
      },
      {
        trainingMethod: methodsByName['Music activities']._id,
        trainer: trainers[0]._id,
        objective: 'Participate in low-volume rhythm sessions.',
        frequency: 'Tue, Thu',
        sessionDurationMinutes: 45,
        specialInstructions: 'Keep volume moderate.',
      },
    ],
    status: 'Active',
    createdBy: adminUser._id,
  });
  await setCounter('trainingPlan', 2);

  // 10. Schedules (conflict-free!)
  const schedules = await Schedule.insertMany([
    {
      sessionType: 'Individual',
      students: [studentA._id],
      trainingMethod: methodsByName['Personal hygiene']._id,
      trainer: trainers[0]._id,
      trainingPlan: planA._id,
      isRecurring: true,
      recurringDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      startTime: '09:00',
      endTime: '09:45',
      notes: 'Morning visual checklist routine.',
      status: 'Scheduled',
    },
    {
      sessionType: 'Individual',
      students: [studentA._id],
      trainingMethod: methodsByName['Requesting assistance']._id,
      trainer: trainers[0]._id,
      trainingPlan: planA._id,
      isRecurring: true,
      recurringDays: ['Monday', 'Wednesday', 'Friday'],
      startTime: '10:00',
      endTime: '10:45',
      notes: 'Practice functional communication and help card.',
      status: 'Scheduled',
    },
    {
      sessionType: 'Individual',
      students: [studentA._id],
      trainingMethod: methodsByName['Pottery painting']._id,
      trainer: trainers[1]._id,
      trainingPlan: planA._id,
      isRecurring: true,
      recurringDays: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
      startTime: '11:00',
      endTime: '12:00',
      notes: 'Art studio corner table.',
      status: 'Scheduled',
    },
    {
      sessionType: 'Individual',
      students: [studentA._id],
      trainingMethod: methodsByName['Walking']._id,
      trainer: trainers[2]._id,
      trainingPlan: planA._id,
      isRecurring: true,
      recurringDays: ['Monday', 'Wednesday', 'Friday'],
      startTime: '14:00',
      endTime: '14:45',
      notes: 'Campus garden path.',
      status: 'Scheduled',
    },
    {
      sessionType: 'Individual',
      students: [studentB._id],
      trainingMethod: methodsByName['Jewellery making']._id,
      trainer: trainers[1]._id,
      isRecurring: true,
      recurringDays: ['Monday', 'Wednesday', 'Friday'],
      startTime: '14:00',
      endTime: '15:00',
      notes: 'Quiet craft table.',
      status: 'Scheduled',
    },
  ]);

  // 11. Training Sessions (with step-by-step records for pottery painting)
  const today = new Date();
  const daysAgo = (n) => new Date(today.getTime() - n * 24 * 60 * 60 * 1000);

  await TrainingSession.insertMany([
    {
      student: studentA._id,
      trainingMethod: methodsByName['Pottery painting']._id,
      trainer: trainers[1]._id,
      schedule: schedules[2]._id,
      sessionDate: daysAgo(5),
      attendanceStatus: 'Completed',
      activitiesPerformed: 'Base-coated two medium terracotta pots in blue and yellow.',
      assistanceRequired: 'Prompting required',
      stepRecords: [
        { stepName: 'Selecting colours', supportLevel: 'Independent', notes: 'Chose blue and yellow.' },
        { stepName: 'Preparing materials', supportLevel: 'Independent', notes: 'Placed brush and water cup.' },
        { stepName: 'Painting the pot', supportLevel: 'Prompting required', notes: 'Gentle verbal cue for edges.' },
        { stepName: 'Completing the activity', supportLevel: 'Prompting required', notes: '' },
        { stepName: 'Cleaning the workspace', supportLevel: 'Partial assistance', notes: 'Helped rinse water cup.' },
      ],
      performanceObservations: 'Maintained calm focus for 50 minutes.',
      achievements: 'Selected colours and set up tray independently.',
      difficulties: 'Needed brief reminder to rinse brushes thoroughly.',
      additionalRemarks: 'Ready to try simple dot patterns next week.',
      recordedBy: adminUser._id,
    },
    {
      student: studentA._id,
      trainingMethod: methodsByName['Personal hygiene']._id,
      trainer: trainers[0]._id,
      schedule: schedules[0]._id,
      sessionDate: daysAgo(3),
      attendanceStatus: 'Present',
      activitiesPerformed: 'Completed morning face wash, tooth brushing, and grooming checklist.',
      assistanceRequired: 'Prompting required',
      stepRecords: [
        { stepName: 'Review visual hygiene checklist', supportLevel: 'Independent', notes: '' },
        { stepName: 'Wash face and hands thoroughly', supportLevel: 'Independent', notes: '' },
        { stepName: 'Brush teeth properly', supportLevel: 'Prompting required', notes: '2-minute sand timer used.' },
        { stepName: 'Dry with towel and groom hair', supportLevel: 'Partial assistance', notes: '' },
        { stepName: 'Return items to designated shelf', supportLevel: 'Independent', notes: '' },
      ],
      performanceObservations: 'Followed timer cue well.',
      achievements: 'Returned towel and toothbrush without reminder.',
      difficulties: '',
      recordedBy: adminUser._id,
    },
    {
      student: studentA._id,
      trainingMethod: methodsByName['Walking']._id,
      trainer: trainers[2]._id,
      schedule: schedules[3]._id,
      sessionDate: daysAgo(2),
      attendanceStatus: 'Completed',
      activitiesPerformed: '35-minute campus walk with hydration pause.',
      assistanceRequired: 'Independent',
      performanceObservations: 'Good pace and positive mood.',
      achievements: 'Greeted trainer voluntarily before walk.',
      recordedBy: adminUser._id,
    },
    {
      student: studentA._id,
      trainingMethod: methodsByName['Requesting assistance']._id,
      trainer: trainers[0]._id,
      schedule: schedules[1]._id,
      sessionDate: daysAgo(1),
      attendanceStatus: 'Partially completed',
      activitiesPerformed: 'Practiced help card exchange during tabletop sorting.',
      assistanceRequired: 'Partial assistance',
      performanceObservations: 'Slightly tired after midday transition.',
      difficulties: 'Needed gentle encouragement to initiate help card.',
      recordedBy: adminUser._id,
    },
    {
      student: studentB._id,
      trainingMethod: methodsByName['Jewellery making']._id,
      trainer: trainers[1]._id,
      schedule: schedules[4]._id,
      sessionDate: daysAgo(1),
      attendanceStatus: 'Completed',
      activitiesPerformed: 'Threaded two beaded bracelets using alternating colour pattern.',
      assistanceRequired: 'Prompting required',
      performanceObservations: 'Strong fine-motor precision in quiet setting.',
      achievements: 'Completed two pieces calmly.',
      recordedBy: adminUser._id,
    },
  ]);

  // 12. Saved Progress Report
  await ProgressReport.create({
    reportId: 'PRG-001',
    student: studentA._id,
    specialist: specialists[1]._id,
    reportDate: daysAgo(1),
    periodStart: new Date('2026-11-01'),
    periodEnd: today,
    initialAssessment: assessmentA1._id,
    recentAssessment: assessmentA2._id,
    summaryMetrics: {
      totalSessionsRecorded: 4,
      completedOrPresentSessions: 4,
      absentSessions: 0,
      partiallyCompletedSessions: 1,
      attendanceRate: 100,
      skillsImprovedCount: 15,
      totalComparableSkills: 29,
    },
    specialistObservations: 'Based on recorded initial and follow-up assessments, Arjun now needs less prompting in pottery painting, basic need expression, and morning hygiene steps.',
    skillDevelopmentNotes: 'Steady engagement in structured vocational sessions.',
    recommendations: 'Continue visual routine supports and gradually introduce simple currency practice.',
    createdBy: adminUser._id,
  });
  await setCounter('progressReport', 1);

  // 13. Appointments
  await Appointment.insertMany([
    {
      appointmentId: 'APT-001',
      student: studentA._id,
      specialist: specialists[0]._id,
      appointmentDate: daysAgo(-7),
      appointmentTime: '10:30',
      purpose: 'Quarterly wellness and support review',
      status: 'Scheduled',
      consultationObservations: '',
      recommendations: '',
      followUpDate: null,
    },
    {
      appointmentId: 'APT-002',
      student: studentA._id,
      specialist: specialists[2]._id,
      requestedByParent: parentA._id,
      appointmentDate: daysAgo(-10),
      appointmentTime: '11:30',
      purpose: 'Discuss home communication cards',
      status: 'Requested',
    },
  ]);
  await setCounter('appointment', 2);

  // 14. Home Activities
  await HomeActivity.insertMany([
    {
      student: studentA._id,
      trainingMethod: methodsByName['Personal hygiene']._id,
      parent: parentA._id,
      activityTitle: 'Evening teeth brushing routine with timer',
      description: 'Follow the same 5-step checklist practiced at the centre.',
      assignedDate: daysAgo(4),
      completedDate: daysAgo(1),
      status: 'Completed',
      supportLevel: 'Prompting required',
      parentNotes: 'Arjun responded well to the 2-minute sand timer at home.',
      assignedByAdmin: true,
    },
    {
      student: studentB._id,
      trainingMethod: methodsByName['Jewellery making']._id,
      parent: parentB._id,
      activityTitle: 'Sorting beads by colour tray',
      description: 'Sort craft beads into three colour compartments.',
      assignedDate: daysAgo(2),
      status: 'Assigned',
      supportLevel: 'Not assessed',
      parentNotes: '',
      assignedByAdmin: true,
    },
  ]);

  // 15. Feedback
  await Feedback.insertMany([
    {
      parent: parentA._id,
      student: studentA._id,
      category: 'Home Observation',
      subject: 'Arjun enjoyed painting at home this weekend',
      message: 'He voluntarily brought out his brush set and painted for 30 minutes calmly. Thank you for encouraging his pottery interest.',
      status: 'Replied',
      adminReply: 'Thank you for sharing this wonderful observation. We will pass it on to Ms. Divya.',
      repliedAt: daysAgo(1),
      repliedBy: adminUser._id,
    },
    {
      parent: parentB._id,
      student: studentB._id,
      category: 'Question',
      subject: 'Preferred headphone model for sensory comfort',
      message: 'Could you share what type of ear protection works best during group transitions at the centre?',
      status: 'Open',
    },
  ]);

  console.log('Seed completed successfully!');
  console.log('Initial admin and demo parent accounts created using SEED_* env vars (passwords not logged).');

  await mongoose.disconnect();
}

if (require.main === module) {
  seedDatabase().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = seedDatabase;
