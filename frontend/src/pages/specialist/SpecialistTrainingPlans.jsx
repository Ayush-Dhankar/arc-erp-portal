import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, toInputDate, getErrorMessage } from '../../utils/format';

export default function SpecialistTrainingPlans() {
  const [plans, setPlans] = useState([]);
  const [students, setStudents] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [methods, setMethods] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    student: '',
    assessment: '',
    revisionOf: '',
    trainingCategory: '',
    title: '',
    objectives: '',
    initialPerformance: '',
    targetPerformance: '',
    frequency: '3 times a week',
    sessionDurationMinutes: 60,
    startDate: toInputDate(new Date()),
    reviewDate: '',
    specialInstructions: '',
    methods: [],
    developmentGoals: [],
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [plRes, sRes, aRes, mRes, tRes] = await Promise.all([
        api.get('/training-plans'),
        api.get('/students'),
        api.get('/assessments'),
        api.get('/training-methods?status=Active'),
        api.get('/trainers'),
      ]);
      setPlans(plRes.data);
      setStudents(sRes.data);
      setAssessments(aRes.data);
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
  }, []);

  const openNew = (revisionPlan = null) => {
    if (revisionPlan) {
      setForm({
        student: revisionPlan.student?._id || '',
        assessment: revisionPlan.assessment?._id || '',
        revisionOf: revisionPlan._id,
        trainingCategory: revisionPlan.trainingCategory || '',
        title: `${revisionPlan.title} (Revised)`,
        objectives: revisionPlan.objectives || '',
        initialPerformance: revisionPlan.initialPerformance || '',
        targetPerformance: revisionPlan.targetPerformance || '',
        frequency: revisionPlan.frequency || '3 times a week',
        sessionDurationMinutes: revisionPlan.sessionDurationMinutes || 60,
        startDate: toInputDate(new Date()),
        reviewDate: '',
        specialInstructions: revisionPlan.specialInstructions || '',
        methods: (revisionPlan.methods || []).map((m) => ({
          trainingMethod: m.trainingMethod?._id || m.trainingMethod,
          trainer: m.trainer?._id || m.trainer || '',
          objective: m.objective || '',
          frequency: m.frequency || '3 times a week',
          sessionDurationMinutes: m.sessionDurationMinutes || 60,
        })),
        developmentGoals: (revisionPlan.developmentGoals || []).map((g) => ({
          title: g.title,
          category: g.category,
          baseline: g.baseline,
          target: g.target,
          currentStatus: g.currentStatus,
          progressNotes: g.progressNotes || '',
        })),
      });
    } else {
      setForm({
        student: students[0]?._id || '',
        assessment: '',
        revisionOf: '',
        trainingCategory: 'Communication & Daily Living',
        title: '',
        objectives: '',
        initialPerformance: '',
        targetPerformance: '',
        frequency: '3 times a week',
        sessionDurationMinutes: 60,
        startDate: toInputDate(new Date()),
        reviewDate: '',
        specialInstructions: '',
        methods: [{ trainingMethod: methods[0]?._id || '', trainer: '', objective: '', frequency: '3 times a week', sessionDurationMinutes: 60 }],
        developmentGoals: [{ title: '', category: 'Communication Skills', baseline: '', target: '', currentStatus: 'In Progress', progressNotes: '' }],
      });
    }
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/training-plans', {
        ...form,
        revisionOf: form.revisionOf || null,
        methods: form.methods.filter((m) => m.trainingMethod),
        developmentGoals: form.developmentGoals.filter((g) => g.title.trim()),
      });
      setMessage(form.revisionOf ? 'Training plan revised (previous version preserved).' : 'Personalized training plan created.');
      setShowModal(false);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const updateGoalStatus = async (planId, goalId, currentStatus) => {
    try {
      await api.patch(`/training-plans/${planId}/goals/${goalId}`, { currentStatus });
      setMessage(`Goal status updated to ${currentStatus}.`);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const studentAssessments = assessments.filter(
    (a) => String(a.student?._id || a.student) === String(form.student)
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Personalized Training Plans &amp; Development Goals</h2>
          <div className="page-subtitle">Create plans from assessment results, manage goals &amp; revise after reassessments</div>
        </div>
        <button className="btn" onClick={() => openNew(null)}>+ Create Training Plan</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && !showModal && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p>Loading plans...</p>
      ) : plans.length === 0 ? (
        <div className="panel"><div className="panel-body muted">No training plans created yet.</div></div>
      ) : (
        plans.map((pl) => (
          <div className="panel" key={pl._id}>
            <div className="panel-header">
              <span>{pl.planId} — {pl.student?.name}: {pl.title}</span>
              <div className="btn-group">
                <StatusBadge status={pl.status} />
                {pl.status === 'Active' && (
                  <button className="btn btn-secondary btn-sm" onClick={() => openNew(pl)}>Revise Plan</button>
                )}
              </div>
            </div>
            <div className="panel-body">
              <div className="detail-grid" style={{ marginBottom: '10px' }}>
                <div className="detail-item"><strong>Category</strong>{pl.trainingCategory || '—'}</div>
                <div className="detail-item"><strong>Assessment</strong>{pl.assessment?.assessmentId || '—'}</div>
                <div className="detail-item"><strong>Initial Performance</strong>{pl.initialPerformance || '—'}</div>
                <div className="detail-item"><strong>Target Performance</strong>{pl.targetPerformance || '—'}</div>
                <div className="detail-item"><strong>Start / Review</strong>{formatDate(pl.startDate)} / {formatDate(pl.reviewDate)}</div>
                <div className="detail-item" style={{ gridColumn: '1 / -1' }}><strong>Instructions</strong>{pl.specialInstructions || '—'}</div>
              </div>

              {(pl.developmentGoals || []).length > 0 && (
                <table className="erp-table" style={{ marginBottom: '12px' }}>
                  <thead><tr><th>Goal</th><th>Category</th><th>Baseline &rarr; Target</th><th>Status</th><th>Update Status</th></tr></thead>
                  <tbody>
                    {pl.developmentGoals.map((g) => (
                      <tr key={g._id}>
                        <td><strong>{g.title}</strong></td>
                        <td>{g.category}</td>
                        <td>{g.baseline || '—'} &rarr; {g.target || '—'}</td>
                        <td><StatusBadge status={g.currentStatus} /></td>
                        <td>
                          <select
                            value={g.currentStatus}
                            onChange={(e) => updateGoalStatus(pl._id, g._id, e.target.value)}
                            style={{ padding: '4px' }}
                          >
                            <option value="Not Started">Not Started</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Needs Support">Needs Support</option>
                            <option value="Achieved">Achieved</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <table className="erp-table">
                <thead><tr><th>Training Activity</th><th>Trainer</th><th>Frequency</th><th>Duration</th></tr></thead>
                <tbody>
                  {(pl.methods || []).map((m, i) => (
                    <tr key={i}>
                      <td>{m.trainingMethod?.name}</td>
                      <td>{m.trainer?.name || 'Specialist-led'}</td>
                      <td>{m.frequency}</td>
                      <td>{m.sessionDurationMinutes} min</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}

      {showModal && (
        <Modal title={form.revisionOf ? 'Revise Training Plan (preserves history)' : 'Create Personalized Training Plan'} onClose={() => setShowModal(false)} wide>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSave}>
            <div className="form-grid">
              <div className="form-group">
                <label>Student *</label>
                <select value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} required>
                  {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Relevant Assessment</label>
                <select value={form.assessment} onChange={(e) => setForm({ ...form, assessment: e.target.value })}>
                  <option value="">-- Optional --</option>
                  {studentAssessments.map((a) => (
                    <option key={a._id} value={a._id}>{a.assessmentId} ({a.assessmentType}, {a.overallScore ?? '—'}%)</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Training Category</label>
                <input type="text" value={form.trainingCategory} onChange={(e) => setForm({ ...form, trainingCategory: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Plan Title *</label>
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Initial Performance</label>
                <input type="text" value={form.initialPerformance} onChange={(e) => setForm({ ...form, initialPerformance: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Target Performance</label>
                <input type="text" value={form.targetPerformance} onChange={(e) => setForm({ ...form, targetPerformance: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Start Date</label>
                <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Review Date</label>
                <input type="date" value={form.reviewDate} onChange={(e) => setForm({ ...form, reviewDate: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Objectives</label>
                <textarea value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Professional Instructions</label>
                <textarea value={form.specialInstructions} onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })} />
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <span>Development Goals</span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      developmentGoals: [
                        ...p.developmentGoals,
                        { title: '', category: 'Communication Skills', baseline: '', target: '', currentStatus: 'In Progress' },
                      ],
                    }))
                  }
                >
                  + Add Goal
                </button>
              </div>
              <div className="panel-body">
                {form.developmentGoals.map((g, i) => (
                  <div className="form-grid" key={i} style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', marginBottom: '8px' }}>
                    <div className="form-group">
                      <label>Goal Title</label>
                      <input type="text" value={g.title} onChange={(e) => {
                        const next = [...form.developmentGoals]; next[i].title = e.target.value; setForm({ ...form, developmentGoals: next });
                      }} />
                    </div>
                    <div className="form-group">
                      <label>Category</label>
                      <input type="text" value={g.category} onChange={(e) => {
                        const next = [...form.developmentGoals]; next[i].category = e.target.value; setForm({ ...form, developmentGoals: next });
                      }} />
                    </div>
                    <div className="form-group">
                      <label>Baseline</label>
                      <input type="text" value={g.baseline} onChange={(e) => {
                        const next = [...form.developmentGoals]; next[i].baseline = e.target.value; setForm({ ...form, developmentGoals: next });
                      }} />
                    </div>
                    <div className="form-group">
                      <label>Target</label>
                      <input type="text" value={g.target} onChange={(e) => {
                        const next = [...form.developmentGoals]; next[i].target = e.target.value; setForm({ ...form, developmentGoals: next });
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <span>Training Activities</span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      methods: [...p.methods, { trainingMethod: '', trainer: '', frequency: '3 times a week', sessionDurationMinutes: 60 }],
                    }))
                  }
                >
                  + Add Activity
                </button>
              </div>
              <div className="panel-body">
                {form.methods.map((m, i) => (
                  <div className="form-grid" key={i} style={{ marginBottom: '8px' }}>
                    <div className="form-group">
                      <label>Activity *</label>
                      <select value={m.trainingMethod} onChange={(e) => {
                        const next = [...form.methods]; next[i].trainingMethod = e.target.value; setForm({ ...form, methods: next });
                      }} required>
                        <option value="">-- Select --</option>
                        {methods.map((tm) => <option key={tm._id} value={tm._id}>{tm.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Trainer (optional)</label>
                      <select value={m.trainer} onChange={(e) => {
                        const next = [...form.methods]; next[i].trainer = e.target.value; setForm({ ...form, methods: next });
                      }}>
                        <option value="">-- Specialist-led --</option>
                        {trainers.map((tr) => <option key={tr._id} value={tr._id}>{tr.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Frequency</label>
                      <input type="text" value={m.frequency} onChange={(e) => {
                        const next = [...form.methods]; next[i].frequency = e.target.value; setForm({ ...form, methods: next });
                      }} />
                    </div>
                    <div className="form-group">
                      <label>Duration (min)</label>
                      <input type="number" value={m.sessionDurationMinutes} onChange={(e) => {
                        const next = [...form.methods]; next[i].sessionDurationMinutes = Number(e.target.value); setForm({ ...form, methods: next });
                      }} />
                    </div>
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
