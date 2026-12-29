import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function ParentStudentProfile() {
  const [students, setStudents] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/parent')
      .then((res) => setStudents(res.data.students || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading student profile...</p>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Authorized Student Profile</h2>
          <div className="page-subtitle">Read-only profile, assigned specialists &amp; trainers</div>
        </div>
      </div>

      {students.length === 0 ? (
        <div className="alert alert-info">No authorized student linked to your account.</div>
      ) : (
        students.map((st) => (
          <div key={st._id}>
            <div className="panel">
              <div className="panel-header">
                <span>{st.name} ({st.studentId})</span>
                <StatusBadge status={st.status} />
              </div>
              <div className="panel-body detail-grid">
                <div className="detail-item"><strong>Age / Gender</strong>{st.age} yrs / {st.gender}</div>
                <div className="detail-item"><strong>Admission Date</strong>{formatDate(st.admissionDate)}</div>
                <div className="detail-item"><strong>Interests &amp; Abilities</strong>{st.interestsAndAbilities || '—'}</div>
                <div className="detail-item"><strong>Support Requirements</strong>{st.supportRequirements || '—'}</div>
                <div className="detail-item"><strong>Previous Training</strong>{st.previousTrainingHistory || '—'}</div>
                <div className="detail-item"><strong>Diagnosis</strong>{st.existingMedicalDiagnosis || '—'}</div>
              </div>
            </div>

            <div className="two-col">
              <div className="panel">
                <div className="panel-header">Assigned Specialist Doctors</div>
                <div className="panel-body">
                  {(st.assignedSpecialists || []).length === 0 ? (
                    <p className="muted">None assigned yet.</p>
                  ) : (
                    <table className="erp-table">
                      <thead><tr><th>Name</th><th>Specialization</th><th>Availability</th></tr></thead>
                      <tbody>
                        {st.assignedSpecialists.map((sp) => (
                          <tr key={sp._id}>
                            <td><strong>{sp.name}</strong><div className="muted">{sp.qualification}</div></td>
                            <td>{sp.specialization}</td>
                            <td>{(sp.availableDays || []).join(', ')}<div className="muted">{sp.availableTimings}</div></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">Assigned Trainers</div>
                <div className="panel-body">
                  {(st.assignedTrainers || []).length === 0 ? (
                    <p className="muted">None assigned yet.</p>
                  ) : (
                    <table className="erp-table">
                      <thead><tr><th>Name</th><th>Specialization</th><th>Availability</th></tr></thead>
                      <tbody>
                        {st.assignedTrainers.map((tr) => (
                          <tr key={tr._id}>
                            <td><strong>{tr.name}</strong><div className="muted">{tr.qualification}</div></td>
                            <td>{tr.trainingSpecialization}</td>
                            <td>{tr.availability || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
