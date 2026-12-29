import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { ASSESSMENT_OPTIONS, formatDate, getErrorMessage } from '../../utils/format';

export default function ParentHomeActivities() {
  const [activities, setActivities] = useState([]);
  const [students, setStudents] = useState([]);
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    student: '',
    trainingMethod: '',
    activityTitle: '',
    description: '',
    status: 'Completed',
    supportLevel: 'Prompting required',
    parentNotes: '',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [hRes, dRes, mRes] = await Promise.all([
        api.get('/home-activities'),
        api.get('/dashboard/parent'),
        api.get('/training-methods'),
      ]);
      setActivities(hRes.data);
      setStudents(dRes.data.students || []);
      setMethods(mRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openLog = () => {
    setEditing(null);
    setForm({
      student: students[0]?._id || '',
      trainingMethod: '',
      activityTitle: '',
      description: '',
      status: 'Completed',
      supportLevel: 'Prompting required',
      parentNotes: '',
    });
    setShowModal(true);
  };

  const openUpdate = (act) => {
    setEditing(act);
    setForm({
      student: act.student?._id || '',
      trainingMethod: act.trainingMethod?._id || '',
      activityTitle: act.activityTitle,
      description: act.description || '',
      status: act.status === 'Assigned' ? 'Completed' : act.status,
      supportLevel: act.supportLevel || 'Prompting required',
      parentNotes: act.parentNotes || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editing) {
        await api.put(`/home-activities/${editing._id}`, {
          status: form.status,
          supportLevel: form.supportLevel,
          parentNotes: form.parentNotes,
        });
        setMessage('Home activity record updated.');
      } else {
        await api.post('/home-activities', form);
        setMessage('Home activity logged.');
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
          <h2>Home Training Activities</h2>
          <div className="page-subtitle">Record completion &amp; observations for assigned home training routines</div>
        </div>
        <button className="btn" onClick={openLog}>+ Log Home Activity</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && !showModal && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading activities...</p>
          ) : activities.length === 0 ? (
            <p className="muted">No home activities recorded yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Activity</th>
                    <th>Related Method</th>
                    <th>Support Level</th>
                    <th>Parent Notes</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {activities.map((act) => (
                    <tr key={act._id}>
                      <td>{formatDate(act.completedDate || act.assignedDate)}</td>
                      <td>
                        <strong>{act.activityTitle}</strong>
                        {act.description && <div className="muted">{act.description}</div>}
                      </td>
                      <td>{act.trainingMethod?.name || '—'}</td>
                      <td>{act.supportLevel}</td>
                      <td>{act.parentNotes || '—'}</td>
                      <td><StatusBadge status={act.status} /></td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => openUpdate(act)}>
                          Update Log
                        </button>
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
        <Modal title={editing ? `Update: ${editing.activityTitle}` : 'Log Home Training Activity'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave}>
            {!editing && (
              <>
                <div className="form-group">
                  <label>Student *</label>
                  <select value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} required>
                    {students.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Activity Title *</label>
                  <input type="text" value={form.activityTitle} onChange={(e) => setForm({ ...form, activityTitle: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Related Training Method</label>
                  <select value={form.trainingMethod} onChange={(e) => setForm({ ...form, trainingMethod: e.target.value })}>
                    <option value="">-- Optional --</option>
                    {methods.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
              </>
            )}
            <div className="form-grid">
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="Completed">Completed</option>
                  <option value="Partially Completed">Partially Completed</option>
                  <option value="Skipped">Skipped</option>
                  <option value="Assigned">Assigned</option>
                </select>
              </div>
              <div className="form-group">
                <label>Support Level</label>
                <select value={form.supportLevel} onChange={(e) => setForm({ ...form, supportLevel: e.target.value })}>
                  {ASSESSMENT_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Home Observations / Notes</label>
              <textarea value={form.parentNotes} onChange={(e) => setForm({ ...form, parentNotes: e.target.value })} />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Save Activity</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
