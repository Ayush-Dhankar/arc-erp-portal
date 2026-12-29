import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import InteractiveAssessment from '../../components/InteractiveAssessment';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function ParentAssessments() {
  const [assessments, setAssessments] = useState([]);
  const [students, setStudents] = useState([]);
  const [viewItem, setViewItem] = useState(null);
  const [showWizard, setShowWizard] = useState(false);
  const [resumeDraft, setResumeDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [aRes, sRes] = await Promise.all([
        api.get('/assessments'),
        api.get('/students'),
      ]);
      setAssessments(aRes.data);
      setStudents(sRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openNew = () => {
    setResumeDraft(null);
    setShowWizard(true);
  };

  const openResume = (draft) => {
    setResumeDraft(draft);
    setShowWizard(true);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Initial Functional Assessment &amp; Results</h2>
          <div className="page-subtitle">
            Complete the interactive questionnaire (save &amp; resume anytime) or review results &amp; specialist validation
          </div>
        </div>
        {students.length > 0 && (
          <button className="btn" onClick={openNew}>+ Start Initial Assessment</button>
        )}
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading assessments...</p>
          ) : assessments.length === 0 ? (
            <p className="muted">No assessments yet. Click "Start Initial Assessment" above to begin.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Student</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Functional Score</th>
                    <th>Validation</th>
                    <th>Next Review</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {assessments.map((a) => (
                    <tr key={a._id}>
                      <td>{a.assessmentId}</td>
                      <td>{a.student?.name}</td>
                      <td>{a.assessmentType}</td>
                      <td>{formatDate(a.assessmentDate)}</td>
                      <td><strong>{a.overallScore !== null && a.overallScore !== undefined ? `${a.overallScore}%` : '—'}</strong></td>
                      <td>{a.validatedBy ? `Validated by ${a.validatedBy.name}` : 'Pending review'}</td>
                      <td>{formatDate(a.nextAssessmentDate)}</td>
                      <td><StatusBadge status={a.status} /></td>
                      <td>
                        <div className="btn-group">
                          {a.status === 'Draft' ? (
                            <button className="btn btn-sm" onClick={() => openResume(a)}>Resume Draft</button>
                          ) : (
                            <button className="btn btn-secondary btn-sm" onClick={() => setViewItem(a)}>View Results</button>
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
        <Modal
          title={resumeDraft ? `Resume Assessment ${resumeDraft.assessmentId}` : 'Interactive Initial Assessment'}
          onClose={() => setShowWizard(false)}
          wide
        >
          <InteractiveAssessment
            students={students}
            existingDraft={resumeDraft}
            assessmentType="Parent Initial"
            role="parent"
            onCancel={() => setShowWizard(false)}
            onSaved={(saved, isDraft) => {
              setShowWizard(false);
              setMessage(
                isDraft
                  ? `Draft ${saved.assessmentId} saved. You can resume anytime.`
                  : `Assessment ${saved.assessmentId} submitted! Results are ready for admin review and specialist allocation.`
              );
              loadAll();
            }}
          />
        </Modal>
      )}

      {viewItem && (
        <Modal title={`Assessment Results: ${viewItem.assessmentId}`} onClose={() => setViewItem(null)} wide>
          <div className="alert alert-info">
            Overall Functional Support Score: <strong>{viewItem.overallScore !== null ? `${viewItem.overallScore}%` : 'N/A'}</strong>{' '}
            (functional indicator, not a measure of autism recovery).
          </div>

          <div className="detail-grid" style={{ marginBottom: '12px' }}>
            <div className="detail-item"><strong>Date / Type</strong>{formatDate(viewItem.assessmentDate)} ({viewItem.assessmentType})</div>
            <div className="detail-item"><strong>Validated By</strong>{viewItem.validatedBy?.name || 'Pending specialist review'}</div>
            <div className="detail-item"><strong>Strengths</strong>{viewItem.strengths || '—'}</div>
            <div className="detail-item"><strong>Support Areas</strong>{viewItem.areasRequiringSupport || '—'}</div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><strong>Observations</strong>{viewItem.observations || '—'}</div>
          </div>

          {(viewItem.categoryScores || []).length > 0 && (
            <div className="panel">
              <div className="panel-header">Category-wise Results</div>
              <div className="panel-body">
                <table className="erp-table">
                  <thead><tr><th>Category</th><th>Score</th><th>Support Summary</th></tr></thead>
                  <tbody>
                    {viewItem.categoryScores.map((c) => (
                      <tr key={c.category}>
                        <td><strong>{c.category}</strong></td>
                        <td>{c.percentage !== null ? `${c.percentage}% (${c.score}/${c.maxScore})` : '—'}</td>
                        <td><StatusBadge status={c.supportLevel} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(viewItem.recommendations || []).length > 0 && (
            <div className="panel">
              <div className="panel-header">Recommended Specialists</div>
              <div className="panel-body">
                <table className="erp-table">
                  <thead><tr><th>Specialization</th><th>Suggested Professional</th><th>Reason</th></tr></thead>
                  <tbody>
                    {viewItem.recommendations.map((r, i) => (
                      <tr key={i}>
                        <td>{r.specialization}</td>
                        <td>{r.specialist?.name || 'To be allocated by Admin'}</td>
                        <td>{r.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
