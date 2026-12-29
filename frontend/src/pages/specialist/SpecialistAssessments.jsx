import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import InteractiveAssessment from '../../components/InteractiveAssessment';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function SpecialistAssessments() {
  const [assessments, setAssessments] = useState([]);
  const [students, setStudents] = useState([]);
  const [wizardMode, setWizardMode] = useState(null); // { type, studentId, existingDraft }
  const [viewItem, setViewItem] = useState(null);
  const [validateNotes, setValidateNotes] = useState('');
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

  const handleValidate = async (a) => {
    try {
      await api.put(`/assessments/${a._id}`, {
        validate: true,
        isDraft: false,
        validationNotes: validateNotes || 'Reviewed and validated by specialist.',
      });
      setMessage(`Assessment ${a.assessmentId} validated. Parent notified.`);
      setViewItem(null);
      setValidateNotes('');
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Assessments &amp; Periodic Reassessments</h2>
          <div className="page-subtitle">Validate parent initial questionnaires, conduct detailed assessments &amp; reassessments</div>
        </div>
        <div className="btn-group">
          <button className="btn btn-secondary" onClick={() => setWizardMode({ type: 'Specialist Detailed' })}>
            + Detailed Assessment
          </button>
          <button className="btn" onClick={() => setWizardMode({ type: 'Reassessment' })}>
            + Conduct Reassessment
          </button>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading assessments...</p>
          ) : assessments.length === 0 ? (
            <p className="muted">No assessments found for your assigned students.</p>
          ) : (
            <table className="erp-table">
              <thead>
                <tr><th>ID</th><th>Student</th><th>Type</th><th>Submitted By</th><th>Date</th><th>Score</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {assessments.map((a) => (
                  <tr key={a._id}>
                    <td>{a.assessmentId}</td>
                    <td><strong>{a.student?.name}</strong></td>
                    <td>{a.assessmentType}</td>
                    <td>{a.submittedByRole}</td>
                    <td>{formatDate(a.assessmentDate)}</td>
                    <td><strong>{a.overallScore !== null && a.overallScore !== undefined ? `${a.overallScore}%` : '—'}</strong></td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      <div className="btn-group">
                        <button className="btn btn-secondary btn-sm" onClick={() => setViewItem(a)}>
                          {a.status !== 'Validated' && a.submittedByRole === 'parent' ? 'Review & Validate' : 'View Results'}
                        </button>
                        <button
                          className="btn btn-sm"
                          onClick={() => setWizardMode({ type: 'Reassessment', studentId: a.student?._id })}
                        >
                          Reassess
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {wizardMode && (
        <Modal title={`${wizardMode.type} Questionnaire`} onClose={() => setWizardMode(null)} wide>
          <InteractiveAssessment
            students={students}
            studentId={wizardMode.studentId}
            assessmentType={wizardMode.type}
            role="specialist"
            onCancel={() => setWizardMode(null)}
            onSaved={(saved, isDraft) => {
              setWizardMode(null);
              setMessage(
                isDraft
                  ? `Draft ${saved.assessmentId} saved.`
                  : `${wizardMode.type} ${saved.assessmentId} saved & scored (${saved.overallScore}%).`
              );
              loadAll();
            }}
          />
        </Modal>
      )}

      {viewItem && (
        <Modal title={`Assessment ${viewItem.assessmentId} — ${viewItem.student?.name}`} onClose={() => setViewItem(null)} wide>
          <div className="detail-grid" style={{ marginBottom: '12px' }}>
            <div className="detail-item"><strong>Overall Score</strong>{viewItem.overallScore !== null ? `${viewItem.overallScore}%` : '—'}</div>
            <div className="detail-item"><strong>Submitted By</strong>{viewItem.submittedByRole} ({formatDate(viewItem.assessmentDate)})</div>
            <div className="detail-item"><strong>Strengths</strong>{viewItem.strengths || '—'}</div>
            <div className="detail-item"><strong>Support Areas</strong>{viewItem.areasRequiringSupport || '—'}</div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><strong>Observations</strong>{viewItem.observations || '—'}</div>
          </div>

          {(viewItem.categoryScores || []).length > 0 && (
            <table className="erp-table" style={{ marginBottom: '14px' }}>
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
          )}

          {viewItem.status !== 'Validated' && viewItem.status !== 'Draft' && (
            <div className="panel">
              <div className="panel-header">Validate Assessment Results</div>
              <div className="panel-body">
                <div className="form-group">
                  <label>Specialist Validation Notes</label>
                  <textarea value={validateNotes} onChange={(e) => setValidateNotes(e.target.value)} placeholder="Confirm findings or note additional observations..." />
                </div>
                <button className="btn btn-success" onClick={() => handleValidate(viewItem)}>
                  Confirm &amp; Validate Assessment
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
