import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { DAYS_OF_WEEK, getErrorMessage } from '../../utils/format';

const SPECIALIZATIONS = [
  'Psychiatrist',
  'Psychologist',
  'Occupational Therapist',
  'Speech Therapist',
  'Physiotherapist',
  'Special Educator',
  'Vocational Specialist',
  'General Physician',
  'Other',
];

const EMPTY_FORM = {
  name: '',
  specialization: 'Speech Therapist',
  qualification: '',
  experience: '',
  phone: '',
  email: '',
  availableDays: [],
  availableTimings: '',
  maxActiveStudents: 12,
  notes: '',
  createLogin: true,
  password: '',
};

export default function Specialists() {
  const [specialists, setSpecialists] = useState([]);
  const [search, setSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/specialists', {
        params: { search, specialization: specFilter },
      });
      setSpecialists(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [specFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowModal(true);
  };

  const openEdit = (sp) => {
    setEditingId(sp._id);
    setForm({
      name: sp.name || '',
      specialization: sp.specialization || 'Speech Therapist',
      qualification: sp.qualification || '',
      experience: sp.experience || '',
      phone: sp.phone || '',
      email: sp.email || '',
      availableDays: sp.availableDays || [],
      availableTimings: sp.availableTimings || '',
      maxActiveStudents: sp.maxActiveStudents || 12,
      notes: sp.notes || '',
      createLogin: !sp.user,
      password: '',
    });
    setError('');
    setShowModal(true);
  };

  const toggleDay = (day) => {
    setForm((prev) => ({
      ...prev,
      availableDays: prev.availableDays.includes(day)
        ? prev.availableDays.filter((d) => d !== day)
        : [...prev.availableDays, day],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const payload = { ...form };
      if (editingId && !payload.password) delete payload.password;
      if (editingId) {
        await api.put(`/specialists/${editingId}`, payload);
        setMessage('Specialist updated.');
      } else {
        await api.post('/specialists', payload);
        setMessage('Specialist added.');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleStatus = async (sp) => {
    const next = sp.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.patch(`/specialists/${sp._id}/status`, { status: next });
      setMessage(`Specialist marked ${next}.`);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Doctors &amp; Specialists</h2>
          <div className="page-subtitle">Manage specialist directory, independent login accounts &amp; current workload</div>
        </div>
        <button className="btn" onClick={openAdd}>+ Add Specialist</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && !showModal && <div className="alert alert-error">{error}</div>}

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          loadData();
        }}
      >
        <input type="text" placeholder="Search name or Doctor ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={specFilter} onChange={(e) => setSpecFilter(e.target.value)}>
          <option value="">All Specializations</option>
          {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button type="submit" className="btn btn-secondary btn-sm">Search</button>
      </form>

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading specialists...</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Specialization</th>
                    <th>Contact / Login</th>
                    <th>Availability</th>
                    <th>Workload</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {specialists.map((sp) => (
                    <tr key={sp._id}>
                      <td>{sp.doctorId}</td>
                      <td><strong>{sp.name}</strong><div className="muted">{sp.qualification}</div></td>
                      <td>{sp.specialization}</td>
                      <td>
                        {sp.email || '—'}
                        <div className="muted">{sp.user ? 'Login Enabled' : 'No Login'}</div>
                      </td>
                      <td>{(sp.availableDays || []).join(', ') || '—'}<div className="muted">{sp.availableTimings}</div></td>
                      <td>{sp.activeWorkload ?? 0} / {sp.maxActiveStudents || 12} students</td>
                      <td><StatusBadge status={sp.status} /></td>
                      <td>
                        <div className="btn-group">
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(sp)}>Edit / Login</button>
                          <button
                            className={`btn btn-sm ${sp.status === 'Active' ? 'btn-danger' : 'btn-success'}`}
                            onClick={() => toggleStatus(sp)}
                          >
                            {sp.status === 'Active' ? 'Deactivate' : 'Activate'}
                          </button>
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
        <Modal title={editingId ? 'Edit Specialist & Login Account' : 'Add Specialist & Create Login'} onClose={() => setShowModal(false)}>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Specialization *</label>
                <select value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })}>
                  {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Qualification *</label>
                <input type="text" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Experience</label>
                <input type="text" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Phone *</label>
                <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Email (Login Username) *</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required={form.createLogin} />
              </div>
              <div className="form-group">
                <label>Max Active Students</label>
                <input type="number" min="1" value={form.maxActiveStudents} onChange={(e) => setForm({ ...form, maxActiveStudents: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Available Timings</label>
                <input type="text" value={form.availableTimings} onChange={(e) => setForm({ ...form, availableTimings: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Available Days</label>
                <div className="checkbox-grid">
                  {DAYS_OF_WEEK.map((day) => (
                    <label key={day} className="checkbox-item">
                      <input type="checkbox" checked={form.availableDays.includes(day)} onChange={() => toggleDay(day)} />
                      {day}
                    </label>
                  ))}
                </div>
              </div>
              {!editingId && (
                <div className="form-group">
                  <label className="checkbox-item" style={{ marginTop: '18px' }}>
                    <input type="checkbox" checked={form.createLogin} onChange={(e) => setForm({ ...form, createLogin: e.target.checked })} />
                    Create Specialist Login Account
                  </label>
                </div>
              )}
              {(form.createLogin || editingId) && (
                <div className="form-group">
                  <label>{editingId ? 'Set / Reset Login Password (optional, min 6)' : 'Initial Password * (min 6)'}</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required={!editingId && form.createLogin}
                    minLength={form.password ? 6 : undefined}
                  />
                </div>
              )}
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Save Specialist</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
