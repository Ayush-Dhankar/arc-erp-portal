import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/format';

export default function RegisterParent() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    relationship: 'Parent',
    address: '',
    password: '',
    consentRecorded: true,
    authorizationDetails: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.consentRecorded) {
      setError('Please confirm adult student consent / authorization to register.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/auth/register-parent', form);
      setSession(res.data.token, res.data.user);
      navigate('/parent/onboarding', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-box" style={{ maxWidth: '520px' }}>
        <h1 className="login-title">Parent Registration</h1>
        <p className="login-subtitle">
          Create a parent account to onboard your adult student (18+) and complete the initial functional assessment.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Full Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Email Address *</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Phone Number *</label>
              <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Relationship</label>
              <select value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })}>
                <option>Father</option>
                <option>Mother</option>
                <option>Guardian</option>
                <option>Sibling</option>
                <option>Parent</option>
              </select>
            </div>
            <div className="form-group full">
              <label>Address</label>
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="form-group full">
              <label>Password * (min 6 characters)</label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
            </div>
            <div className="form-group full">
              <label className="checkbox-item">
                <input
                  type="checkbox"
                  checked={form.consentRecorded}
                  onChange={(e) => setForm({ ...form, consentRecorded: e.target.checked })}
                />
                I confirm adult student consent / authorization for accessing records.
              </label>
            </div>
          </div>
          <button type="submit" className="btn" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Register & Continue to Onboarding'}
          </button>
        </form>

        <div className="login-note" style={{ textAlign: 'center' }}>
          Already have an account? <Link to="/login"><strong>Back to Login</strong></Link>
        </div>
      </div>
    </div>
  );
}
