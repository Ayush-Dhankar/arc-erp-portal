import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, toInputDate, getErrorMessage } from '../../utils/format';

const EMPTY_FORM = {
  name: '',
  dateOfBirth: '',
  gender: 'Male',
  contactDetails: {
    phone: '',
    email: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
  },
  admissionDate: toInputDate(new Date()),
  existingMedicalDiagnosis: '',
  medicalHistory: '',
  previousTrainingHistory: '',
  interestsAndAbilities: '',
  supportRequirements: '',
  parents: [],
  assignedSpecialists: [],
  assignedTrainers: [],
  status: 'Active',
};

export default function Students() {
  const [students, setStudents] = useState([]);
  const [parents, setParents] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [onboardingFilter, setOnboardingFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [stRes, paRes, spRes, trRes] = await Promise.all([
        api.get('/students', {
          params: { search, status: statusFilter, onboardingStatus: onboardingFilter },
        }),
        api.get('/parents'),
        api.get('/specialists'),
        api.get('/trainers'),
      ]);
      setStudents(stRes.data);
      setParents(paRes.data);
      setSpecialists(spRes.data);
      setTrainers(trRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter, onboardingFilter]);

  const handleOnboarding = async (st, nextStatus) => {
    const notes = window.prompt(`Optional notes for setting ${st.name} to ${nextStatus}:`, '');
    if (notes === null) return;
    try {
      await api.patch(`/students/${st._id}/onboarding`, {
        onboardingStatus: nextStatus,
        approvalNotes: notes,
      });
      setMessage(`${st.name}'s onboarding status updated to ${nextStatus}.`);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowModal(true);
  };

  const openEdit = (st) => {
    setEditingId(st._id);
    setForm({
      name: st.name || '',
      dateOfBirth: toInputDate(st.dateOfBirth),
      gender: st.gender || 'Male',
      contactDetails: {
        phone: st.contactDetails?.phone || '',
        email: st.contactDetails?.email || '',
        address: st.contactDetails?.address || '',
        emergencyContactName: st.contactDetails?.emergencyContactName || '',
        emergencyContactPhone: st.contactDetails?.emergencyContactPhone || '',
      },
      admissionDate: toInputDate(st.admissionDate),
      existingMedicalDiagnosis: st.existingMedicalDiagnosis || '',
      medicalHistory: st.medicalHistory || '',
      previousTrainingHistory: st.previousTrainingHistory || '',
      interestsAndAbilities: st.interestsAndAbilities || '',
      supportRequirements: st.supportRequirements || '',
      parents: (st.parents || []).map((p) => p._id || p),
      assignedSpecialists: (st.assignedSpecialists || []).map((s) => s._id || s),
      assignedTrainers: (st.assignedTrainers || []).map((t) => t._id || t),
      status: st.status || 'Active',
    });
    setError('');
    setShowModal(true);
  };

  const toggleMulti = (field, id) => {
    setForm((prev) => {
      const list = prev[field] || [];
      return {
        ...prev,
        [field]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editingId) {
        await api.put(`/students/${editingId}`, form);
        setMessage('Student updated successfully.');
      } else {
        await api.post('/students', form);
        setMessage('Student registered successfully.');
      }
      setShowModal(false);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleStatus = async (st) => {
    const next = st.status === 'Active' ? 'Inactive' : 'Active';
    if (!window.confirm(`Set ${st.name} to ${next}?`)) return;
    try {
      await api.patch(`/students/${st._id}/status`, { status: next });
      setMessage(`Student status updated to ${next}.`);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Students &amp; Onboarding Review</h2>
          <div className="page-subtitle">Autistic adults aged 18 and above &middot; Review parent onboarding applications</div>
        </div>
        <button className="btn" onClick={openAdd}>+ Add Student</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && !showModal && <div className="alert alert-error">{error}</div>}

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          loadAll();
        }}
      >
        <input
          type="text"
          placeholder="Search name or Student ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '240px' }}
        />
        <select value={onboardingFilter} onChange={(e) => setOnboardingFilter(e.target.value)}>
          <option value="">All Onboarding States</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="Approved">Approved</option>
          <option value="Needs Info">Needs Info</option>
          <option value="Rejected">Rejected</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
        <button type="submit" className="btn btn-secondary btn-sm">Search</button>
      </form>

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading students...</p>
          ) : students.length === 0 ? (
            <p className="muted">No students found.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Age</th>
                    <th>Onboarding</th>
                    <th>Parents</th>
                    <th>Assigned Specialists</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((st) => (
                    <tr key={st._id}>
                      <td>{st.studentId}</td>
                      <td><strong>{st.name}</strong><div className="muted">{formatDate(st.admissionDate)}</div></td>
                      <td>{st.age} yrs</td>
                      <td><StatusBadge status={st.onboardingStatus || 'Approved'} /></td>
                      <td>{(st.parents || []).map((p) => p.name).join(', ') || '—'}</td>
                      <td>{(st.assignedSpecialists || []).map((s) => `${s.name} (${s.specialization})`).join(', ') || '—'}</td>
                      <td><StatusBadge status={st.status} /></td>
                      <td>
                        <div className="btn-group">
                          <Link className="btn btn-secondary btn-sm" to={`/admin/students/${st._id}`}>View</Link>
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(st)}>Edit</button>
                          {st.onboardingStatus === 'Pending Approval' && (
                            <>
                              <button className="btn btn-success btn-sm" onClick={() => handleOnboarding(st, 'Approved')}>Approve</button>
                              <button className="btn btn-secondary btn-sm" onClick={() => handleOnboarding(st, 'Needs Info')}>Needs Info</button>
                            </>
                          )}
                          <button
                            className={`btn btn-sm ${st.status === 'Active' ? 'btn-danger' : 'btn-success'}`}
                            onClick={() => toggleStatus(st)}
                          >
                            {st.status === 'Active' ? 'Deactivate' : 'Activate'}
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
        <Modal
          title={editingId ? 'Edit Student & Allocations' : 'Register Adult Student (18+)'}
          onClose={() => setShowModal(false)}
          wide
        >
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Full Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Date of Birth * (18+)</label>
                <input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Gender *</label>
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option>Male</option><option>Female</option><option>Non-binary</option><option>Prefer not to say</option><option>Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Admission Date</label>
                <input type="date" value={form.admissionDate} onChange={(e) => setForm({ ...form, admissionDate: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input type="text" value={form.contactDetails.phone} onChange={(e) => setForm({ ...form, contactDetails: { ...form.contactDetails, phone: e.target.value } })} />
              </div>
              <div className="form-group">
                <label>Address</label>
                <input type="text" value={form.contactDetails.address} onChange={(e) => setForm({ ...form, contactDetails: { ...form.contactDetails, address: e.target.value } })} />
              </div>
              <div className="form-group full">
                <label>Existing Medical Diagnosis</label>
                <input type="text" value={form.existingMedicalDiagnosis} onChange={(e) => setForm({ ...form, existingMedicalDiagnosis: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Medical History</label>
                <textarea value={form.medicalHistory} onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Interests &amp; Abilities</label>
                <textarea value={form.interestsAndAbilities} onChange={(e) => setForm({ ...form, interestsAndAbilities: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Support Requirements</label>
                <textarea value={form.supportRequirements} onChange={(e) => setForm({ ...form, supportRequirements: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Link Authorized Parents</label>
                <div className="checkbox-grid">
                  {parents.map((p) => (
                    <label key={p._id} className="checkbox-item">
                      <input type="checkbox" checked={form.parents.includes(p._id)} onChange={() => toggleMulti('parents', p._id)} />
                      {p.name} ({p.parentId})
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group full">
                <label>Assign Specialist Doctors</label>
                <div className="checkbox-grid">
                  {specialists.map((s) => (
                    <label key={s._id} className="checkbox-item">
                      <input type="checkbox" checked={form.assignedSpecialists.includes(s._id)} onChange={() => toggleMulti('assignedSpecialists', s._id)} />
                      {s.name} ({s.specialization})
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group full">
                <label>Assign Trainers</label>
                <div className="checkbox-grid">
                  {trainers.map((t) => (
                    <label key={t._id} className="checkbox-item">
                      <input type="checkbox" checked={form.assignedTrainers.includes(t._id)} onChange={() => toggleMulti('assignedTrainers', t._id)} />
                      {t.name}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">{editingId ? 'Save Changes' : 'Register Student'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
