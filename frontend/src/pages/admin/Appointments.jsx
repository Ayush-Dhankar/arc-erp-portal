import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, toInputDate, getErrorMessage } from '../../utils/format';

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [students, setStudents] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    student: '',
    specialist: '',
    appointmentDate: toInputDate(new Date()),
    appointmentTime: '10:00',
    purpose: '',
    status: 'Scheduled',
    consultationObservations: '',
    recommendations: '',
    followUpDate: '',
    adminNotes: '',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [aRes, sRes, spRes] = await Promise.all([
        api.get('/appointments', { params: { status: statusFilter } }),
        api.get('/students'),
        api.get('/specialists'),
      ]);
      setAppointments(aRes.data);
      setStudents(sRes.data);
      setSpecialists(spRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      student: students[0]?._id || '',
      specialist: specialists[0]?._id || '',
      appointmentDate: toInputDate(new Date()),
      appointmentTime: '10:00',
      purpose: '',
      status: 'Scheduled',
      consultationObservations: '',
      recommendations: '',
      followUpDate: '',
      adminNotes: '',
    });
    setShowModal(true);
  };

  const openEdit = (a) => {
    setEditingId(a._id);
    setForm({
      student: a.student?._id || '',
      specialist: a.specialist?._id || '',
      appointmentDate: toInputDate(a.appointmentDate),
      appointmentTime: a.appointmentTime || '10:00',
      purpose: a.purpose || '',
      status: a.status || 'Scheduled',
      consultationObservations: a.consultationObservations || '',
      recommendations: a.recommendations || '',
      followUpDate: toInputDate(a.followUpDate),
      adminNotes: a.adminNotes || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editingId) {
        await api.put(`/appointments/${editingId}`, form);
        setMessage('Appointment updated.');
      } else {
        await api.post('/appointments', form);
        setMessage('Appointment scheduled.');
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
          <h2>Specialist Appointment Management</h2>
          <div className="page-subtitle">Schedule consultations, handle parent requests &amp; record recommendations</div>
        </div>
        <button className="btn" onClick={openAdd}>+ Schedule Appointment</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && !showModal && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Requested">Requested</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Completed">Completed</option>
          <option value="Rescheduled">Rescheduled</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading appointments...</p>
          ) : appointments.length === 0 ? (
            <p className="muted">No appointments found.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Student</th>
                    <th>Specialist</th>
                    <th>Date &amp; Time</th>
                    <th>Purpose</th>
                    <th>Requested By</th>
                    <th>Follow-up</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((a) => (
                    <tr key={a._id}>
                      <td>{a.appointmentId}</td>
                      <td><strong>{a.student?.name}</strong></td>
                      <td>{a.specialist?.name}<div className="muted">{a.specialist?.specialization}</div></td>
                      <td>{formatDate(a.appointmentDate)} at {a.appointmentTime}</td>
                      <td>{a.purpose || '—'}</td>
                      <td>{a.requestedByParent ? a.requestedByParent.name : 'Admin'}</td>
                      <td>{formatDate(a.followUpDate)}</td>
                      <td><StatusBadge status={a.status} /></td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(a)}>Manage</button>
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
        <Modal title={editingId ? 'Manage Appointment & Consultation Notes' : 'Schedule Appointment'} onClose={() => setShowModal(false)}>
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
                <label>Specialist *</label>
                <select value={form.specialist} onChange={(e) => setForm({ ...form, specialist: e.target.value })} required>
                  <option value="">-- Select --</option>
                  {specialists.map((sp) => <option key={sp._id} value={sp._id}>{sp.name} ({sp.specialization})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Date *</label>
                <input type="date" value={form.appointmentDate} onChange={(e) => setForm({ ...form, appointmentDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Time *</label>
                <input type="time" value={form.appointmentTime} onChange={(e) => setForm({ ...form, appointmentTime: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="Requested">Requested</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Rescheduled">Rescheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              <div className="form-group">
                <label>Follow-up Date</label>
                <input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Purpose</label>
                <input type="text" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Consultation Observations</label>
                <textarea value={form.consultationObservations} onChange={(e) => setForm({ ...form, consultationObservations: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Professional Recommendations</label>
                <textarea value={form.recommendations} onChange={(e) => setForm({ ...form, recommendations: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Admin Notes</label>
                <input type="text" value={form.adminNotes} onChange={(e) => setForm({ ...form, adminNotes: e.target.value })} />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Save Appointment</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
