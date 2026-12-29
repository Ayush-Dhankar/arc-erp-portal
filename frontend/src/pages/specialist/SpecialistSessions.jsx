import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import {
  formatDate,
  toInputDate,
  getErrorMessage,
  ATTENDANCE_STATUSES,
  ASSESSMENT_OPTIONS,
} from '../../utils/format';

export default function SpecialistSessions() {
  const [schedules, setSchedules] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [students, setStudents] = useState([]);
  const [methods, setMethods] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    students: [],
    trainingMethod: '',
    mode: 'Online',
    meetingLink: 'https://meet.google.com/',
    isRecurring: false,
    date: toInputDate(new Date()),
    startTime: '15:00',
    endTime: '16:00',
    notes: '',
  });

  const [showEvalModal, setShowEvalModal] = useState(false);
  const [evalForm, setEvalForm] = useState({
    student: '',
    trainingMethod: '',
    schedule: '',
    mode: 'Online',
    sessionDate: toInputDate(new Date()),
    attendanceStatus: 'Completed',
    participation: 'Moderate',
    assistanceRequired: 'With minimal assistance',
    activitiesPerformed: '',
    performanceObservations: '',
    improvements: '',
    difficulties: '',
    nextSessionRecommendations: '',
    goalEvaluations: [],
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [scRes, evRes, sRes, mRes, pRes] = await Promise.all([
        api.get('/schedules'),
        api.get('/training-sessions'),
        api.get('/students'),
        api.get('/training-methods?status=Active'),
        api.get('/training-plans?status=Active'),
      ]);
      setSchedules(scRes.data);
      setEvaluations(evRes.data);
      setStudents(sRes.data);
      setMethods(mRes.data);
      setPlans(pRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openSchedule = () => {
    setScheduleForm({
      students: students[0] ? [students[0]._id] : [],
      trainingMethod: methods[0]?._id || '',
      mode: 'Online',
      meetingLink: '',
      isRecurring: false,
      date: toInputDate(new Date()),
      startTime: '15:00',
      endTime: '16:00',
      notes: '',
    });
    setError('');
    setShowScheduleModal(true);
  };

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/schedules', scheduleForm);
      setMessage(`${scheduleForm.mode} session scheduled. Parent has been notified.`);
      setShowScheduleModal(false);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const startSession = async (sc) => {
    try {
      await api.patch(`/schedules/${sc._id}/start`, {});
      setMessage(`Session marked LIVE. Parent notified!`);
      if (sc.mode === 'Online' && sc.meetingLink) {
        window.open(sc.meetingLink, '_blank', 'noopener,noreferrer');
      }
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openEvaluate = (sc = null) => {
    const studentId = sc ? sc.students?.[0]?._id : students[0]?._id || '';
    const activePlan = plans.find((p) => String(p.student?._id || p.student) === String(studentId));
    const goalEvaluations = (activePlan?.developmentGoals || []).map((g) => ({
      goalId: g._id,
      goalTitle: g.title,
      rating: 'Progressing',
      notes: '',
    }));

    setEvalForm({
      student: studentId,
      trainingMethod: sc?.trainingMethod?._id || methods[0]?._id || '',
      schedule: sc?._id || '',
      mode: sc?.mode || 'Online',
      sessionDate: toInputDate(sc?.date || new Date()),
      attendanceStatus: 'Completed',
      participation: 'High',
      assistanceRequired: 'With minimal assistance',
      activitiesPerformed: '',
      performanceObservations: '',
      improvements: '',
      difficulties: '',
      nextSessionRecommendations: '',
      goalEvaluations,
    });
    setError('');
    setShowEvalModal(true);
  };

  const handleSaveEval = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/training-sessions', evalForm);
      setMessage('Session evaluation saved & parent notified.');
      setShowEvalModal(false);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Online / Offline Sessions &amp; Evaluations</h2>
          <div className="page-subtitle">Schedule sessions (conflict-checked), start online meetings &amp; evaluate performance</div>
        </div>
        <div className="btn-group">
          <button className="btn btn-secondary" onClick={() => openEvaluate(null)}>+ Record Evaluation</button>
          <button className="btn" onClick={openSchedule}>+ Schedule Session</button>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && !showScheduleModal && !showEvalModal && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="panel-header">Scheduled Sessions ({schedules.length})</div>
        <div className="panel-body">
          {loading ? (
            <p>Loading...</p>
          ) : schedules.length === 0 ? (
            <p className="muted">No sessions scheduled yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead><tr><th>Date / Days &amp; Time</th><th>Student(s)</th><th>Activity</th><th>Mode</th><th>Meeting Link</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {schedules.map((sc) => (
                    <tr key={sc._id}>
                      <td>
                        <strong>{sc.startTime} - {sc.endTime}</strong>
                        <div className="muted">{sc.isRecurring ? (sc.recurringDays || []).join(', ') : formatDate(sc.date)}</div>
                      </td>
                      <td>{(sc.students || []).map((s) => s.name).join(', ')}</td>
                      <td>{sc.trainingMethod?.name}</td>
                      <td><span className={`badge ${sc.mode === 'Online' ? 'badge-blue' : ''}`}>{sc.mode || 'Offline'}</span></td>
                      <td>
                        {sc.mode === 'Online' && sc.meetingLink ? (
                          <a href={sc.meetingLink} target="_blank" rel="noreferrer">Open Link</a>
                        ) : '—'}
                      </td>
                      <td><StatusBadge status={sc.status} /></td>
                      <td>
                        <div className="btn-group">
                          {['Scheduled', 'Live'].includes(sc.status) && (
                            <button className="btn btn-success btn-sm" onClick={() => startSession(sc)}>
                              {sc.mode === 'Online' ? 'Start Online Session' : 'Start'}
                            </button>
                          )}
                          <button className="btn btn-secondary btn-sm" onClick={() => openEvaluate(sc)}>
                            Evaluate
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">Session Evaluation History ({evaluations.length})</div>
        <div className="panel-body">
          {evaluations.length === 0 ? (
            <p className="muted">No evaluations recorded yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead><tr><th>Date</th><th>Student</th><th>Activity / Mode</th><th>Attendance</th><th>Participation</th><th>Score</th><th>Improvements / Next</th></tr></thead>
                <tbody>
                  {evaluations.map((ev) => (
                    <tr key={ev._id}>
                      <td>{formatDate(ev.sessionDate)}</td>
                      <td>{ev.student?.name}</td>
                      <td>{ev.trainingMethod?.name}<div className="muted">{ev.mode || 'Offline'}</div></td>
                      <td><StatusBadge status={ev.attendanceStatus} /></td>
                      <td>{ev.participation || '—'}</td>
                      <td><strong>{ev.sessionScore !== null && ev.sessionScore !== undefined ? `${ev.sessionScore}%` : '—'}</strong></td>
                      <td>
                        {ev.improvements && <div><strong>Improved:</strong> {ev.improvements}</div>}
                        {ev.nextSessionRecommendations && <div className="muted">Next: {ev.nextSessionRecommendations}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showScheduleModal && (
        <Modal title="Schedule Online / Offline Training Session" onClose={() => setShowScheduleModal(false)}>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleCreateSchedule}>
            <div className="form-grid">
              <div className="form-group">
                <label>Student *</label>
                <select
                  value={scheduleForm.students[0] || ''}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, students: [e.target.value] })}
                  required
                >
                  {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Training Activity *</label>
                <select
                  value={scheduleForm.trainingMethod}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, trainingMethod: e.target.value })}
                  required
                >
                  {methods.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Session Mode *</label>
                <select value={scheduleForm.mode} onChange={(e) => setScheduleForm({ ...scheduleForm, mode: e.target.value })}>
                  <option value="Online">Online (Video Link)</option>
                  <option value="Offline">Offline (In-Person)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Date *</label>
                <input type="date" value={scheduleForm.date} onChange={(e) => setScheduleForm({ ...scheduleForm, date: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Start Time *</label>
                <input type="time" value={scheduleForm.startTime} onChange={(e) => setScheduleForm({ ...scheduleForm, startTime: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>End Time *</label>
                <input type="time" value={scheduleForm.endTime} onChange={(e) => setScheduleForm({ ...scheduleForm, endTime: e.target.value })} required />
              </div>
              {scheduleForm.mode === 'Online' && (
                <div className="form-group full">
                  <label>Video Meeting Link (e.g., Google Meet / Jitsi / Zoom) *</label>
                  <input
                    type="text"
                    placeholder="https://meet.google.com/abc-defg-hij"
                    value={scheduleForm.meetingLink}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, meetingLink: e.target.value })}
                    required
                  />
                </div>
              )}
              <div className="form-group full">
                <label>Session Notes</label>
                <input type="text" value={scheduleForm.notes} onChange={(e) => setScheduleForm({ ...scheduleForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowScheduleModal(false)}>Cancel</button>
              <button type="submit" className="btn">Schedule Session</button>
            </div>
          </form>
        </Modal>
      )}

      {showEvalModal && (
        <Modal title="Record Session Evaluation" onClose={() => setShowEvalModal(false)} wide>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSaveEval}>
            <div className="form-grid">
              <div className="form-group">
                <label>Student *</label>
                <select value={evalForm.student} onChange={(e) => setEvalForm({ ...evalForm, student: e.target.value })} required>
                  {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Training Activity *</label>
                <select value={evalForm.trainingMethod} onChange={(e) => setEvalForm({ ...evalForm, trainingMethod: e.target.value })} required>
                  {methods.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Date *</label>
                <input type="date" value={evalForm.sessionDate} onChange={(e) => setEvalForm({ ...evalForm, sessionDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Attendance *</label>
                <select value={evalForm.attendanceStatus} onChange={(e) => setEvalForm({ ...evalForm, attendanceStatus: e.target.value })}>
                  {ATTENDANCE_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Participation</label>
                <select value={evalForm.participation} onChange={(e) => setEvalForm({ ...evalForm, participation: e.target.value })}>
                  <option>High</option><option>Moderate</option><option>Low</option><option>Minimal</option><option>Declined</option>
                </select>
              </div>
              <div className="form-group">
                <label>Assistance Required</label>
                <select value={evalForm.assistanceRequired} onChange={(e) => setEvalForm({ ...evalForm, assistanceRequired: e.target.value })}>
                  {ASSESSMENT_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div className="form-group full">
                <label>Activities Completed</label>
                <textarea value={evalForm.activitiesPerformed} onChange={(e) => setEvalForm({ ...evalForm, activitiesPerformed: e.target.value })} />
              </div>
            </div>

            {evalForm.goalEvaluations.length > 0 && (
              <div className="panel">
                <div className="panel-header">Performance Against Development Goals</div>
                <div className="panel-body">
                  <table className="erp-table">
                    <thead><tr><th>Goal</th><th style={{ width: '160px' }}>Rating</th><th>Notes</th></tr></thead>
                    <tbody>
                      {evalForm.goalEvaluations.map((ge, i) => (
                        <tr key={i}>
                          <td>{ge.goalTitle}</td>
                          <td>
                            <select value={ge.rating} onChange={(e) => {
                              const next = [...evalForm.goalEvaluations]; next[i].rating = e.target.value; setEvalForm({ ...evalForm, goalEvaluations: next });
                            }}>
                              <option>Achieved</option><option>Progressing</option><option>Needs Support</option><option>Not Practiced</option>
                            </select>
                          </td>
                          <td>
                            <input type="text" value={ge.notes} onChange={(e) => {
                              const next = [...evalForm.goalEvaluations]; next[i].notes = e.target.value; setEvalForm({ ...evalForm, goalEvaluations: next });
                            }} style={{ width: '100%', padding: '4px' }} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="form-grid">
              <div className="form-group">
                <label>Observations</label>
                <textarea value={evalForm.performanceObservations} onChange={(e) => setEvalForm({ ...evalForm, performanceObservations: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Improvements Observed</label>
                <textarea value={evalForm.improvements} onChange={(e) => setEvalForm({ ...evalForm, improvements: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Difficulties</label>
                <textarea value={evalForm.difficulties} onChange={(e) => setEvalForm({ ...evalForm, difficulties: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Recommendations for Next Session</label>
                <textarea value={evalForm.nextSessionRecommendations} onChange={(e) => setEvalForm({ ...evalForm, nextSessionRecommendations: e.target.value })} />
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowEvalModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-success">Save Evaluation</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
