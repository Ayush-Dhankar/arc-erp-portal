import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { DAYS_OF_WEEK, formatDate, toInputDate, getErrorMessage } from '../../utils/format';

export default function Schedules() {
  const [schedules, setSchedules] = useState([]);
  const [students, setStudents] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [methods, setMethods] = useState([]);
  const [studentFilter, setStudentFilter] = useState('');
  const [trainerFilter, setTrainerFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    sessionType: 'Individual',
    students: [],
    trainingMethod: '',
    trainer: '',
    isRecurring: true,
    date: toInputDate(new Date()),
    recurringDays: ['Monday'],
    startTime: '09:00',
    endTime: '10:00',
    notes: '',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [scRes, sRes, tRes, mRes] = await Promise.all([
        api.get('/schedules', {
          params: { studentId: studentFilter, trainerId: trainerFilter },
        }),
        api.get('/students'),
        api.get('/trainers'),
        api.get('/training-methods?status=Active'),
      ]);
      setSchedules(scRes.data);
      setStudents(sRes.data);
      setTrainers(tRes.data);
      setMethods(mRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [studentFilter, trainerFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      sessionType: 'Individual',
      students: students[0] ? [students[0]._id] : [],
      trainingMethod: methods[0]?._id || '',
      trainer: trainers[0]?._id || '',
      isRecurring: true,
      date: toInputDate(new Date()),
      recurringDays: ['Monday'],
      startTime: '09:00',
      endTime: '10:00',
      notes: '',
    });
    setError('');
    setShowModal(true);
  };

  const openEdit = (sc) => {
    setEditingId(sc._id);
    setForm({
      sessionType: sc.sessionType || 'Individual',
      students: (sc.students || []).map((s) => s._id || s),
      trainingMethod: sc.trainingMethod?._id || sc.trainingMethod || '',
      trainer: sc.trainer?._id || sc.trainer || '',
      isRecurring: Boolean(sc.isRecurring),
      date: toInputDate(sc.date),
      recurringDays: sc.recurringDays || [],
      startTime: sc.startTime || '09:00',
      endTime: sc.endTime || '10:00',
      notes: sc.notes || '',
    });
    setError('');
    setShowModal(true);
  };

  const toggleItem = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((x) => x !== value)
        : [...prev[field], value],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editingId) {
        await api.put(`/schedules/${editingId}`, form);
        setMessage('Schedule updated.');
      } else {
        await api.post('/schedules', form);
        setMessage('Schedule entry added.');
      }
      setShowModal(false);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const cancelSchedule = async (sc) => {
    if (!window.confirm('Cancel this scheduled session?')) return;
    try {
      await api.patch(`/schedules/${sc._id}/cancel`);
      setMessage('Schedule cancelled.');
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Individual Training Schedule</h2>
          <div className="page-subtitle">
            Prevents overlapping schedules for the same student or trainer
          </div>
        </div>
        <button className="btn" onClick={openAdd}>+ Add Schedule</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && !showModal && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <select value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)}>
          <option value="">All Students</option>
          {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
        </select>
        <select value={trainerFilter} onChange={(e) => setTrainerFilter(e.target.value)}>
          <option value="">All Trainers</option>
          {trainers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
        </select>
      </div>

      <div className="panel">
        <div className="panel-header">Timetable Entries</div>
        <div className="panel-body">
          {loading ? (
            <p>Loading schedules...</p>
          ) : schedules.length === 0 ? (
            <p className="muted">No schedules found.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Days / Date</th>
                    <th>Student(s)</th>
                    <th>Training Method</th>
                    <th>Trainer</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {schedules.map((sc) => (
                    <tr key={sc._id}>
                      <td><strong>{sc.startTime} - {sc.endTime}</strong></td>
                      <td>{sc.isRecurring ? (sc.recurringDays || []).join(', ') : formatDate(sc.date)}</td>
                      <td>{(sc.students || []).map((s) => s.name).join(', ')}</td>
                      <td>{sc.trainingMethod?.name}</td>
                      <td>{sc.trainer?.name}</td>
                      <td>{sc.sessionType}</td>
                      <td><StatusBadge status={sc.status} /></td>
                      <td>
                        <div className="btn-group">
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(sc)}>Edit</button>
                          {sc.status !== 'Cancelled' && (
                            <button className="btn btn-danger btn-sm" onClick={() => cancelSchedule(sc)}>Cancel</button>
                          )}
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

      {showModal && (
        <Modal title={editingId ? 'Edit Schedule' : 'Add Training Schedule'} onClose={() => setShowModal(false)}>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Session Type</label>
                <select value={form.sessionType} onChange={(e) => setForm({ ...form, sessionType: e.target.value })}>
                  <option value="Individual">Individual</option>
                  <option value="Group">Group</option>
                </select>
              </div>
              <div className="form-group">
                <label>Training Method *</label>
                <select value={form.trainingMethod} onChange={(e) => setForm({ ...form, trainingMethod: e.target.value })} required>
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
                <label>Schedule Kind</label>
                <select
                  value={form.isRecurring ? 'recurring' : 'single'}
                  onChange={(e) => setForm({ ...form, isRecurring: e.target.value === 'recurring' })}
                >
                  <option value="recurring">Recurring Weekly</option>
                  <option value="single">Single Specific Date</option>
                </select>
              </div>
              <div className="form-group">
                <label>Start Time *</label>
                <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>End Time *</label>
                <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required />
              </div>

              {form.isRecurring ? (
                <div className="form-group full">
                  <label>Recurring Days *</label>
                  <div className="checkbox-grid">
                    {DAYS_OF_WEEK.map((d) => (
                      <label key={d} className="checkbox-item">
                        <input type="checkbox" checked={form.recurringDays.includes(d)} onChange={() => toggleItem('recurringDays', d)} />
                        {d}
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="form-group full">
                  <label>Date *</label>
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
                </div>
              )}

              <div className="form-group full">
                <label>Student(s) *</label>
                <div className="checkbox-grid">
                  {students.map((s) => (
                    <label key={s._id} className="checkbox-item">
                      <input type="checkbox" checked={form.students.includes(s._id)} onChange={() => toggleItem('students', s._id)} />
                      {s.name} ({s.studentId})
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group full">
                <label>Notes</label>
                <input type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Save Schedule</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
