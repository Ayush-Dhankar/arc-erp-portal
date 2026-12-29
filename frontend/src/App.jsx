import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import RegisterParent from './pages/RegisterParent';
import Notifications from './pages/Notifications';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import Students from './pages/admin/Students';
import StudentProfile from './pages/admin/StudentProfile';
import Parents from './pages/admin/Parents';
import Specialists from './pages/admin/Specialists';
import Trainers from './pages/admin/Trainers';
import AssessmentTemplates from './pages/admin/AssessmentTemplates';
import Assessments from './pages/admin/Assessments';
import TrainingMethods from './pages/admin/TrainingMethods';
import TrainingPlans from './pages/admin/TrainingPlans';
import Schedules from './pages/admin/Schedules';
import TrainingSessions from './pages/admin/TrainingSessions';
import ProgressMonitoring from './pages/admin/ProgressMonitoring';
import Appointments from './pages/admin/Appointments';
import FeedbackManagement from './pages/admin/FeedbackManagement';

// Specialist Pages
import SpecialistDashboard from './pages/specialist/SpecialistDashboard';
import SpecialistStudents from './pages/specialist/SpecialistStudents';
import SpecialistAssessments from './pages/specialist/SpecialistAssessments';
import SpecialistTrainingPlans from './pages/specialist/SpecialistTrainingPlans';
import SpecialistSessions from './pages/specialist/SpecialistSessions';
import SpecialistProgress from './pages/specialist/SpecialistProgress';
import SpecialistHomeActivities from './pages/specialist/SpecialistHomeActivities';
import SpecialistAppointments from './pages/specialist/SpecialistAppointments';

// Parent Pages
import ParentDashboard from './pages/parent/ParentDashboard';
import ParentOnboarding from './pages/parent/ParentOnboarding';
import ParentStudentProfile from './pages/parent/ParentStudentProfile';
import ParentAssessments from './pages/parent/ParentAssessments';
import ParentTrainingPlan from './pages/parent/ParentTrainingPlan';
import ParentSchedule from './pages/parent/ParentSchedule';
import ParentAttendance from './pages/parent/ParentAttendance';
import ParentProgress from './pages/parent/ParentProgress';
import ParentAppointments from './pages/parent/ParentAppointments';
import ParentHomeActivities from './pages/parent/ParentHomeActivities';
import ParentFeedback from './pages/parent/ParentFeedback';

function AdminWrap({ children }) {
  return (
    <ProtectedRoute role="admin">
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

function SpecialistWrap({ children }) {
  return (
    <ProtectedRoute role="specialist">
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

function ParentWrap({ children }) {
  return (
    <ProtectedRoute role="parent">
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<RegisterParent />} />

      {/* Admin Routes */}
      <Route path="/admin" element={<AdminWrap><AdminDashboard /></AdminWrap>} />
      <Route path="/admin/students" element={<AdminWrap><Students /></AdminWrap>} />
      <Route path="/admin/students/:id" element={<AdminWrap><StudentProfile /></AdminWrap>} />
      <Route path="/admin/parents" element={<AdminWrap><Parents /></AdminWrap>} />
      <Route path="/admin/specialists" element={<AdminWrap><Specialists /></AdminWrap>} />
      <Route path="/admin/trainers" element={<AdminWrap><Trainers /></AdminWrap>} />
      <Route path="/admin/assessments" element={<AdminWrap><Assessments /></AdminWrap>} />
      <Route path="/admin/assessment-templates" element={<AdminWrap><AssessmentTemplates /></AdminWrap>} />
      <Route path="/admin/training-methods" element={<AdminWrap><TrainingMethods /></AdminWrap>} />
      <Route path="/admin/training-plans" element={<AdminWrap><TrainingPlans /></AdminWrap>} />
      <Route path="/admin/schedules" element={<AdminWrap><Schedules /></AdminWrap>} />
      <Route path="/admin/sessions" element={<AdminWrap><TrainingSessions /></AdminWrap>} />
      <Route path="/admin/progress" element={<AdminWrap><ProgressMonitoring /></AdminWrap>} />
      <Route path="/admin/appointments" element={<AdminWrap><Appointments /></AdminWrap>} />
      <Route path="/admin/feedback" element={<AdminWrap><FeedbackManagement /></AdminWrap>} />
      <Route path="/admin/notifications" element={<AdminWrap><Notifications /></AdminWrap>} />

      {/* Specialist Routes */}
      <Route path="/specialist" element={<SpecialistWrap><SpecialistDashboard /></SpecialistWrap>} />
      <Route path="/specialist/students" element={<SpecialistWrap><SpecialistStudents /></SpecialistWrap>} />
      <Route path="/specialist/assessments" element={<SpecialistWrap><SpecialistAssessments /></SpecialistWrap>} />
      <Route path="/specialist/training-plans" element={<SpecialistWrap><SpecialistTrainingPlans /></SpecialistWrap>} />
      <Route path="/specialist/sessions" element={<SpecialistWrap><SpecialistSessions /></SpecialistWrap>} />
      <Route path="/specialist/progress" element={<SpecialistWrap><SpecialistProgress /></SpecialistWrap>} />
      <Route path="/specialist/home-activities" element={<SpecialistWrap><SpecialistHomeActivities /></SpecialistWrap>} />
      <Route path="/specialist/appointments" element={<SpecialistWrap><SpecialistAppointments /></SpecialistWrap>} />
      <Route path="/specialist/notifications" element={<SpecialistWrap><Notifications /></SpecialistWrap>} />

      {/* Parent Routes */}
      <Route path="/parent" element={<ParentWrap><ParentDashboard /></ParentWrap>} />
      <Route path="/parent/onboarding" element={<ParentWrap><ParentOnboarding /></ParentWrap>} />
      <Route path="/parent/student" element={<ParentWrap><ParentStudentProfile /></ParentWrap>} />
      <Route path="/parent/assessments" element={<ParentWrap><ParentAssessments /></ParentWrap>} />
      <Route path="/parent/training-plan" element={<ParentWrap><ParentTrainingPlan /></ParentWrap>} />
      <Route path="/parent/schedule" element={<ParentWrap><ParentSchedule /></ParentWrap>} />
      <Route path="/parent/attendance" element={<ParentWrap><ParentAttendance /></ParentWrap>} />
      <Route path="/parent/progress" element={<ParentWrap><ParentProgress /></ParentWrap>} />
      <Route path="/parent/appointments" element={<ParentWrap><ParentAppointments /></ParentWrap>} />
      <Route path="/parent/home-activities" element={<ParentWrap><ParentHomeActivities /></ParentWrap>} />
      <Route path="/parent/feedback" element={<ParentWrap><ParentFeedback /></ParentWrap>} />
      <Route path="/parent/notifications" element={<ParentWrap><Notifications /></ParentWrap>} />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
