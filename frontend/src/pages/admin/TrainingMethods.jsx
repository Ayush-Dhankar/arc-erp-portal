import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { getErrorMessage } from '../../utils/format';

const EMPTY_METHOD = {
  name: '',
  category: '',
  description: '',
  objective: '',
  durationMinutes: 60,
  requiredMaterials: '',
  trainingStepsText: '',
  suitableTrainer: '',
};

export default function TrainingMethods() {
  const [methods, setMethods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_METHOD);
  const [catForm, setCatForm] = useState({ name: '', description: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [mRes, cRes, tRes] = await Promise.all([
        api.get('/training-methods', {
          params: { search, category: categoryFilter, status: statusFilter },
        }),
        api.get('/training-categories?includeArchived=true'),
        api.get('/trainers'),
      ]);
      setMethods(mRes.data);
      setCategories(cRes.data);
      setTrainers(tRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [categoryFilter, statusFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_METHOD, category: categories[0]?._id || '' });
    setShowModal(true);
  };

  const openEdit = (m) => {
    setEditingId(m._id);
    setForm({
      name: m.name || '',
      category: m.category?._id || m.category || '',
      description: m.description || '',
      objective: m.objective || '',
      durationMinutes: m.durationMinutes || 60,
      requiredMaterials: m.requiredMaterials || '',
      trainingStepsText: (m.trainingSteps || []).join('\n'),
      suitableTrainer: m.suitableTrainer?._id || m.suitableTrainer || '',
    });
    setShowModal(true);
  };

  const handleSaveMethod = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    const payload = {
      name: form.name,
      category: form.category,
      description: form.description,
      objective: form.objective,
      durationMinutes: Number(form.durationMinutes) || 60,
      requiredMaterials: form.requiredMaterials,
      trainingSteps: form.trainingStepsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      suitableTrainer: form.suitableTrainer || null,
    };
    try {
      if (editingId) {
        await api.put(`/training-methods/${editingId}`, payload);
        setMessage('Training method updated.');
      } else {
        await api.post('/training-methods', payload);
        setMessage('New training method added.');
      }
      setShowModal(false);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/training-categories', catForm);
      setCatForm({ name: '', description: '' });
      setShowCatModal(false);
      setMessage('Training category added.');
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleStatus = async (m) => {
    const next = m.status === 'Active' ? 'Archived' : 'Active';
    try {
      await api.patch(`/training-methods/${m._id}/status`, { status: next });
      setMessage(`Training method marked ${next}.`);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Training Method Management</h2>
          <div className="page-subtitle">
            Dynamically add, edit, or archive training categories and methods inspired by ARC Vellore
          </div>
        </div>
        <div className="btn-group">
          <button className="btn btn-secondary" onClick={() => setShowCatModal(true)}>+ Add Category</button>
          <button className="btn" onClick={openAdd}>+ Add Training Method</button>
        </div>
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
          placeholder="Search method name or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Archived">Archived</option>
        </select>
        <button type="submit" className="btn btn-secondary btn-sm">Search</button>
      </form>

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading training methods...</p>
          ) : methods.length === 0 ? (
            <p className="muted">No training methods found.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Training Name</th>
                    <th>Category</th>
                    <th>Duration</th>
                    <th>Steps</th>
                    <th>Suitable Trainer</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {methods.map((m) => (
                    <tr key={m._id}>
                      <td>{m.trainingId}</td>
                      <td>
                        <strong>{m.name}</strong>
                        <div className="muted">{m.objective}</div>
                      </td>
                      <td>{m.category?.name}</td>
                      <td>{m.durationMinutes} min</td>
                      <td>{(m.trainingSteps || []).length} steps</td>
                      <td>{m.suitableTrainer?.name || '—'}</td>
                      <td><StatusBadge status={m.status} /></td>
                      <td>
                        <div className="btn-group">
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(m)}>Edit</button>
                          <button
                            className={`btn btn-sm ${m.status === 'Active' ? 'btn-danger' : 'btn-success'}`}
                            onClick={() => toggleStatus(m)}
                          >
                            {m.status === 'Active' ? 'Archive' : 'Restore'}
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

      {showCatModal && (
        <Modal title="Add Training Category" onClose={() => setShowCatModal(false)}>
          <form onSubmit={handleSaveCategory}>
            <div className="form-group">
              <label>Category Name *</label>
              <input type="text" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowCatModal(false)}>Cancel</button>
              <button type="submit" className="btn">Save Category</button>
            </div>
          </form>
        </Modal>
      )}

      {showModal && (
        <Modal title={editingId ? 'Edit Training Method' : 'Add New Training Method'} onClose={() => setShowModal(false)}>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleSaveMethod}>
            <div className="form-grid">
              <div className="form-group">
                <label>Training Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Category *</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required>
                  <option value="">-- Select Category --</option>
                  {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Duration (minutes)</label>
                <input type="number" min="10" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Suitable Trainer</label>
                <select value={form.suitableTrainer} onChange={(e) => setForm({ ...form, suitableTrainer: e.target.value })}>
                  <option value="">-- None --</option>
                  {trainers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group full">
                <label>Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Objective</label>
                <input type="text" value={form.objective} onChange={(e) => setForm({ ...form, objective: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Required Materials</label>
                <input type="text" value={form.requiredMaterials} onChange={(e) => setForm({ ...form, requiredMaterials: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Training Steps (one step per line — used in step-by-step session recording)</label>
                <textarea
                  style={{ minHeight: '110px' }}
                  placeholder={'Selecting colours\nPreparing materials\nPainting the pot\nCompleting the activity\nCleaning the workspace'}
                  value={form.trainingStepsText}
                  onChange={(e) => setForm({ ...form, trainingStepsText: e.target.value })}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn">Save Method</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
