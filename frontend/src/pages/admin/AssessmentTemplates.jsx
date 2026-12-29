import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import { getErrorMessage } from '../../utils/format';

const SPECIALIST_MAPPINGS = [
  'Speech Therapist',
  'Occupational Therapist',
  'Physiotherapist',
  'Special Educator',
  'Psychologist',
  'Vocational Specialist',
  'Psychiatrist',
  'General Physician',
];

export default function AssessmentTemplates() {
  const [templates, setTemplates] = useState([]);
  const [scoring, setScoring] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [categoryForm, setCategoryForm] = useState({
    category: '',
    description: '',
    order: 0,
    weight: 1,
    specialistMapping: 'Special Educator',
    isActive: true,
    questionsText: '',
  });
  const [newQuestions, setNewQuestions] = useState({});

  const loadAll = async () => {
    setLoading(true);
    try {
      const [tRes, sRes] = await Promise.all([
        api.get('/assessment-templates?includeInactive=true'),
        api.get('/scoring-config'),
      ]);
      setTemplates(tRes.data);
      setScoring(sRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setCategoryForm({
      category: '',
      description: '',
      order: templates.length + 1,
      weight: 1,
      specialistMapping: 'Special Educator',
      isActive: true,
      questionsText: '',
    });
    setShowModal(true);
  };

  const openEdit = (t) => {
    setEditingId(t._id);
    setCategoryForm({
      category: t.category,
      description: t.description || '',
      order: t.order || 0,
      weight: t.weight || 1,
      specialistMapping: t.specialistMapping || 'Special Educator',
      isActive: t.isActive !== false,
      questionsText: (t.questions || []).map((q) => q.text).join('\n'),
    });
    setShowModal(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    const questions = categoryForm.questionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((text) => ({ text, isActive: true }));
    try {
      const payload = { ...categoryForm, questions };
      if (editingId) {
        await api.put(`/assessment-templates/${editingId}`, payload);
        setMessage('Category updated.');
      } else {
        await api.post('/assessment-templates', payload);
        setMessage('Category added.');
      }
      setShowModal(false);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSaveScoring = async (e) => {
    e.preventDefault();
    try {
      await api.put('/scoring-config', scoring);
      setMessage('Scoring rules saved.');
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleAddQuestion = async (templateId) => {
    const text = (newQuestions[templateId] || '').trim();
    if (!text) return;
    try {
      await api.post(`/assessment-templates/${templateId}/questions`, { text });
      setNewQuestions((prev) => ({ ...prev, [templateId]: '' }));
      setMessage('Question added.');
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeleteQuestion = async (templateId, qId) => {
    if (!window.confirm('Remove this question from template?')) return;
    await api.delete(`/assessment-templates/${templateId}/questions/${qId}`);
    loadAll();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Assessment Templates &amp; Scoring Rules</h2>
          <div className="page-subtitle">Manage categories, questions, specialist mappings &amp; functional scoring thresholds</div>
        </div>
        <button className="btn" onClick={openAdd}>+ Add Category</button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {scoring && (
        <div className="panel">
          <div className="panel-header">Automatic Functional Scoring &amp; Recommendation Rules</div>
          <div className="panel-body">
            <form onSubmit={handleSaveScoring}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Specialist Recommendation Threshold (%)</label>
                  <input
                    type="number"
                    min="10"
                    max="100"
                    value={scoring.recommendationThresholdPct}
                    onChange={(e) => setScoring({ ...scoring, recommendationThresholdPct: Number(e.target.value) })}
                  />
                  <div className="muted">Categories below this % trigger specialist recommendations.</div>
                </div>
                <div className="form-group">
                  <label>Reassessment Interval (days)</label>
                  <input
                    type="number"
                    min="30"
                    value={scoring.reassessmentIntervalDays}
                    onChange={(e) => setScoring({ ...scoring, reassessmentIntervalDays: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label>Mostly Independent Min (%)</label>
                  <input
                    type="number"
                    value={scoring.supportThresholds?.independentMin ?? 85}
                    onChange={(e) =>
                      setScoring({
                        ...scoring,
                        supportThresholds: { ...scoring.supportThresholds, independentMin: Number(e.target.value) },
                      })
                    }
                  />
                </div>
                <div className="form-group">
                  <label>Minimal Support Min (%)</label>
                  <input
                    type="number"
                    value={scoring.supportThresholds?.minimalMin ?? 65}
                    onChange={(e) =>
                      setScoring({
                        ...scoring,
                        supportThresholds: { ...scoring.supportThresholds, minimalMin: Number(e.target.value) },
                      })
                    }
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-sm">Save Scoring Rules</button>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <p>Loading templates...</p>
      ) : (
        templates.map((t) => (
          <div className="panel" key={t._id} style={{ opacity: t.isActive ? 1 : 0.6 }}>
            <div className="panel-header">
              <span>
                {t.order}. {t.category} {!t.isActive && '(Inactive / Legacy)'}
                {' · '}
                <span className="muted">Maps to: {t.specialistMapping || 'Special Educator'} · Weight: {t.weight || 1}</span>
              </span>
              <button className="btn btn-secondary btn-sm" onClick={() => openEdit(t)}>Edit Category</button>
            </div>
            <div className="panel-body">
              <table className="erp-table" style={{ marginBottom: '10px' }}>
                <thead><tr><th style={{ width: '40px' }}>#</th><th>Question</th><th style={{ width: '80px' }}>Action</th></tr></thead>
                <tbody>
                  {(t.questions || []).map((q, idx) => (
                    <tr key={q._id}>
                      <td>{idx + 1}</td>
                      <td>{q.text}</td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => handleDeleteQuestion(t._id, q._id)}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  placeholder="Add question..."
                  value={newQuestions[t._id] || ''}
                  onChange={(e) => setNewQuestions((prev) => ({ ...prev, [t._id]: e.target.value }))}
                  style={{ flex: 1, padding: '6px 9px', border: '1px solid #cbd5e1' }}
                />
                <button className="btn btn-secondary btn-sm" onClick={() => handleAddQuestion(t._id)}>+ Add Question</button>
              </div>
            </div>
          </div>
        ))
      )}

      {showModal && (
        <Modal title={editingId ? 'Edit Category' : 'Add Category'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSaveCategory}>
            <div className="form-grid">
              <div className="form-group">
                <label>Category Name *</label>
                <input type="text" value={categoryForm.category} onChange={(e) => setCategoryForm({ ...categoryForm, category: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Mapped Specialist</label>
                <select value={categoryForm.specialistMapping} onChange={(e) => setCategoryForm({ ...categoryForm, specialistMapping: e.target.value })}>
                  {SPECIALIST_MAPPINGS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Order</label>
                <input type="number" value={categoryForm.order} onChange={(e) => setCategoryForm({ ...categoryForm, order: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Scoring Weight</label>
                <input type="number" step="0.1" value={categoryForm.weight} onChange={(e) => setCategoryForm({ ...categoryForm, weight: Number(e.target.value) })} />
              </div>
              <div className="form-group full">
                <label className="checkbox-item">
                  <input type="checkbox" checked={categoryForm.isActive} onChange={(e) => setCategoryForm({ ...categoryForm, isActive: e.target.checked })} />
                  Active in interactive questionnaire
                </label>
              </div>
              <div className="form-group full">
                <label>Description</label>
                <input type="text" value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Questions (one per line)</label>
                <textarea style={{ minHeight: '130px' }} value={categoryForm.questionsText} onChange={(e) => setCategoryForm({ ...categoryForm, questionsText: e.target.value })} />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Save Category</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
