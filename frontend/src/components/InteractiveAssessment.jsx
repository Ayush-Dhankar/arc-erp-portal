import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import StatusBadge from './StatusBadge';
import { getErrorMessage } from '../utils/format';

const INTERACTIVE_OPTIONS = [
  'Independently',
  'With minimal assistance',
  'With moderate assistance',
  'With substantial assistance',
  'Unable to perform currently',
  'Not applicable',
];

export default function InteractiveAssessment({
  studentId,
  students = [],
  existingDraft = null,
  assessmentType = 'Parent Initial',
  role = 'parent',
  onSaved,
  onCancel,
}) {
  const [templates, setTemplates] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(
    existingDraft?.student?._id || existingDraft?.student || studentId || ''
  );
  const [sectionIdx, setSectionIdx] = useState(existingDraft?.currentSection || 0);
  const [responses, setResponses] = useState([]);
  const [observations, setObservations] = useState(existingDraft?.observations || '');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [draftId, setDraftId] = useState(existingDraft?._id || null);

  useEffect(() => {
    api
      .get('/assessment-templates')
      .then((res) => {
        const list = res.data || [];
        setTemplates(list);

        const existingMap = new Map();
        for (const r of existingDraft?.responses || []) {
          existingMap.set(`${r.category.toLowerCase()}::${r.question.toLowerCase()}`, r);
        }

        const built = [];
        for (const t of list) {
          for (const q of t.questions || []) {
            const match = existingMap.get(`${t.category.toLowerCase()}::${q.text.toLowerCase()}`);
            built.push({
              category: t.category,
              question: q.text,
              rating: match?.rating || '',
              notes: match?.notes || '',
            });
          }
        }
        setResponses(built);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [existingDraft]);

  if (loading) return <p>Loading interactive assessment questionnaire...</p>;
  if (templates.length === 0) return <div className="alert alert-error">No active assessment categories configured.</div>;

  // Show result summary after final submission
  if (result) {
    return (
      <div>
        <div className="alert alert-success">
          <strong>Assessment {result.assessmentId} submitted!</strong>{' '}
          Functional support score: <strong>{result.overallScore !== null ? `${result.overallScore}%` : 'N/A'}</strong>{' '}
          (functional support indicator, not an autism diagnostic score).
        </div>

        <div className="panel">
          <div className="panel-header">Category-wise Results</div>
          <div className="panel-body">
            <table className="erp-table">
              <thead>
                <tr><th>Category</th><th>Score</th><th>Support Level Summary</th><th>Mapped Specialization</th></tr>
              </thead>
              <tbody>
                {(result.categoryScores || []).map((c) => (
                  <tr key={c.category}>
                    <td><strong>{c.category}</strong></td>
                    <td>{c.percentage !== null ? `${c.percentage}% (${c.score}/${c.maxScore})` : 'Not assessed'}</td>
                    <td><StatusBadge status={c.supportLevel} /></td>
                    <td>{c.specialistMapping || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {(result.recommendations || []).length > 0 && (
          <div className="panel">
            <div className="panel-header">Recommended Specialists (for Admin Allocation)</div>
            <div className="panel-body">
              <table className="erp-table">
                <thead>
                  <tr><th>Specialization</th><th>Suggested Professional</th><th>Reason</th><th>Availability / Workload</th></tr>
                </thead>
                <tbody>
                  {result.recommendations.map((rec, i) => (
                    <tr key={i}>
                      <td><strong>{rec.specialization}</strong></td>
                      <td>{rec.specialist?.name || 'To be assigned by Admin'}</td>
                      <td>{rec.reason}</td>
                      <td>{rec.availabilitySummary || '—'}<div className="muted">Workload: {rec.activeWorkload} active students</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="btn" onClick={() => onSaved && onSaved(result)}>
            Done
          </button>
        </div>
      </div>
    );
  }

  const currentCat = templates[sectionIdx] || templates[0];
  const sectionRows = responses
    .map((r, idx) => ({ ...r, idx }))
    .filter((r) => r.category === currentCat.category);

  const answeredCount = responses.filter((r) => Boolean(r.rating)).length;
  const totalCount = responses.length || 1;
  const progressPct = Math.round((answeredCount / totalCount) * 100);

  const setAnswer = (idx, field, val) => {
    setResponses((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };

  const saveAssessment = async (isDraft) => {
    if (!selectedStudent) {
      setError('Please select a student first.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const cleaned = responses.map((r) => ({
        ...r,
        rating: r.rating || 'Not applicable',
      }));
      const payload = {
        student: selectedStudent,
        assessmentType,
        isDraft,
        currentSection: sectionIdx,
        responses: isDraft ? responses.filter((r) => r.rating) : cleaned,
        observations,
        validate: !isDraft && role === 'specialist',
      };

      const res = draftId
        ? await api.put(`/assessments/${draftId}`, payload)
        : await api.post('/assessments', payload);

      setDraftId(res.data._id);
      if (isDraft) {
        if (onSaved) onSaved(res.data, true);
      } else {
        setResult(res.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="alert alert-info">
        <strong>Functional Support Assessment</strong> — Not an autism diagnostic test. Answer based on
        typical everyday support needs. You can click <strong>Save Draft</strong> anytime and resume later.
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {!studentId && students.length > 0 && (
        <div className="form-group">
          <label>Student *</label>
          <select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}>
            <option value="">-- Select Student --</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>
            ))}
          </select>
        </div>
      )}

      {/* Overall progress bar */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
          <span><strong>Section {sectionIdx + 1} of {templates.length}:</strong> {currentCat.category}</span>
          <span>{answeredCount} / {totalCount} answered ({progressPct}%)</span>
        </div>
        <div className="bar-track" style={{ height: '14px' }}>
          <div style={{ width: `${progressPct}%`, backgroundColor: '#1b365d', height: '100%' }} />
        </div>
      </div>

      {/* Section jump pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '14px' }}>
        {templates.map((t, i) => (
          <button
            key={t._id}
            type="button"
            className={`btn btn-sm ${i === sectionIdx ? '' : 'btn-secondary'}`}
            onClick={() => setSectionIdx(i)}
          >
            {i + 1}. {t.category}
          </button>
        ))}
      </div>

      {/* Current section questions */}
      <div className="panel">
        <div className="panel-header">
          <span>{currentCat.category}</span>
          <span className="muted">Recommended specialist: {currentCat.specialistMapping}</span>
        </div>
        <div className="panel-body">
          {currentCat.description && <p className="muted" style={{ marginBottom: '12px' }}>{currentCat.description}</p>}
          {sectionRows.map((row, qNum) => (
            <div
              key={row.idx}
              style={{
                padding: '12px',
                border: '1px solid #d1d5db',
                backgroundColor: row.rating ? '#f8fafc' : '#ffffff',
                marginBottom: '10px',
              }}
            >
              <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
                {qNum + 1}. {row.question}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '6px' }}>
                {INTERACTIVE_OPTIONS.map((opt) => (
                  <label
                    key={opt}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 8px',
                      border: row.rating === opt ? '2px solid #1b365d' : '1px solid #cbd5e1',
                      backgroundColor: row.rating === opt ? '#e9eff7' : '#ffffff',
                      cursor: 'pointer',
                      fontSize: '12px',
                    }}
                  >
                    <input
                      type="radio"
                      name={`q-${row.idx}`}
                      checked={row.rating === opt}
                      onChange={() => setAnswer(row.idx, 'rating', opt)}
                    />
                    {opt}
                  </label>
                ))}
              </div>
              <input
                type="text"
                placeholder="Optional note or example..."
                value={row.notes}
                onChange={(e) => setAnswer(row.idx, 'notes', e.target.value)}
                style={{ width: '100%', marginTop: '8px', padding: '5px 8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
              />
            </div>
          ))}

          {sectionIdx === templates.length - 1 && (
            <div className="form-group" style={{ marginTop: '14px' }}>
              <label>Overall Observations / Additional Context</label>
              <textarea
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Share strengths, preferences, triggers, or goals you would like the care team to know."
              />
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginTop: '12px' }}>
        <div className="btn-group">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={sectionIdx === 0}
            onClick={() => setSectionIdx((i) => Math.max(0, i - 1))}
          >
            &larr; Previous
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={saving}
            onClick={() => saveAssessment(true)}
          >
            Save Draft &amp; Resume Later
          </button>
        </div>

        <div className="btn-group">
          {sectionIdx < templates.length - 1 ? (
            <button
              type="button"
              className="btn"
              onClick={() => setSectionIdx((i) => Math.min(templates.length - 1, i + 1))}
            >
              Next Section &rarr;
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-success"
              disabled={saving}
              onClick={() => saveAssessment(false)}
            >
              {saving ? 'Calculating Results...' : 'Submit & Calculate Results'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
