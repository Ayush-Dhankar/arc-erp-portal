import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function ParentOnboarding() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    name: '',
    dateOfBirth: '',
    gender: 'Male',
    contactDetails: { phone: '', address: '', emergencyContactName: '', emergencyContactPhone: '' },
    existingMedicalDiagnosis: '',
    medicalHistory: '',
    previousTrainingHistory: '',
    interestsAndAbilities: '',
    supportRequirements: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/students');
      setStudents(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await api.post('/students/onboard', form);
      setMessage(
        `Student onboarding submitted (${res.data.studentId}). You can now complete the Initial Functional Assessment while admin reviews approval.`
      );
      setForm({
        name: '',
        dateOfBirth: '',
        gender: 'Male',
        contactDetails: { phone: '', address: '', emergencyContactName: '', emergencyContactPhone: '' },
        existingMedicalDiagnosis: '',
        medicalHistory: '',
        previousTrainingHistory: '',
        interestsAndAbilities: '',
        supportRequirements: '',
      });
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Student Onboarding</h2>
          <div className="page-subtitle">Submit details for an autistic adult student (aged 18 and above)</div>
        </div>
        <Link to="/parent/assessments" className="btn btn-secondary btn-sm">Go to Initial Assessment &rarr;</Link>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="panel-header">Your Onboarded Students</div>
        <div className="panel-body">
          {loading ? (
            <p>Loading...</p>
          ) : students.length === 0 ? (
            <p className="muted">No students submitted yet. Use the form below to onboard your adult student.</p>
          ) : (
            <table className="erp-table">
              <thead><tr><th>ID</th><th>Name</th><th>Age</th><th>Submitted</th><th>Onboarding Status</th><th>Notes</th></tr></thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s._id}>
                    <td>{s.studentId}</td>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.age} yrs</td>
                    <td>{formatDate(s.createdAt)}</td>
                    <td><StatusBadge status={s.onboardingStatus || 'Approved'} /></td>
                    <td>{s.approvalNotes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">Submit New Student Onboarding Application</div>
        <div className="panel-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Student Full Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Date of Birth * (must be 18+)</label>
                <input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option>Male</option><option>Female</option><option>Non-binary</option><option>Prefer not to say</option><option>Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Contact Phone</label>
                <input type="text" value={form.contactDetails.phone} onChange={(e) => setForm({ ...form, contactDetails: { ...form.contactDetails, phone: e.target.value } })} />
              </div>
              <div className="form-group full">
                <label>Address</label>
                <input type="text" value={form.contactDetails.address} onChange={(e) => setForm({ ...form, contactDetails: { ...form.contactDetails, address: e.target.value } })} />
              </div>
              <div className="form-group full">
                <label>Existing Medical Diagnosis (optional)</label>
                <input type="text" value={form.existingMedicalDiagnosis} onChange={(e) => setForm({ ...form, existingMedicalDiagnosis: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Medical History &amp; Sensory Notes</label>
                <textarea value={form.medicalHistory} onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Previous Training History</label>
                <textarea value={form.previousTrainingHistory} onChange={(e) => setForm({ ...form, previousTrainingHistory: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Interests &amp; Abilities</label>
                <textarea value={form.interestsAndAbilities} onChange={(e) => setForm({ ...form, interestsAndAbilities: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Daily Support Requirements</label>
                <textarea value={form.supportRequirements} onChange={(e) => setForm({ ...form, supportRequirements: e.target.value })} />
              </div>
            </div>
            <button type="submit" className="btn">Submit Onboarding Application</button>
          </form>
        </div>
      </div>
    </div>
  );
}
