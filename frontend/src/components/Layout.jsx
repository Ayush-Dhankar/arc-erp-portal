import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/students', label: 'Students & Onboarding' },
  { to: '/admin/parents', label: 'Parents' },
  { to: '/admin/specialists', label: 'Doctors & Specialists' },
  { to: '/admin/trainers', label: 'Trainers' },
  { to: '/admin/assessments', label: 'Assessments & Allocation' },
  { to: '/admin/assessment-templates', label: 'Templates & Scoring Rules' },
  { to: '/admin/training-methods', label: 'Training Methods' },
  { to: '/admin/training-plans', label: 'Training Plans' },
  { to: '/admin/schedules', label: 'Online/Offline Schedules' },
  { to: '/admin/sessions', label: 'Attendance & Evaluations' },
  { to: '/admin/progress', label: 'Progress & Reports' },
  { to: '/admin/appointments', label: 'Appointments' },
  { to: '/admin/feedback', label: 'Parent Feedback' },
  { to: '/admin/notifications', label: 'Notifications' },
];

const SPECIALIST_LINKS = [
  { to: '/specialist', label: 'Dashboard', end: true },
  { to: '/specialist/students', label: 'Assigned Students' },
  { to: '/specialist/assessments', label: 'Assessments & Reassessment' },
  { to: '/specialist/training-plans', label: 'Training Plans & Goals' },
  { to: '/specialist/sessions', label: 'Sessions & Evaluations' },
  { to: '/specialist/progress', label: 'Progress & Reports' },
  { to: '/specialist/home-activities', label: 'Home Activities' },
  { to: '/specialist/appointments', label: 'Appointments' },
  { to: '/specialist/notifications', label: 'Notifications' },
];

const PARENT_LINKS = [
  { to: '/parent', label: 'Dashboard', end: true },
  { to: '/parent/onboarding', label: 'Student Onboarding' },
  { to: '/parent/student', label: 'Student Profile' },
  { to: '/parent/assessments', label: 'Initial Assessment & Results' },
  { to: '/parent/training-plan', label: 'Training Plan & Goals' },
  { to: '/parent/schedule', label: 'Online/Offline Schedule' },
  { to: '/parent/attendance', label: 'Attendance & Feedback' },
  { to: '/parent/progress', label: 'Progress Charts & Reports' },
  { to: '/parent/appointments', label: 'Appointments' },
  { to: '/parent/home-activities', label: 'Home Activities' },
  { to: '/parent/feedback', label: 'Submit Feedback' },
  { to: '/parent/notifications', label: 'Notifications' },
];

const ROLE_LABEL = {
  admin: 'Admin',
  parent: 'Parent',
  specialist: 'Doctor / Specialist',
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links =
    user?.role === 'admin'
      ? ADMIN_LINKS
      : user?.role === 'specialist'
      ? SPECIALIST_LINKS
      : PARENT_LINKS;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="erp-shell">
      <aside className="erp-sidebar">
        <div className="sidebar-brand">
          <h1>Autism Care ERP</h1>
          <p>{ROLE_LABEL[user?.role] || 'Portal'} &middot; Ages 18+</p>
        </div>
        <ul className="sidebar-nav">
          {links.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="sidebar-footer">
          Functional Support &amp; Training ERP (not a diagnostic tool).
        </div>
      </aside>
      <div className="erp-main">
        <header className="erp-topbar">
          <div className="erp-topbar-title">
            Autism Care and Development ERP
          </div>
          <div className="erp-topbar-user">
            <NotificationBell role={user?.role} />
            <span>
              <strong>{user?.name}</strong> ({ROLE_LABEL[user?.role] || user?.role})
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>
        <main className="erp-content">{children}</main>
      </div>
    </div>
  );
}
