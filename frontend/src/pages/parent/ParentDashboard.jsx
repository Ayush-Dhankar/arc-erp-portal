import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function ParentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/parent')
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading parent dashboard...</p>;
  if (error) return <div className="alert alert-error">{error}</div>;

  if (data.consentPending) {
    return (
      <div>
        <div className="page-header"><h2>Parent Dashboard</h2></div>
        <div className="alert alert-info">
          Adult student consent / authorization has not yet been recorded. Contact the administrator or submit your student onboarding form.
        </div>
        <Link to="/parent/onboarding" className="btn">Onboard Student</Link>
      </div>
    );
  }

  const {
    stats,
    students = [],
    upcomingSessions = [],
    recentSpecialistNotes = [],
    reassessmentReminders = [],
    upcomingAppointments = [],
  } = data;

  const steps = [
    { label: 'Onboarding', done: students.length > 0 },
    { label: 'Initial Assessment', done: stats.assessmentsCount > 0 },
    { label: 'Specialist Assigned', done: Boolean(stats.hasAssignedSpecialist) },
    { label: 'Training Plan', done: Boolean(stats.hasActivePlan) },
    { label: 'Sessions & Progress', done: stats.attendanceRate !== null },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Parent Dashboard</h2>
          <div className="page-subtitle">
            {students.length > 0
              ? `Monitoring: ${students.map((s) => `${s.name} (${s.studentId})`).join(', ')}`
              : 'Get started by onboarding your adult student (18+).'}
          </div>
        </div>
        <div className="btn-group">
          <Link to="/parent/onboarding" className="btn btn-secondary btn-sm">Student Onboarding</Link>
          <Link to="/parent/assessments" className="btn btn-sm">Initial Assessment</Link>
          <Link to="/parent/progress" className="btn btn-secondary btn-sm">Progress Charts</Link>
        </div>
      </div>

      {/* Workflow progress tracker */}
      <div className="panel">
        <div className="panel-header">Student Development Workflow</div>
        <div className="panel-body" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {steps.map((st, idx) => (
            <div
              key={st.label}
              style={{
                flex: '1 1 140px',
                padding: '8px 10px',
                border: `1px solid ${st.done ? '#166534' : '#cbd5e1'}`,
                backgroundColor: st.done ? '#f0fdf4' : '#f8fafc',
                fontSize: '12px',
              }}
            >
              <strong>{idx + 1}. {st.label}</strong>
              <div>{st.done ? 'Completed' : 'Pending'}</div>
            </div>
          ))}
        </div>
      </div>

      {reassessmentReminders.length > 0 && (
        <div className="alert alert-info">
          <strong>Reassessment Reminder:</strong>{' '}
          {reassessmentReminders.map((r) => `${r.student?.name} (due ${formatDate(r.nextAssessmentDate)})`).join(', ')}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-box">
          <div className="stat-label">Assessments</div>
          <div className="stat-value">{stats.assessmentsCount}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Upcoming Sessions</div>
          <div className="stat-value">{upcomingSessions.length}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Attendance Rate</div>
          <div className="stat-value">{stats.attendanceRate !== null ? `${stats.attendanceRate}%` : 'N/A'}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Goals Achieved</div>
          <div className="stat-value">{stats.achievedGoals} / {stats.totalGoals}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Unread Notifications</div>
          <div className="stat-value">{stats.unreadNotifications}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span>Upcoming Training Sessions (Online / Offline)</span>
          <Link to="/parent/schedule" className="btn btn-secondary btn-sm">Full Schedule</Link>
        </div>
        <div className="panel-body">
          {upcomingSessions.length === 0 ? (
            <p className="muted">No upcoming sessions scheduled yet.</p>
          ) : (
            <table className="erp-table">
              <thead>
                <tr><th>Time / Days</th><th>Activity</th><th>Specialist / Trainer</th><th>Mode</th><th>Status</th><th>Join</th></tr>
              </thead>
              <tbody>
                {upcomingSessions.map((s) => (
                  <tr key={s._id}>
                    <td>
                      <strong>{s.startTime} - {s.endTime}</strong>
                      <div className="muted">{s.isRecurring ? (s.recurringDays || []).join(', ') : formatDate(s.date)}</div>
                    </td>
                    <td>{s.trainingMethod?.name}</td>
                    <td>{s.specialist?.name || s.trainer?.name || '—'}</td>
                    <td><span className={`badge ${s.mode === 'Online' ? 'badge-blue' : ''}`}>{s.mode || 'Offline'}</span></td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      {s.mode === 'Online' && s.meetingLink ? (
                        <a href={s.meetingLink} target="_blank" rel="noreferrer" className={`btn btn-sm ${s.status === 'Live' ? 'btn-success' : ''}`}>
                          {s.status === 'Live' ? 'Join Live Session' : 'Join Online Session'}
                        </a>
                      ) : (
                        <span className="muted">{s.mode === 'Online' ? 'Link pending' : 'In-person'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-header">
            <span>Latest Specialist Feedback</span>
            <Link to="/parent/attendance" className="btn btn-secondary btn-sm">View All</Link>
          </div>
          <div className="panel-body">
            {recentSpecialistNotes.length === 0 ? (
              <p className="muted">No specialist evaluations yet.</p>
            ) : (
              recentSpecialistNotes.map((n, i) => (
                <div key={i} style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', marginBottom: '8px' }}>
                  <strong>{formatDate(n.sessionDate)} — {n.trainingMethod?.name}</strong>
                  {n.performanceObservations && <div>{n.performanceObservations}</div>}
                  {n.improvements && <div className="muted">Improvements: {n.improvements}</div>}
                  {n.nextSessionRecommendations && <div className="muted">Next: {n.nextSessionRecommendations}</div>}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <span>Upcoming Appointments</span>
            <Link to="/parent/appointments" className="btn btn-secondary btn-sm">Request</Link>
          </div>
          <div className="panel-body">
            {upcomingAppointments.length === 0 ? (
              <p className="muted">No upcoming appointments.</p>
            ) : (
              <table className="erp-table">
                <thead><tr><th>Date</th><th>Specialist</th><th>Status</th></tr></thead>
                <tbody>
                  {upcomingAppointments.map((a) => (
                    <tr key={a._id}>
                      <td>{formatDate(a.appointmentDate)} {a.appointmentTime}</td>
                      <td>{a.specialist?.name}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
