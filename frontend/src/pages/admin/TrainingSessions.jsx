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

export default function TrainingSessions() {
  const [sessions, setSessions] = useState([]);
  const [students, setStudents] = useState([]);
  const [methods, setMethods] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [studentFilter, setStudentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    student: '',
    trainingMethod: '',
    trainer: '',
    sessionDate: toInputDate(new Date()),
    attendanceStatus: 'Present',
    activitiesPerformed: '',
    assistanceRequired: 'Prompting required',
    stepRecords: [],
    performanceObservations: '',
    achievements: '',
    difficulties: '',
    additionalRemarks: '',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ssRes, sRes, mRes, tRes] = await Promise.all([
        api.get('/training-sessions', {
          params: { studentId: studentFilter, status: statusFilter },
        }),
        api.get('/students'),
        api.get('/training-methods'),
        api.get('/trainers'),
      ]);
      setSessions(ssRes.data);
      setStudents(sRes.data);
      setMethods(mRes.data);
      setTrainers(tRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [studentFilter, statusFilter]);

  const buildStepsForMethod = (methodId) => {
    const m = methods.find((item) => item._id === methodId);
    if (!m || !Array.isArray(m.trainingSteps)) return [];
    return m.trainingSteps.map((stepName) => ({
      stepName,
      supportLevel: 'Not assessed',
      notes: '',
    }));
  };

  const openAdd = () => {
    const defaultMethod = methods[0]?._id || '';
    setEditingId(null);
    setForm({
      student: students[0]?._id || '',
      trainingMethod: defaultMethod,
      trainer: trainers[0]?._id || '',
      sessionDate: toInputDate(new Date()),
      attendanceStatus: 'Completed',
      activitiesPerformed: '',
      assistanceRequired: 'Prompting required',
      stepRecords: buildStepsForMethod(defaultMethod),
      performanceObservations: '',
      achievements: '',
      difficulties: '',
      additionalRemarks: '',
    });
    setError('');
    setShowModal(true);
  };

  const openEdit = (ss) => {
    setEditingId(ss._id);
    setForm({
      student: ss.student?._id || '',
      trainingMethod: ss.trainingMethod?._id || '',
      trainer: ss.trainer?._id || '',
      sessionDate: toInputDate(ss.sessionDate),
      attendanceStatus: ss.attendanceStatus || 'Present',
      activitiesPerformed: ss.activitiesPerformed || '',
      assistanceRequired: ss.assistanceRequired || 'Not assessed',
      stepRecords:
        ss.stepRecords && ss.stepRecords.length > 0
          ? ss.stepRecords.map((r) => ({ ...r }))
          : buildStepsForMethod(ss.trainingMethod?._id || ''),
      performanceObservations: ss.performanceObservations || '',
      achievements: ss.achievements || '',
      difficulties: ss.difficulties || '',
      additionalRemarks: ss.additionalRemarks || '',
    });
    setError('');
    setShowModal(true);
  };

  const handleMethodChange = (methodId) => {
    setForm((prev) => ({
      ...prev,
      trainingMethod: methodId,
      stepRecords: buildStepsForMethod(methodId),
    }));
  };

  const updateStep = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.stepRecords];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, stepRecords: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editingId) {
        await api.put(`/training-sessions/${editingId}`, form);
        setMessage('Session record updated.');
      } else {
        await api.post('/training-sessions', form);
        setMessage('Training session recorded.');
      }
      setShowModal(false);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Training Attendance &amp; Session Records</h2>
          <div className="page-subtitle">Record daily attendance, step-by-step support levels &amp; observations</div>
        </div>
        <button className="btn" onClick={openAdd}>+ Record Session</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && !showModal && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <select value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)}>
          <option value="">All Students</option>
          {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {ATTENDANCE_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="muted">No session records found.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Student</th>
                    <th>Training Method</th>
                    <th>Trainer</th>
                    <th>Attendance</th>
                    <th>Assistance</th>
                    <th>Observations</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((ss) => (
                    <tr key={ss._id}>
                      <td>{formatDate(ss.sessionDate)}</td>
                      <td><strong>{ss.student?.name}</strong></td>
                      <td>{ss.trainingMethod?.name}</td>
                      <td>{ss.trainer?.name}</td>
                      <td><StatusBadge status={ss.attendanceStatus} /></td>
                      <td>{ss.assistanceRequired}</td>
                      <td>
                        {ss.performanceObservations || '—'}
                        {(ss.stepRecords || []).length > 0 && (
                          <div className="muted">{ss.stepRecords.length} task steps recorded</div>
                        )}
                      </td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(ss)}>Edit</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <Modal
          title={editingId ? 'Edit Training Session' : 'Record Daily Training Session'}
          onClose={() => setShowModal(false)}
          wide
        >
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Student *</label>
                <select value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} required>
                  <option value="">-- Select --</option>
                  {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Training Method *</label>
                <select value={form.trainingMethod} onChange={(e) => handleMethodChange(e.target.value)} required>
                  <option value="">-- Select --</option>
                  {methods.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Trainer *</label>
                <select value={form.trainer} onChange={(e) => setForm({ ...form, trainer: e.target.value })} required>
                  <option value="">-- Select --</option>
                  {trainers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Session Date *</label>
                <input type="date" value={form.sessionDate} onChange={(e) => setForm({ ...form, sessionDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Attendance &amp; Session Status *</label>
                <select value={form.attendanceStatus} onChange={(e) => setForm({ ...form, attendanceStatus: e.target.value })}>
                  {ATTENDANCE_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Overall Assistance Required</label>
                <select value={form.assistanceRequired} onChange={(e) => setForm({ ...form, assistanceRequired: e.target.value })}>
                  {ASSESSMENT_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div className="form-group full">
                <label>Activities Performed</label>
                <textarea value={form.activitiesPerformed} onChange={(e) => setForm({ ...form, activitiesPerformed: e.target.value })} />
              </div>
            </div>

            {form.stepRecords.length > 0 && (
              <div className="panel">
                <div className="panel-header">Task Step Support Recording</div>
                <div className="panel-body">
                  <table className="erp-table">
                    <thead>
                      <tr><th>Task Step</th><th style={{ width: '190px' }}>Support Level</th><th style={{ width: '220px' }}>Notes</th></tr>
                    </thead>
                    <tbody>
                      {form.stepRecords.map((sr, idx) => (
                        <tr key={idx}>
                          <td>{sr.stepName}</td>
                          <td>
                            <select
                              value={sr.supportLevel}
                              onChange={(e) => updateStep(idx, 'supportLevel', e.target.value)}
                              style={{ width: '100%', padding: '4px' }}
                            >
                              {ASSESSMENT_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                            </select>
                          </td>
                          <td>
                            <input
                              type="text"
                              value={sr.notes || ''}
                              onChange={(e) => updateStep(idx, 'notes', e.target.value)}
                              style={{ width: '100%', padding: '4px' }}
                            />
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
                <label>Performance Observations</label>
                <textarea value={form.performanceObservations} onChange={(e) => setForm({ ...form, performanceObservations: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Achievements</label>
                <textarea value={form.achievements} onChange={(e) => setForm({ ...form, achievements: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Difficulties</label>
                <textarea value={form.difficulties} onChange={(e) => setForm({ ...form, difficulties: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Additional Remarks</label>
                <textarea value={form.additionalRemarks} onChange={(e) => setForm({ ...form, additionalRemarks: e.target.value })} />
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Save Session Record</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
