import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, toInputDate, getErrorMessage } from '../../utils/format';

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  relationship: 'Parent',
  address: '',
  linkedStudents: [],
  authorizationDetails: '',
  consentRecorded: true,
  consentDate: toInputDate(new Date()),
  createLogin: true,
  password: '',
};

export default function Parents() {
  const [parents, setParents] = useState([]);
  const [students, setStudents] = useState([]);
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
      const [pRes, sRes] = await Promise.all([
        api.get('/parents', { params: { search } }),
        api.get('/students'),
      ]);
      setParents(pRes.data);
      setStudents(sRes.data);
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

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name || '',
      email: p.email || '',
      phone: p.phone || '',
      relationship: p.relationship || 'Parent',
      address: p.address || '',
      linkedStudents: (p.linkedStudents || []).map((s) => s._id || s),
      authorizationDetails: p.authorizationDetails || '',
      consentRecorded: Boolean(p.consentRecorded),
      consentDate: toInputDate(p.consentDate),
      createLogin: !p.user,
      password: '',
    });
    setError('');
    setShowModal(true);
  };

  const toggleStudent = (id) => {
    setForm((prev) => ({
      ...prev,
      linkedStudents: prev.linkedStudents.includes(id)
        ? prev.linkedStudents.filter((x) => x !== id)
        : [...prev.linkedStudents, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editingId) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await api.put(`/parents/${editingId}`, payload);
        setMessage('Parent record updated.');
      } else {
        await api.post('/parents', form);
        setMessage('Parent account created successfully.');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleStatus = async (p) => {
    const next = p.status === 'Active' ? 'Inactive' : 'Active';
    if (!window.confirm(`${next === 'Inactive' ? 'Deactivate' : 'Activate'} ${p.name}?`)) return;
    try {
      await api.patch(`/parents/${p._id}/status`, { status: next });
      setMessage(`Parent account set to ${next}.`);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Parent Management</h2>
          <div className="page-subtitle">
            Manage parent accounts, consent authorization, linked students &amp; login credentials
          </div>
        </div>
        <button className="btn" onClick={openAdd}>+ Add Parent</button>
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
          placeholder="Search name, email, ID or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '260px' }}
        />
        <button type="submit" className="btn btn-secondary btn-sm">Search</button>
      </form>

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading parents...</p>
          ) : parents.length === 0 ? (
            <p className="muted">No parents registered.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Parent ID</th>
                    <th>Name</th>
                    <th>Contact</th>
                    <th>Relation</th>
                    <th>Linked Student(s)</th>
                    <th>Consent / Auth</th>
                    <th>Login</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {parents.map((p) => (
                    <tr key={p._id}>
                      <td>{p.parentId}</td>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.email}<div className="muted">{p.phone}</div></td>
                      <td>{p.relationship}</td>
                      <td>{(p.linkedStudents || []).map((s) => `${s.name} (${s.studentId})`).join(', ') || '—'}</td>
                      <td>
                        {p.consentRecorded ? (
                          <span className="badge badge-green">Consent Recorded</span>
                        ) : (
                          <span className="badge badge-yellow">Pending Consent</span>
                        )}
                        {p.consentDate && <div className="muted">{formatDate(p.consentDate)}</div>}
                      </td>
                      <td>{p.user ? 'Active Login' : 'No Login'}</td>
                      <td><StatusBadge status={p.status} /></td>
                      <td>
                        <div className="btn-group">
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>Edit</button>
                          <button
                            className={`btn btn-sm ${p.status === 'Active' ? 'btn-danger' : 'btn-success'}`}
                            onClick={() => toggleStatus(p)}
                          >
                            {p.status === 'Active' ? 'Deactivate' : 'Activate'}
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
        <Modal title={editingId ? 'Edit Parent Account' : 'Add Parent & Create Login'} onClose={() => setShowModal(false)}>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Full Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Email (Login Username) *</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Phone Number *</label>
                <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Relationship with Student *</label>
                <select value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })}>
                  <option>Father</option>
                  <option>Mother</option>
                  <option>Guardian</option>
                  <option>Sibling</option>
                  <option>Parent</option>
                  <option>Authorized Representative</option>
                </select>
              </div>
              <div className="form-group full">
                <label>Address</label>
                <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Link Authorized Adult Student(s)</label>
                <div className="checkbox-grid">
                  {students.length === 0 && <span className="muted">No students yet.</span>}
                  {students.map((s) => (
                    <label key={s._id} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={form.linkedStudents.includes(s._id)}
                        onChange={() => toggleStudent(s._id)}
                      />
                      {s.name} ({s.studentId})
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="checkbox-item" style={{ marginTop: '20px' }}>
                  <input
                    type="checkbox"
                    checked={form.consentRecorded}
                    onChange={(e) => setForm({ ...form, consentRecorded: e.target.checked })}
                  />
                  Adult Consent / Authorization Recorded
                </label>
              </div>
              <div className="form-group">
                <label>Consent Date</label>
                <input type="date" value={form.consentDate} onChange={(e) => setForm({ ...form, consentDate: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Authorized Access Details (Consent Form Ref / Scope)</label>
                <textarea
                  value={form.authorizationDetails}
                  onChange={(e) => setForm({ ...form, authorizationDetails: e.target.value })}
                  placeholder="Record consent reference or guardian authorization details."
                />
              </div>

              {!editingId && (
                <div className="form-group">
                  <label className="checkbox-item" style={{ marginTop: '6px' }}>
                    <input
                      type="checkbox"
                      checked={form.createLogin}
                      onChange={(e) => setForm({ ...form, createLogin: e.target.checked })}
                    />
                    Create Parent Login Account
                  </label>
                </div>
              )}

              {(form.createLogin || editingId) && (
                <div className="form-group">
                  <label>
                    {editingId ? 'Reset Password (optional, min 6 chars)' : 'Initial Login Password * (min 6 chars)'}
                  </label>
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
              <button type="submit" className="btn">{editingId ? 'Save Changes' : 'Save Parent'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
