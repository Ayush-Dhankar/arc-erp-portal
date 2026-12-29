import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, toInputDate, getErrorMessage } from '../../utils/format';

export default function ParentAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [students, setStudents] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    student: '',
    specialist: '',
    appointmentDate: toInputDate(new Date()),
    appointmentTime: '10:30',
    purpose: '',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [aRes, dRes, spRes] = await Promise.all([
        api.get('/appointments'),
        api.get('/dashboard/parent'),
        api.get('/specialists'),
      ]);
      setAppointments(aRes.data);
      const stList = dRes.data.students || [];
      setStudents(stList);
      setSpecialists(spRes.data);
      if (stList.length > 0 && !form.student) {
        setForm((prev) => ({
          ...prev,
          student: stList[0]._id,
          specialist: spRes.data[0]?._id || '',
        }));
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

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/appointments', form);
      setMessage('Appointment request submitted successfully.');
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
          <h2>Specialist Appointments</h2>
          <div className="page-subtitle">Request consultations and view status &amp; recommendations</div>
        </div>
        <button className="btn" onClick={() => setShowModal(true)}>+ Request Appointment</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && !showModal && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading appointments...</p>
          ) : appointments.length === 0 ? (
            <p className="muted">No appointments yet.</p>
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
                    <th>Recommendations</th>
                    <th>Follow-up</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((a) => (
                    <tr key={a._id}>
                      <td>{a.appointmentId}</td>
                      <td>{a.student?.name}</td>
                      <td>{a.specialist?.name}<div className="muted">{a.specialist?.specialization}</div></td>
                      <td>{formatDate(a.appointmentDate)} at {a.appointmentTime}</td>
                      <td>{a.purpose || '—'}</td>
                      <td>{a.recommendations || '—'}</td>
                      <td>{formatDate(a.followUpDate)}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <Modal title="Request Specialist Appointment" onClose={() => setShowModal(false)}>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleRequest}>
            <div className="form-group">
              <label>Student *</label>
              <select value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} required>
                {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Specialist *</label>
              <select value={form.specialist} onChange={(e) => setForm({ ...form, specialist: e.target.value })} required>
                <option value="">-- Select Specialist --</option>
                {specialists.map((sp) => <option key={sp._id} value={sp._id}>{sp.name} ({sp.specialization})</option>)}
              </select>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label>Preferred Date *</label>
                <input type="date" value={form.appointmentDate} onChange={(e) => setForm({ ...form, appointmentDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Preferred Time *</label>
                <input type="time" value={form.appointmentTime} onChange={(e) => setForm({ ...form, appointmentTime: e.target.value })} required />
              </div>
            </div>
            <div className="form-group">
              <label>Purpose / Topic</label>
              <textarea value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Submit Request</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
