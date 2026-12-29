import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { DAYS_OF_WEEK, getErrorMessage } from '../../utils/format';

const EMPTY_FORM = {
  name: '',
  qualification: '',
  experience: '',
  trainingSpecialization: '',
  phone: '',
  email: '',
  availability: '',
  availableDays: [],
};

export default function Trainers() {
  const [trainers, setTrainers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/trainers', { params: { search } });
      setTrainers(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowModal(true);
  };

  const openEdit = (tr) => {
    setEditingId(tr._id);
    setForm({
      name: tr.name || '',
      qualification: tr.qualification || '',
      experience: tr.experience || '',
      trainingSpecialization: tr.trainingSpecialization || '',
      phone: tr.phone || '',
      email: tr.email || '',
      availability: tr.availability || '',
      availableDays: tr.availableDays || [],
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
      if (editingId) {
        await api.put(`/trainers/${editingId}`, form);
        setMessage('Trainer updated.');
      } else {
        await api.post('/trainers', form);
        setMessage('Trainer added.');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleStatus = async (tr) => {
    const next = tr.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.patch(`/trainers/${tr._id}/status`, { status: next });
      setMessage(`Trainer marked ${next}.`);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Trainer Management</h2>
          <div className="page-subtitle">Manage vocational, daily living, communication &amp; physical trainers</div>
        </div>
        <button className="btn" onClick={openAdd}>+ Add Trainer</button>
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
        <input
          type="text"
          placeholder="Search name, ID or specialization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="btn btn-secondary btn-sm">Search</button>
      </form>

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading trainers...</p>
          ) : trainers.length === 0 ? (
            <p className="muted">No trainers found.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Trainer ID</th>
                    <th>Name</th>
                    <th>Specialization</th>
                    <th>Qualification &amp; Exp.</th>
                    <th>Contact</th>
                    <th>Availability</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {trainers.map((tr) => (
                    <tr key={tr._id}>
                      <td>{tr.trainerId}</td>
                      <td><strong>{tr.name}</strong></td>
                      <td>{tr.trainingSpecialization}</td>
                      <td>{tr.qualification}<div className="muted">{tr.experience || '—'}</div></td>
                      <td>{tr.phone}<div className="muted">{tr.email || '—'}</div></td>
                      <td>{tr.availability || (tr.availableDays || []).join(', ') || '—'}</td>
                      <td><StatusBadge status={tr.status} /></td>
                      <td>
                        <div className="btn-group">
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(tr)}>Edit</button>
                          <button
                            className={`btn btn-sm ${tr.status === 'Active' ? 'btn-danger' : 'btn-success'}`}
                            onClick={() => toggleStatus(tr)}
                          >
                            {tr.status === 'Active' ? 'Deactivate' : 'Activate'}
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
        <Modal title={editingId ? 'Edit Trainer' : 'Add Trainer'} onClose={() => setShowModal(false)}>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Training Specialization *</label>
                <input type="text" value={form.trainingSpecialization} onChange={(e) => setForm({ ...form, trainingSpecialization: e.target.value })} required />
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
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Availability Notes</label>
                <input type="text" placeholder="e.g. Mon-Sat, 9:00 AM - 4:00 PM" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} />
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
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Save Trainer</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
