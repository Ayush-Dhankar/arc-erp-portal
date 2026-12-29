import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, toInputDate, getErrorMessage } from '../../utils/format';

export default function SpecialistAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ status: 'Scheduled', consultationObservations: '', recommendations: '', followUpDate: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.get('/appointments');
      setAppointments(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openEdit = (a) => {
    setEditing(a);
    setForm({
      status: a.status,
      consultationObservations: a.consultationObservations || '',
      recommendations: a.recommendations || '',
      followUpDate: toInputDate(a.followUpDate),
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/appointments/${editing._id}`, form);
      setMessage('Appointment updated & parent notified.');
      setEditing(null);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Specialist Appointments</h2>
          <div className="page-subtitle">Manage your scheduled consultations &amp; parent requests</div>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="panel-body">
          {appointments.length === 0 ? (
            <p className="muted">No appointments scheduled.</p>
          ) : (
            <table className="erp-table">
              <thead><tr><th>ID</th><th>Student</th><th>Date &amp; Time</th><th>Purpose</th><th>Recommendations</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a._id}>
                    <td>{a.appointmentId}</td>
                    <td>{a.student?.name}</td>
                    <td>{formatDate(a.appointmentDate)} {a.appointmentTime}</td>
                    <td>{a.purpose || '—'}</td>
                    <td>{a.recommendations || '—'}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td><button className="btn btn-secondary btn-sm" onClick={() => openEdit(a)}>Manage</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {editing && (
        <Modal title={`Appointment ${editing.appointmentId}`} onClose={() => setEditing(null)}>
          <form onSubmit={handleSave}>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option>Requested</option><option>Scheduled</option><option>Rescheduled</option><option>Completed</option><option>Cancelled</option>
              </select>
            </div>
            <div className="form-group">
              <label>Consultation Observations</label>
              <textarea value={form.consultationObservations} onChange={(e) => setForm({ ...form, consultationObservations: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Recommendations</label>
              <textarea value={form.recommendations} onChange={(e) => setForm({ ...form, recommendations: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Follow-up Date</label>
              <input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
