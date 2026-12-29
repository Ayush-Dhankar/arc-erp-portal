import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function SpecialistDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    api
      .get('/dashboard/specialist')
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const startSession = async (s) => {
    try {
      await api.patch(`/schedules/${s._id}/start`, {});
      setMsg(`Session started (${s.mode}). Parent has been notified.`);
      if (s.mode === 'Online' && s.meetingLink) {
        window.open(s.meetingLink, '_blank', 'noopener,noreferrer');
      }
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <p>Loading specialist dashboard...</p>;
  if (error) return <div className="alert alert-error">{error}</div>;

  const {
    specialist,
    stats,
    assignedStudents = [],
    pendingValidations = [],
    upcomingSessions = [],
    reassessmentDue = [],
  } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Doctor / Specialist Dashboard</h2>
          <div className="page-subtitle">
            {specialist?.name} &middot; {specialist?.specialization} ({specialist?.doctorId})
          </div>
        </div>
        <div className="btn-group">
          <Link to="/specialist/assessments" className="btn btn-sm">Validate / Assess</Link>
          <Link to="/specialist/training-plans" className="btn btn-secondary btn-sm">Training Plans</Link>
          <Link to="/specialist/sessions" className="btn btn-secondary btn-sm">Schedule Session</Link>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="stats-grid">
        <div className="stat-box">
          <div className="stat-label">Assigned Students</div>
          <div className="stat-value">{stats.assignedStudents}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Pending Assessment Validations</div>
          <div className="stat-value">{stats.pendingValidations}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Upcoming Sessions</div>
          <div className="stat-value">{stats.upcomingSessions}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Active Training Plans</div>
          <div className="stat-value">{stats.activePlans}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Goals Achieved</div>
          <div className="stat-value">{stats.achievedGoals} / {stats.totalGoals}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Reassessments Due</div>
          <div className="stat-value">{stats.reassessmentDue}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span>Upcoming Online &amp; Offline Sessions</span>
          <Link to="/specialist/sessions" className="btn btn-secondary btn-sm">Manage All</Link>
        </div>
        <div className="panel-body">
          {upcomingSessions.length === 0 ? (
            <p className="muted">No upcoming sessions scheduled.</p>
          ) : (
            <table className="erp-table">
              <thead><tr><th>Time / Date</th><th>Student(s)</th><th>Activity</th><th>Mode</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {upcomingSessions.map((s) => (
                  <tr key={s._id}>
                    <td><strong>{s.startTime} - {s.endTime}</strong><div className="muted">{s.isRecurring ? (s.recurringDays || []).join(', ') : formatDate(s.date)}</div></td>
                    <td>{(s.students || []).map((st) => st.name).join(', ')}</td>
                    <td>{s.trainingMethod?.name}</td>
                    <td><span className={`badge ${s.mode === 'Online' ? 'badge-blue' : ''}`}>{s.mode || 'Offline'}</span></td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      <button className="btn btn-success btn-sm" onClick={() => startSession(s)}>
                        {s.mode === 'Online' ? 'Start Online Session' : 'Start Session'}
                      </button>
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
            <span>Parent Initial Assessments Awaiting Validation</span>
            <Link to="/specialist/assessments" className="btn btn-secondary btn-sm">Review</Link>
          </div>
          <div className="panel-body">
            {pendingValidations.length === 0 ? (
              <p className="muted">All assigned assessments are validated.</p>
            ) : (
              <table className="erp-table">
                <thead><tr><th>ID</th><th>Student</th><th>Score</th><th>Date</th></tr></thead>
                <tbody>
                  {pendingValidations.map((a) => (
                    <tr key={a._id}>
                      <td>{a.assessmentId}</td>
                      <td>{a.student?.name}</td>
                      <td>{a.overallScore !== null ? `${a.overallScore}%` : '—'}</td>
                      <td>{formatDate(a.assessmentDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <span>Assigned Students ({assignedStudents.length})</span>
            <Link to="/specialist/students" className="btn btn-secondary btn-sm">View All</Link>
          </div>
          <div className="panel-body">
            {assignedStudents.length === 0 ? (
              <p className="muted">No students assigned yet.</p>
            ) : (
              <table className="erp-table">
                <thead><tr><th>ID</th><th>Name</th><th>Age</th><th>Support Notes</th></tr></thead>
                <tbody>
                  {assignedStudents.map((st) => (
                    <tr key={st._id}>
                      <td>{st.studentId}</td>
                      <td><strong>{st.name}</strong></td>
                      <td>{st.age} yrs</td>
                      <td>{st.supportRequirements || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {reassessmentDue.length > 0 && (
        <div className="alert alert-info">
          <strong>Reassessment Due Soon:</strong>{' '}
          {reassessmentDue.map((r) => `${r.student?.name} (${formatDate(r.nextAssessmentDate)})`).join(', ')}
        </div>
      )}
    </div>
  );
}
