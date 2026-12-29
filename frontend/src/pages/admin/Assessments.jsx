import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import InteractiveAssessment from '../../components/InteractiveAssessment';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function Assessments() {
  const [assessments, setAssessments] = useState([]);
  const [students, setStudents] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [studentFilter, setStudentFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showWizard, setShowWizard] = useState(false);
  const [viewRecord, setViewRecord] = useState(null);
  const [allocateTarget, setAllocateTarget] = useState(null);
  const [selectedSpecIds, setSelectedSpecIds] = useState([]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [aRes, sRes, spRes] = await Promise.all([
        api.get('/assessments', { params: { studentId: studentFilter } }),
        api.get('/students'),
        api.get('/specialists'),
      ]);
      setAssessments(aRes.data);
      setStudents(sRes.data);
      setSpecialists(spRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [studentFilter]);

  const openAllocate = (a) => {
    setAllocateTarget(a);
    const recIds = (a.recommendations || [])
      .map((r) => r.specialist?._id || r.specialist)
      .filter(Boolean);
    const existingIds = (a.student?.assignedSpecialists || []).map((id) => id._id || id);
    setSelectedSpecIds(Array.from(new Set([...recIds, ...existingIds])));
  };

  const confirmAllocate = async () => {
    if (selectedSpecIds.length === 0) {
      setError('Please select at least one specialist.');
      return;
    }
    try {
      await api.post(`/assessments/${allocateTarget._id}/allocate`, {
        specialistIds: selectedSpecIds,
      });
      setMessage('Specialist allocation confirmed. Notifications sent to specialist(s) and parent.');
      setAllocateTarget(null);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleSpec = (id) => {
    setSelectedSpecIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Assessments &amp; Specialist Allocation</h2>
          <div className="page-subtitle">Review functional scores, specialist recommendations &amp; allocate care team</div>
        </div>
        <button className="btn" onClick={() => setShowWizard(true)}>+ New Interactive Assessment</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <select value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)}>
          <option value="">All Students</option>
          {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
        </select>
      </div>

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading assessments...</p>
          ) : assessments.length === 0 ? (
            <p className="muted">No assessments found.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Student</th>
                    <th>Type / By</th>
                    <th>Date</th>
                    <th>Overall Score</th>
                    <th>Recommended Specialists</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assessments.map((a) => (
                    <tr key={a._id}>
                      <td>{a.assessmentId}</td>
                      <td><strong>{a.student?.name}</strong></td>
                      <td>{a.assessmentType}<div className="muted">by {a.submittedByRole || 'admin'}</div></td>
                      <td>{formatDate(a.assessmentDate)}</td>
                      <td><strong>{a.overallScore !== null && a.overallScore !== undefined ? `${a.overallScore}%` : '—'}</strong></td>
                      <td>
                        {(a.recommendations || []).length === 0 ? '—' : (
                          a.recommendations.map((r, i) => (
                            <div key={i} style={{ fontSize: '12px' }}>
                              {r.specialization}: {r.specialist?.name || 'Unmatched'} {r.allocated && <span className="badge badge-green">Assigned</span>}
                            </div>
                          ))
                        )}
                      </td>
                      <td><StatusBadge status={a.status} /></td>
                      <td>
                        <div className="btn-group">
                          <button className="btn btn-secondary btn-sm" onClick={() => setViewRecord(a)}>Results</button>
                          {a.status !== 'Draft' && (
                            <button className="btn btn-sm" onClick={() => openAllocate(a)}>Allocate Specialist</button>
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

      {showWizard && (
        <Modal title="Interactive Functional Support Assessment" onClose={() => setShowWizard(false)} wide>
          <InteractiveAssessment
            students={students}
            assessmentType="Initial"
            role="admin"
            onCancel={() => setShowWizard(false)}
            onSaved={() => {
              setShowWizard(false);
              setMessage('Assessment saved.');
              loadAll();
            }}
          />
        </Modal>
      )}

      {viewRecord && (
        <Modal title={`Results: ${viewRecord.assessmentId} — ${viewRecord.student?.name}`} onClose={() => setViewRecord(null)} wide>
          <div className="detail-grid" style={{ marginBottom: '12px' }}>
            <div className="detail-item"><strong>Overall Functional Score</strong>{viewRecord.overallScore !== null ? `${viewRecord.overallScore}%` : '—'}</div>
            <div className="detail-item"><strong>Date / Type</strong>{formatDate(viewRecord.assessmentDate)} ({viewRecord.assessmentType})</div>
            <div className="detail-item"><strong>Strengths</strong>{viewRecord.strengths || '—'}</div>
            <div className="detail-item"><strong>Support Areas</strong>{viewRecord.areasRequiringSupport || '—'}</div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><strong>Observations</strong>{viewRecord.observations || '—'}</div>
          </div>

          {(viewRecord.categoryScores || []).length > 0 && (
            <div className="panel">
              <div className="panel-header">Category-wise Functional Scores</div>
              <div className="panel-body">
                <table className="erp-table">
                  <thead><tr><th>Category</th><th>Score</th><th>Support Level</th><th>Mapped Specialist</th></tr></thead>
                  <tbody>
                    {viewRecord.categoryScores.map((c) => (
                      <tr key={c.category}>
                        <td>{c.category}</td>
                        <td>{c.percentage !== null ? `${c.percentage}% (${c.score}/${c.maxScore})` : '—'}</td>
                        <td><StatusBadge status={c.supportLevel} /></td>
                        <td>{c.specialistMapping || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(viewRecord.recommendations || []).length > 0 && (
            <div className="panel">
              <div className="panel-header">Recommended Specialists &amp; Reason</div>
              <div className="panel-body">
                <table className="erp-table">
                  <thead><tr><th>Specialization</th><th>Suggested Doctor</th><th>Reason</th><th>Availability / Workload</th></tr></thead>
                  <tbody>
                    {viewRecord.recommendations.map((r, i) => (
                      <tr key={i}>
                        <td>{r.specialization}</td>
                        <td>{r.specialist?.name || '—'}</td>
                        <td>{r.reason}</td>
                        <td>{r.availabilitySummary}<div className="muted">Workload: {r.activeWorkload}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Modal>
      )}

      {allocateTarget && (
        <Modal title={`Allocate Specialists for ${allocateTarget.student?.name}`} onClose={() => setAllocateTarget(null)} wide>
          <div className="alert alert-info">
            Confirm specialist assignment based on assessment <strong>{allocateTarget.assessmentId}</strong>.
            Assigned specialists will immediately see this student and their assessment results.
          </div>

          {(allocateTarget.recommendations || []).length > 0 && (
            <div className="panel">
              <div className="panel-header">System Recommendations</div>
              <div className="panel-body">
                <table className="erp-table">
                  <thead><tr><th>Specialization</th><th>Recommended</th><th>Reason</th><th>Match / Workload</th></tr></thead>
                  <tbody>
                    {allocateTarget.recommendations.map((r, i) => (
                      <tr key={i}>
                        <td>{r.specialization}</td>
                        <td>{r.specialist?.name || 'None available'}</td>
                        <td>{r.reason}</td>
                        <td>{r.matchScore}/100 ({r.activeWorkload} students)</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="form-group">
            <label>Select Specialist(s) to Assign</label>
            <div className="checkbox-grid" style={{ maxHeight: '220px' }}>
              {specialists.map((sp) => (
                <label key={sp._id} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={selectedSpecIds.includes(sp._id)}
                    onChange={() => toggleSpec(sp._id)}
                  />
                  {sp.name} — {sp.specialization} (workload: {sp.activeWorkload ?? 0}/{sp.maxActiveStudents || 12})
                </label>
              ))}
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setAllocateTarget(null)}>Cancel</button>
            <button type="button" className="btn btn-success" onClick={confirmAllocate}>Confirm Specialist Allocation</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
