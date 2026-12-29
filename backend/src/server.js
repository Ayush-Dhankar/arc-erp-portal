require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const studentRoutes = require('./routes/students');
const parentRoutes = require('./routes/parents');
const specialistRoutes = require('./routes/specialists');
const trainerRoutes = require('./routes/trainers');
const assessmentTemplateRoutes = require('./routes/assessmentTemplates');
const assessmentRoutes = require('./routes/assessments');
const trainingCategoryRoutes = require('./routes/trainingCategories');
const trainingMethodRoutes = require('./routes/trainingMethods');
const trainingPlanRoutes = require('./routes/trainingPlans');
const scheduleRoutes = require('./routes/schedules');
const trainingSessionRoutes = require('./routes/trainingSessions');
const progressRoutes = require('./routes/progress');
const appointmentRoutes = require('./routes/appointments');
const homeActivityRoutes = require('./routes/homeActivities');
const feedbackRoutes = require('./routes/feedback');
const notificationRoutes = require('./routes/notifications');
const scoringConfigRoutes = require('./routes/scoringConfig');

const app = express();

const allowedOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  : [];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (health checks, curl, server-to-server)
      if (!origin || allowedOrigins.length === 0) {
        return callback(null, true);
      }
      const normalized = origin.trim().replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  const readyStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  res.json({
    status: 'ok',
    service: 'Autism Care and Development ERP API',
    database: {
      state: readyStateMap[mongoose.connection.readyState] || 'unknown',
      name: mongoose.connection.name || null,
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/parents', parentRoutes);
app.use('/api/specialists', specialistRoutes);
app.use('/api/trainers', trainerRoutes);
app.use('/api/assessment-templates', assessmentTemplateRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/training-categories', trainingCategoryRoutes);
app.use('/api/training-methods', trainingMethodRoutes);
app.use('/api/training-plans', trainingPlanRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/training-sessions', trainingSessionRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/home-activities', homeActivityRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/scoring-config', scoringConfigRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5001;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set in environment variables.');
  process.exit(1);
}

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
