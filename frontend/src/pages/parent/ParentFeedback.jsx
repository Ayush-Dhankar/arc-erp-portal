import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function ParentFeedback() {
  const [list, setList] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    student: '',
    category: 'Training Feedback',
    subject: '',
    message: '',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [fRes, dRes] = await Promise.all([
        api.get('/feedback'),
        api.get('/dashboard/parent'),
      ]);
      setList(fRes.data);
      const stList = dRes.data.students || [];
      setStudents(stList);
      if (stList.length > 0 && !form.student) {
        setForm((prev) => ({ ...prev, student: stList[0]._id }));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/feedback', form);
      setMessage('Feedback submitted to the centre administrator.');
      setForm((prev) => ({ ...prev, subject: '', message: '' }));
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Parent Feedback &amp; Home Observations</h2>
          <div className="page-subtitle">Share feedback, concerns, questions, or home observations</div>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="panel-header">Submit New Feedback</div>
        <div className="panel-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Student *</label>
                <select value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} required>
                  {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Category *</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="Training Feedback">Training Feedback</option>
                  <option value="Home Observation">Home Observation</option>
                  <option value="Concern">Concern</option>
                  <option value="Question">Question</option>
                  <option value="Appointment Request">Appointment Request</option>
                </select>
              </div>
              <div className="form-group full">
                <label>Subject *</label>
                <input type="text" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
              </div>
              <div className="form-group full">
                <label>Message *</label>
                <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
              </div>
            </div>
            <button type="submit" className="btn">Submit Feedback</button>
          </form>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">Submitted Feedback History</div>
        <div className="panel-body">
          {loading ? (
            <p>Loading feedback...</p>
          ) : list.length === 0 ? (
            <p className="muted">No feedback submitted yet.</p>
          ) : (
            <table className="erp-table">
              <thead>
                <tr><th>Date</th><th>Category</th><th>Subject &amp; Message</th><th>Admin Reply</th><th>Status</th></tr>
              </thead>
              <tbody>
                {list.map((f) => (
                  <tr key={f._id}>
                    <td>{formatDate(f.createdAt)}</td>
                    <td>{f.category}</td>
                    <td><strong>{f.subject}</strong><div style={{ marginTop: '4px' }}>{f.message}</div></td>
                    <td>{f.adminReply || 'Awaiting reply'}{f.repliedAt && <div className="muted">{formatDate(f.repliedAt)}</div>}</td>
                    <td><StatusBadge status={f.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
