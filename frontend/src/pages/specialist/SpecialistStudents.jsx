import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function SpecialistStudents() {
  const [students, setStudents] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/students')
      .then((res) => setStudents(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const openProfile = async (id) => {
    try {
      const res = await api.get(`/students/${id}`);
      setProfile(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Assigned Students</h2>
          <div className="page-subtitle">You only see adult students explicitly assigned to you by Admin</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading assigned students...</p>
          ) : students.length === 0 ? (
            <p className="muted">No students assigned yet.</p>
          ) : (
            <table className="erp-table">
              <thead>
                <tr><th>ID</th><th>Name</th><th>Age / Gender</th><th>Interests</th><th>Support Requirements</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {students.map((st) => (
                  <tr key={st._id}>
                    <td>{st.studentId}</td>
                    <td><strong>{st.name}</strong></td>
                    <td>{st.age} yrs / {st.gender}</td>
                    <td>{st.interestsAndAbilities || '—'}</td>
                    <td>{st.supportRequirements || '—'}</td>
                    <td><StatusBadge status={st.status} /></td>
                    <td>
                      <div className="btn-group">
                        <button className="btn btn-secondary btn-sm" onClick={() => openProfile(st._id)}>History &amp; Profile</button>
                        <Link className="btn btn-sm" to={`/specialist/progress?studentId=${st._id}`}>Progress</Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {profile && (
        <Modal title={`Student Profile: ${profile.student.name} (${profile.student.studentId})`} onClose={() => setProfile(null)} wide>
          <div className="detail-grid" style={{ marginBottom: '12px' }}>
            <div className="detail-item"><strong>Age / Gender</strong>{profile.student.age} yrs / {profile.student.gender}</div>
            <div className="detail-item"><strong>Diagnosis</strong>{profile.student.existingMedicalDiagnosis || '—'}</div>
            <div className="detail-item"><strong>Medical History</strong>{profile.student.medicalHistory || '—'}</div>
            <div className="detail-item"><strong>Previous Training</strong>{profile.student.previousTrainingHistory || '—'}</div>
            <div className="detail-item"><strong>Interests &amp; Abilities</strong>{profile.student.interestsAndAbilities || '—'}</div>
            <div className="detail-item"><strong>Support Requirements</strong>{profile.student.supportRequirements || '—'}</div>
          </div>

          <h4 style={{ color: '#1b365d', marginBottom: '6px' }}>Assessment History ({profile.assessments.length})</h4>
          <table className="erp-table" style={{ marginBottom: '14px' }}>
            <thead><tr><th>ID</th><th>Date</th><th>Type</th><th>Score</th><th>Status</th></tr></thead>
            <tbody>
              {profile.assessments.map((a) => (
                <tr key={a._id}>
                  <td>{a.assessmentId}</td>
                  <td>{formatDate(a.assessmentDate)}</td>
                  <td>{a.assessmentType}</td>
                  <td>{a.overallScore !== null ? `${a.overallScore}%` : '—'}</td>
                  <td><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          <h4 style={{ color: '#1b365d', marginBottom: '6px' }}>Recent Sessions ({profile.sessions.length})</h4>
          <table className="erp-table">
            <thead><tr><th>Date</th><th>Activity</th><th>Attendance</th><th>Observations</th></tr></thead>
            <tbody>
              {profile.sessions.slice(0, 8).map((s) => (
                <tr key={s._id}>
                  <td>{formatDate(s.sessionDate)}</td>
                  <td>{s.trainingMethod?.name}</td>
                  <td><StatusBadge status={s.attendanceStatus} /></td>
                  <td>{s.performanceObservations || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Modal>
      )}
    </div>
  );
}
