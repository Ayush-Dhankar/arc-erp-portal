import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function StudentProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('overview');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/students/${id}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p>Loading student profile...</p>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return null;

  const {
    student,
    assessments,
    trainingPlans,
    schedules,
    sessions,
    progressReports,
    appointments,
  } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{student.name} ({student.studentId})</h2>
          <div className="page-subtitle">
            Age {student.age} &middot; {student.gender} &middot; Admitted{' '}
            {formatDate(student.admissionDate)} &middot; <StatusBadge status={student.status} />
          </div>
        </div>
        <div className="btn-group">
          <Link to="/admin/students" className="btn btn-secondary btn-sm">Back to Students</Link>
          <Link to={`/admin/progress?studentId=${student._id}`} className="btn btn-sm">
            Progress Monitoring
          </Link>
        </div>
      </div>

      <div className="tabs">
        {[
          ['overview', 'Profile & Care Team'],
          ['assessments', `Assessments (${assessments.length})`],
          ['plans', `Training Plans (${trainingPlans.length})`],
          ['schedules', `Schedule (${schedules.length})`],
          ['sessions', `Sessions (${sessions.length})`],
          ['progress', `Progress Reports (${progressReports.length})`],
          ['appointments', `Appointments (${appointments.length})`],
        ].map(([key, label]) => (
          <button
            key={key}
            className={`tab-btn${tab === key ? ' active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div>
          <div className="panel">
            <div className="panel-header">Personal &amp; Medical Details</div>
            <div className="panel-body detail-grid">
              <div className="detail-item"><strong>Date of Birth</strong>{formatDate(student.dateOfBirth)}</div>
              <div className="detail-item"><strong>Phone</strong>{student.contactDetails?.phone || '—'}</div>
              <div className="detail-item"><strong>Email</strong>{student.contactDetails?.email || '—'}</div>
              <div className="detail-item"><strong>Address</strong>{student.contactDetails?.address || '—'}</div>
              <div className="detail-item"><strong>Emergency Contact</strong>{student.contactDetails?.emergencyContactName || '—'} ({student.contactDetails?.emergencyContactPhone || '—'})</div>
              <div className="detail-item"><strong>Diagnosis</strong>{student.existingMedicalDiagnosis || '—'}</div>
              <div className="detail-item"><strong>Medical History</strong>{student.medicalHistory || '—'}</div>
              <div className="detail-item"><strong>Previous Training</strong>{student.previousTrainingHistory || '—'}</div>
              <div className="detail-item"><strong>Interests &amp; Abilities</strong>{student.interestsAndAbilities || '—'}</div>
              <div className="detail-item"><strong>Support Requirements</strong>{student.supportRequirements || '—'}</div>
            </div>
          </div>

          <div className="two-col">
            <div className="panel">
              <div className="panel-header">Authorized Parents / Guardians</div>
              <div className="panel-body">
                {student.parents.length === 0 ? (
                  <p className="muted">No parents linked.</p>
                ) : (
                  <table className="erp-table">
                    <thead><tr><th>Name</th><th>Relation</th><th>Phone</th><th>Consent</th></tr></thead>
                    <tbody>
                      {student.parents.map((p) => (
                        <tr key={p._id}>
                          <td>{p.name}<div className="muted">{p.email}</div></td>
                          <td>{p.relationship}</td>
                          <td>{p.phone}</td>
                          <td>{p.consentRecorded ? `Yes (${formatDate(p.consentDate)})` : 'Pending'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">Assigned Specialists &amp; Trainers</div>
              <div className="panel-body">
                <p><strong>Specialists:</strong></p>
                {student.assignedSpecialists.length === 0 ? (
                  <p className="muted">None assigned.</p>
                ) : (
                  <ul style={{ marginLeft: '18px', marginBottom: '12px' }}>
                    {student.assignedSpecialists.map((s) => (
                      <li key={s._id}>{s.name} — {s.specialization} ({s.phone})</li>
                    ))}
                  </ul>
                )}
                <p><strong>Trainers:</strong></p>
                {student.assignedTrainers.length === 0 ? (
                  <p className="muted">None assigned.</p>
                ) : (
                  <ul style={{ marginLeft: '18px' }}>
                    {student.assignedTrainers.map((t) => (
                      <li key={t._id}>{t.name} — {t.trainingSpecialization} ({t.phone})</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'assessments' && (
        <div className="panel">
          <div className="panel-header">Assessment History</div>
          <div className="panel-body">
            {assessments.length === 0 ? (
              <p className="muted">No assessments recorded.</p>
            ) : (
              <table className="erp-table">
                <thead>
                  <tr><th>ID</th><th>Type</th><th>Date</th><th>Specialist</th><th>Observations</th><th>Next Review</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {assessments.map((a) => (
                    <tr key={a._id}>
                      <td>{a.assessmentId}</td>
                      <td>{a.assessmentType}</td>
                      <td>{formatDate(a.assessmentDate)}</td>
                      <td>{a.specialist?.name}</td>
                      <td>{a.observations || '—'}</td>
                      <td>{formatDate(a.nextAssessmentDate)}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'plans' && (
        <div>
          {trainingPlans.length === 0 ? (
            <div className="panel"><div className="panel-body muted">No individualized training plans yet.</div></div>
          ) : (
            trainingPlans.map((pl) => (
              <div className="panel" key={pl._id}>
                <div className="panel-header">
                  <span>{pl.planId}: {pl.title}</span>
                  <StatusBadge status={pl.status} />
                </div>
                <div className="panel-body">
                  <p className="muted" style={{ marginBottom: '8px' }}>
                    Specialist: {pl.specialist?.name} | Start: {formatDate(pl.startDate)} | Review: {formatDate(pl.reviewDate)}
                  </p>
                  <p style={{ marginBottom: '10px' }}><strong>Objectives:</strong> {pl.objectives || '—'}</p>
                  <table className="erp-table">
                    <thead><tr><th>Training Method</th><th>Trainer</th><th>Frequency</th><th>Duration</th><th>Objective</th></tr></thead>
                    <tbody>
                      {(pl.methods || []).map((m, idx) => (
                        <tr key={idx}>
                          <td>{m.trainingMethod?.name}</td>
                          <td>{m.trainer?.name || '—'}</td>
                          <td>{m.frequency}</td>
                          <td>{m.sessionDurationMinutes} min</td>
                          <td>{m.objective || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'schedules' && (
        <div className="panel">
          <div className="panel-header">Individual Schedule</div>
          <div className="panel-body">
            {schedules.length === 0 ? (
              <p className="muted">No schedules assigned.</p>
            ) : (
              <table className="erp-table">
                <thead><tr><th>Time</th><th>Days / Date</th><th>Training Method</th><th>Trainer</th><th>Type</th><th>Status</th></tr></thead>
                <tbody>
                  {schedules.map((s) => (
                    <tr key={s._id}>
                      <td>{s.startTime} - {s.endTime}</td>
                      <td>{s.isRecurring ? (s.recurringDays || []).join(', ') : formatDate(s.date)}</td>
                      <td>{s.trainingMethod?.name}</td>
                      <td>{s.trainer?.name}</td>
                      <td>{s.sessionType}</td>
                      <td><StatusBadge status={s.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'sessions' && (
        <div className="panel">
          <div className="panel-header">Recent Attendance &amp; Session Records</div>
          <div className="panel-body">
            {sessions.length === 0 ? (
              <p className="muted">No sessions recorded.</p>
            ) : (
              <table className="erp-table">
                <thead><tr><th>Date</th><th>Training Method</th><th>Trainer</th><th>Attendance</th><th>Assistance</th><th>Observations</th></tr></thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={s._id}>
                      <td>{formatDate(s.sessionDate)}</td>
                      <td>{s.trainingMethod?.name}</td>
                      <td>{s.trainer?.name}</td>
                      <td><StatusBadge status={s.attendanceStatus} /></td>
                      <td>{s.assistanceRequired}</td>
                      <td>{s.performanceObservations || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'progress' && (
        <div className="panel">
          <div className="panel-header">Saved Progress Reports</div>
          <div className="panel-body">
            {progressReports.length === 0 ? (
              <p className="muted">No saved progress reports yet.</p>
            ) : (
              <table className="erp-table">
                <thead><tr><th>ID</th><th>Date</th><th>Attendance Rate</th><th>Less-Support Skills</th><th>Specialist Observations</th></tr></thead>
                <tbody>
                  {progressReports.map((r) => (
                    <tr key={r._id}>
                      <td>{r.reportId}</td>
                      <td>{formatDate(r.reportDate)}</td>
                      <td>{r.summaryMetrics?.attendanceRate !== null ? `${r.summaryMetrics.attendanceRate}%` : '—'}</td>
                      <td>{r.summaryMetrics?.skillsImprovedCount} / {r.summaryMetrics?.totalComparableSkills}</td>
                      <td>{r.specialistObservations || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'appointments' && (
        <div className="panel">
          <div className="panel-header">Specialist Appointments</div>
          <div className="panel-body">
            {appointments.length === 0 ? (
              <p className="muted">No appointments recorded.</p>
            ) : (
              <table className="erp-table">
                <thead><tr><th>ID</th><th>Date &amp; Time</th><th>Specialist</th><th>Purpose</th><th>Recommendations</th><th>Status</th></tr></thead>
                <tbody>
                  {appointments.map((a) => (
                    <tr key={a._id}>
                      <td>{a.appointmentId}</td>
                      <td>{formatDate(a.appointmentDate)} at {a.appointmentTime}</td>
                      <td>{a.specialist?.name}</td>
                      <td>{a.purpose || '—'}</td>
                      <td>{a.recommendations || '—'}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
