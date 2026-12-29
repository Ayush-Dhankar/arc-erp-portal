import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function SpecialistHomeActivities() {
  const [activities, setActivities] = useState([]);
  const [students, setStudents] = useState([]);
  const [methods, setMethods] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    student: '',
    trainingMethod: '',
    activityTitle: '',
    description: '',
  });

  const loadAll = async () => {
    try {
      const [hRes, sRes, mRes] = await Promise.all([
        api.get('/home-activities'),
        api.get('/students'),
        api.get('/training-methods?status=Active'),
      ]);
      setActivities(hRes.data);
      setStudents(sRes.data);
      setMethods(mRes.data);
      if (sRes.data.length > 0 && !form.student) {
        setForm((p) => ({ ...p, student: sRes.data[0]._id }));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAssign = async (e) => {
    e.preventDefault();
    try {
      await api.post('/home-activities', form);
      setMessage('Home activity assigned & parent notified.');
      setShowModal(false);
      setForm((p) => ({ ...p, activityTitle: '', description: '' }));
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Home Activities</h2>
          <div className="page-subtitle">Assign home practice activities and review parent updates</div>
        </div>
        <button className="btn" onClick={() => setShowModal(true)}>+ Assign Home Activity</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="panel-body">
          {activities.length === 0 ? (
            <p className="muted">No home activities assigned yet.</p>
          ) : (
            <table className="erp-table">
              <thead><tr><th>Date</th><th>Student</th><th>Activity</th><th>Parent Notes</th><th>Status</th></tr></thead>
              <tbody>
                {activities.map((a) => (
                  <tr key={a._id}>
                    <td>{formatDate(a.assignedDate)}</td>
                    <td>{a.student?.name}</td>
                    <td><strong>{a.activityTitle}</strong><div className="muted">{a.description}</div></td>
                    <td>{a.parentNotes || '—'}</td>
                    <td><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showModal && (
        <Modal title="Assign Home Activity" onClose={() => setShowModal(false)}>
          <form onSubmit={handleAssign}>
            <div className="form-group">
              <label>Student *</label>
              <select value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} required>
                {students.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Related Training Method</label>
              <select value={form.trainingMethod} onChange={(e) => setForm({ ...form, trainingMethod: e.target.value })}>
                <option value="">-- Optional --</option>
                {methods.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Activity Title *</label>
              <input type="text" value={form.activityTitle} onChange={(e) => setForm({ ...form, activityTitle: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Instructions</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Assign Activity</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
