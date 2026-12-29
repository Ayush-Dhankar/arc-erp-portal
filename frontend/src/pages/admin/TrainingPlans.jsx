import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, toInputDate, getErrorMessage } from '../../utils/format';

export default function TrainingPlans() {
  const [plans, setPlans] = useState([]);
  const [students, setStudents] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [methods, setMethods] = useState([]);
  const [studentFilter, setStudentFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    student: '',
    assessment: '',
    specialist: '',
    primaryTrainer: '',
    title: '',
    objectives: '',
    frequency: 'Monday to Friday',
    sessionDurationMinutes: 60,
    startDate: toInputDate(new Date()),
    reviewDate: '',
    specialInstructions: '',
    status: 'Active',
    methods: [],
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [plRes, sRes, aRes, spRes, trRes, mRes] = await Promise.all([
        api.get('/training-plans', { params: { studentId: studentFilter } }),
        api.get('/students'),
        api.get('/assessments'),
        api.get('/specialists'),
        api.get('/trainers'),
        api.get('/training-methods?status=Active'),
      ]);
      setPlans(plRes.data);
      setStudents(sRes.data);
      setAssessments(aRes.data);
      setSpecialists(spRes.data);
      setTrainers(trRes.data);
      setMethods(mRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [studentFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      student: students[0]?._id || '',
      assessment: '',
      specialist: specialists[0]?._id || '',
      primaryTrainer: trainers[0]?._id || '',
      title: '',
      objectives: '',
      frequency: 'Monday to Friday',
      sessionDurationMinutes: 60,
      startDate: toInputDate(new Date()),
      reviewDate: '',
      specialInstructions: '',
      status: 'Active',
      methods: [
        {
          trainingMethod: methods[0]?._id || '',
          trainer: trainers[0]?._id || '',
          objective: '',
          frequency: '3 times a week',
          sessionDurationMinutes: 60,
          specialInstructions: '',
        },
      ],
    });
    setError('');
    setShowModal(true);
  };

  const openEdit = (pl) => {
    setEditingId(pl._id);
    setForm({
      student: pl.student?._id || '',
      assessment: pl.assessment?._id || '',
      specialist: pl.specialist?._id || '',
      primaryTrainer: pl.primaryTrainer?._id || '',
      title: pl.title || '',
      objectives: pl.objectives || '',
      frequency: pl.frequency || '',
      sessionDurationMinutes: pl.sessionDurationMinutes || 60,
      startDate: toInputDate(pl.startDate),
      reviewDate: toInputDate(pl.reviewDate),
      specialInstructions: pl.specialInstructions || '',
      status: pl.status || 'Active',
      methods: (pl.methods || []).map((m) => ({
        trainingMethod: m.trainingMethod?._id || m.trainingMethod || '',
        trainer: m.trainer?._id || m.trainer || '',
        objective: m.objective || '',
        frequency: m.frequency || '',
        sessionDurationMinutes: m.sessionDurationMinutes || 60,
        specialInstructions: m.specialInstructions || '',
      })),
    });
    setError('');
    setShowModal(true);
  };

  const addMethodRow = () => {
    setForm((prev) => ({
      ...prev,
      methods: [
        ...prev.methods,
        {
          trainingMethod: '',
          trainer: '',
          objective: '',
          frequency: '3 times a week',
          sessionDurationMinutes: 60,
          specialInstructions: '',
        },
      ],
    }));
  };

  const updateMethodRow = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.methods];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, methods: next };
    });
  };

  const removeMethodRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      methods: prev.methods.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    const validMethods = form.methods.filter((m) => m.trainingMethod);
    if (validMethods.length === 0) {
      setError('Please assign at least one training method.');
      return;
    }
    try {
      const payload = { ...form, methods: validMethods };
      if (editingId) {
        await api.put(`/training-plans/${editingId}`, payload);
        setMessage('Training plan updated.');
      } else {
        await api.post('/training-plans', payload);
        setMessage('Individualized training plan created.');
      }
      setShowModal(false);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const studentAssessments = assessments.filter(
    (a) => String(a.student?._id || a.student) === String(form.student)
  );
  const selectedAssessment = studentAssessments.find(
    (a) => String(a._id) === String(form.assessment)
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Individualized Training Plans</h2>
          <div className="page-subtitle">
            Assign training methods based on specialist recommendations and assessment records
          </div>
        </div>
        <button className="btn" onClick={openAdd}>+ Create Training Plan</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && !showModal && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <select value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)}>
          <option value="">All Students</option>
          {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
        </select>
      </div>

      {loading ? (
        <p>Loading training plans...</p>
      ) : plans.length === 0 ? (
        <div className="panel"><div className="panel-body muted">No training plans found.</div></div>
      ) : (
        plans.map((pl) => (
          <div className="panel" key={pl._id}>
            <div className="panel-header">
              <span>{pl.planId} — {pl.student?.name}: {pl.title}</span>
              <div className="btn-group">
                <StatusBadge status={pl.status} />
                <button className="btn btn-secondary btn-sm" onClick={() => openEdit(pl)}>Edit</button>
              </div>
            </div>
            <div className="panel-body">
              <div className="detail-grid" style={{ marginBottom: '10px' }}>
                <div className="detail-item"><strong>Linked Assessment</strong>{pl.assessment?.assessmentId || '—'}</div>
                <div className="detail-item"><strong>Specialist</strong>{pl.specialist?.name}</div>
                <div className="detail-item"><strong>Start / Review</strong>{formatDate(pl.startDate)} / {formatDate(pl.reviewDate)}</div>
                <div className="detail-item"><strong>Frequency</strong>{pl.frequency}</div>
                <div className="detail-item" style={{ gridColumn: '1 / -1' }}><strong>Objectives</strong>{pl.objectives || '—'}</div>
                {pl.specialInstructions && (
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}><strong>Special Instructions</strong>{pl.specialInstructions}</div>
                )}
              </div>
              <table className="erp-table">
                <thead>
                  <tr><th>Training Method</th><th>Assigned Trainer</th><th>Frequency</th><th>Duration</th><th>Objective</th></tr>
                </thead>
                <tbody>
                  {(pl.methods || []).map((m, idx) => (
                    <tr key={idx}>
                      <td><strong>{m.trainingMethod?.name}</strong></td>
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

      {showModal && (
        <Modal
          title={editingId ? 'Edit Training Plan' : 'Create Individualized Training Plan'}
          onClose={() => setShowModal(false)}
          wide
        >
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Student *</label>
                <select value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value, assessment: '' })} required>
                  <option value="">-- Select Student --</option>
                  {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Link Assessment</label>
                <select value={form.assessment} onChange={(e) => setForm({ ...form, assessment: e.target.value })}>
                  <option value="">-- Optional --</option>
                  {studentAssessments.map((a) => (
                    <option key={a._id} value={a._id}>{a.assessmentId} ({formatDate(a.assessmentDate)} - {a.assessmentType})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Specialist *</label>
                <select value={form.specialist} onChange={(e) => setForm({ ...form, specialist: e.target.value })} required>
                  <option value="">-- Select Specialist --</option>
                  {specialists.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.specialization})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Primary Trainer</label>
                <select value={form.primaryTrainer} onChange={(e) => setForm({ ...form, primaryTrainer: e.target.value })}>
                  <option value="">-- Optional --</option>
                  {trainers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group full">
                <label>Plan Title *</label>
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Start Date</label>
                <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Review Date</label>
                <input type="date" value={form.reviewDate} onChange={(e) => setForm({ ...form, reviewDate: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Overall Frequency</label>
                <input type="text" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Superseded">Superseded</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
              <div className="form-group full">
                <label>Training Objectives</label>
                <textarea value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Special Instructions</label>
                <textarea value={form.specialInstructions} onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })} />
              </div>
            </div>

            {selectedAssessment && (
              <div className="alert alert-info">
                <strong>Assessment Findings ({selectedAssessment.assessmentId}):</strong>{' '}
                {selectedAssessment.areasRequiringSupport || selectedAssessment.observations || 'Recorded.'}
                {(selectedAssessment.recommendedTrainingMethods || []).length > 0 && (
                  <div style={{ marginTop: '4px' }}>
                    Recommended methods: {(selectedAssessment.recommendedTrainingMethods || []).map((m) => m.name).join(', ')}
                  </div>
                )}
              </div>
            )}

            <div className="panel">
              <div className="panel-header">
                <span>Assigned Training Methods</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={addMethodRow}>+ Add Method</button>
              </div>
              <div className="panel-body">
                {form.methods.map((row, idx) => (
                  <div key={idx} style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '10px', marginBottom: '10px' }}>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>Training Method *</label>
                        <select value={row.trainingMethod} onChange={(e) => updateMethodRow(idx, 'trainingMethod', e.target.value)} required>
                          <option value="">-- Select --</option>
                          {methods.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Trainer</label>
                        <select value={row.trainer} onChange={(e) => updateMethodRow(idx, 'trainer', e.target.value)}>
                          <option value="">-- Select --</option>
                          {trainers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Frequency</label>
                        <input type="text" value={row.frequency} onChange={(e) => updateMethodRow(idx, 'frequency', e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label>Duration (min)</label>
                        <input type="number" value={row.sessionDurationMinutes} onChange={(e) => updateMethodRow(idx, 'sessionDurationMinutes', Number(e.target.value))} />
                      </div>
                      <div className="form-group full">
                        <label>Specific Objective</label>
                        <input type="text" value={row.objective} onChange={(e) => updateMethodRow(idx, 'objective', e.target.value)} />
                      </div>
                    </div>
                    {form.methods.length > 1 && (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => removeMethodRow(idx)}>Remove Row</button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Save Training Plan</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
