import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/admin')
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading dashboard...</p>;
  if (error) return <div className="alert alert-error">{error}</div>;

  const {
    stats,
    todayName,
    pendingOnboarding = [],
    unassignedStudents = [],
    completedAssessments = [],
    reassessmentDue = [],
    todaySchedules = [],
    recentFeedback = [],
  } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Admin Dashboard</h2>
          <div className="page-subtitle">
            Institutional workflow overview &middot; Today: {todayName}
          </div>
        </div>
        <div className="btn-group">
          <Link className="btn btn-sm" to="/admin/students">Students &amp; Onboarding</Link>
          <Link className="btn btn-secondary btn-sm" to="/admin/assessments">Assessments &amp; Allocation</Link>
          <Link className="btn btn-secondary btn-sm" to="/admin/specialists">Specialist Logins</Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-box">
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.totalStudents}</div>
          <div className="muted">Active: {stats.activeStudents}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Pending Onboarding</div>
          <div className="stat-value">{stats.pendingOnboardingCount}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Unassigned Students</div>
          <div className="stat-value">{stats.unassignedStudentsCount}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Pending / Draft Assessments</div>
          <div className="stat-value">{stats.pendingAssessments}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Reassessment Due (14d)</div>
          <div className="stat-value">{stats.reassessmentDueCount}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Doctors &amp; Specialists</div>
          <div className="stat-value">{stats.totalSpecialists}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Today's Sessions</div>
          <div className="stat-value">{stats.todaysTrainingSessions}</div>
          <div className="muted">Logged: {stats.recordedSessionsToday}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Training Methods / Trainers</div>
          <div className="stat-value">{stats.totalTrainingMethods}</div>
          <div className="muted">Trainers: {stats.totalTrainers}</div>
        </div>
      </div>

      {(pendingOnboarding.length > 0 || unassignedStudents.length > 0) && (
        <div className="two-col">
          <div className="panel">
            <div className="panel-header">
              <span>Pending Student Onboarding Applications ({pendingOnboarding.length})</span>
              <Link to="/admin/students" className="btn btn-secondary btn-sm">Review</Link>
            </div>
            <div className="panel-body">
              {pendingOnboarding.length === 0 ? (
                <p className="muted">No pending onboarding applications.</p>
              ) : (
                <table className="erp-table">
                  <thead><tr><th>ID</th><th>Student</th><th>Parent</th><th>Status</th></tr></thead>
                  <tbody>
                    {pendingOnboarding.map((s) => (
                      <tr key={s._id}>
                        <td>{s.studentId}</td>
                        <td>{s.name} ({s.age} yrs)</td>
                        <td>{s.submittedByParent?.name || '—'}</td>
                        <td><StatusBadge status={s.onboardingStatus} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <span>Unassigned Approved Students ({unassignedStudents.length})</span>
              <Link to="/admin/assessments" className="btn btn-secondary btn-sm">Allocate</Link>
            </div>
            <div className="panel-body">
              {unassignedStudents.length === 0 ? (
                <p className="muted">All approved students have assigned specialists.</p>
              ) : (
                <table className="erp-table">
                  <thead><tr><th>ID</th><th>Student</th><th>Admitted</th><th>Action</th></tr></thead>
                  <tbody>
                    {unassignedStudents.map((s) => (
                      <tr key={s._id}>
                        <td>{s.studentId}</td>
                        <td>{s.name}</td>
                        <td>{formatDate(s.admissionDate)}</td>
                        <td><Link className="btn btn-sm" to={`/admin/students/${s._id}`}>Assign</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="panel">
        <div className="panel-header">
          <span>Completed Assessments &amp; Specialist Recommendations</span>
          <Link to="/admin/assessments" className="btn btn-secondary btn-sm">Manage Allocation</Link>
        </div>
        <div className="panel-body">
          {completedAssessments.length === 0 ? (
            <p className="muted">No completed assessments yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr><th>ID</th><th>Student</th><th>Type</th><th>Score</th><th>Recommended Specialists</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {completedAssessments.map((a) => (
                    <tr key={a._id}>
                      <td>{a.assessmentId}</td>
                      <td><strong>{a.student?.name}</strong></td>
                      <td>{a.assessmentType}</td>
                      <td>{a.overallScore !== null ? `${a.overallScore}%` : '—'}</td>
                      <td>
                        {(a.recommendations || []).length === 0
                          ? '—'
                          : a.recommendations
                              .map((r) => `${r.specialization}${r.specialist?.name ? ` (${r.specialist.name})` : ''}${r.allocated ? ' ✓' : ''}`)
                              .join(', ')}
                      </td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-header">
            <span>Today's Training Sessions ({todayName})</span>
            <Link to="/admin/schedules" className="btn btn-secondary btn-sm">Timetable</Link>
          </div>
          <div className="panel-body">
            {todaySchedules.length === 0 ? (
              <p className="muted">No sessions scheduled today.</p>
            ) : (
              <table className="erp-table">
                <thead><tr><th>Time</th><th>Student(s)</th><th>Activity</th><th>Mode</th><th>Status</th></tr></thead>
                <tbody>
                  {todaySchedules.map((s) => (
                    <tr key={s._id}>
                      <td>{s.startTime} - {s.endTime}</td>
                      <td>{(s.students || []).map((st) => st.name).join(', ')}</td>
                      <td>{s.trainingMethod?.name}</td>
                      <td>{s.mode || 'Offline'}</td>
                      <td><StatusBadge status={s.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <span>Students Requiring Reassessment</span>
            <Link to="/admin/assessments" className="btn btn-secondary btn-sm">View</Link>
          </div>
          <div className="panel-body">
            {reassessmentDue.length === 0 ? (
              <p className="muted">No reassessments due in the next 14 days.</p>
            ) : (
              <table className="erp-table">
                <thead><tr><th>Student</th><th>Assessment</th><th>Due Date</th></tr></thead>
                <tbody>
                  {reassessmentDue.map((r) => (
                    <tr key={r._id}>
                      <td>{r.student?.name}</td>
                      <td>{r.assessmentId}</td>
                      <td>{formatDate(r.nextAssessmentDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {recentFeedback.length > 0 && (
        <div className="panel">
          <div className="panel-header">
            <span>Recent Parent Feedback</span>
            <Link to="/admin/feedback" className="btn btn-secondary btn-sm">View All</Link>
          </div>
          <div className="panel-body">
            <table className="erp-table">
              <thead><tr><th>Parent</th><th>Student</th><th>Category</th><th>Subject</th><th>Status</th></tr></thead>
              <tbody>
                {recentFeedback.map((f) => (
                  <tr key={f._id}>
                    <td>{f.parent?.name}</td>
                    <td>{f.student?.name}</td>
                    <td>{f.category}</td>
                    <td>{f.subject}</td>
                    <td><StatusBadge status={f.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
