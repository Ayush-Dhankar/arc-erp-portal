import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { LineChart, GroupedBarChart, RadarChart, ProgressMeter } from '../../components/Charts';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function SpecialistProgress() {
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('studentId') || '');
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({
    specialistObservations: '',
    skillDevelopmentNotes: '',
    recommendations: '',
  });

  useEffect(() => {
    api.get('/students').then((res) => {
      setStudents(res.data);
      if (!selectedId && res.data.length > 0) setSelectedId(res.data[0]._id);
    });
  }, []);

  const loadProgress = async (sid) => {
    if (!sid) return;
    setLoading(true);
    try {
      const res = await api.get(`/progress/student/${sid}`);
      setProgress(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedId) loadProgress(selectedId);
  }, [selectedId]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/progress/reports', { student: selectedId, ...reportForm });
      setMessage('Progress report generated & published to parent dashboard.');
      setShowReportModal(false);
      loadProgress(selectedId);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const lineData = (progress?.scoreTimeline || [])
    .filter((d) => d.overallScore !== null)
    .map((d) => ({ label: formatDate(d.date), sublabel: d.type, value: d.overallScore }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Progress Monitoring &amp; Report Generation</h2>
          <div className="page-subtitle">Real analytics computed from assessments and session evaluations</div>
        </div>
        {selectedId && (
          <button className="btn" onClick={() => setShowReportModal(true)}>+ Generate Progress Report</button>
        )}
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <label><strong>Assigned Student:</strong></label>
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
          {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
        </select>
      </div>

      {loading && <p>Loading analytics...</p>}
      {progress && !loading && (
        <div>
          <div className="stats-grid">
            <div className="stat-box"><div className="stat-label">Assessments</div><div className="stat-value">{progress.assessmentsCount}</div></div>
            <div className="stat-box"><div className="stat-label">Attendance %</div><div className="stat-value">{progress.sessionMetrics.attendanceRate !== null ? `${progress.sessionMetrics.attendanceRate}%` : 'N/A'}</div></div>
            <div className="stat-box"><div className="stat-label">Sessions Completed</div><div className="stat-value">{progress.sessionMetrics.completedOrPresentSessions}</div></div>
            <div className="stat-box"><div className="stat-label">Goals Achieved</div><div className="stat-value">{progress.goalsSummary?.achieved ?? 0} / {progress.goalsSummary?.total ?? 0}</div></div>
          </div>

          <div className="two-col">
            <div className="panel"><div className="panel-header">Score Trend (Line Chart)</div><div className="panel-body"><LineChart data={lineData} /></div></div>
            <div className="panel"><div className="panel-header">Category Profile (Radar Chart)</div><div className="panel-body"><RadarChart data={progress.categoryComparison || []} /></div></div>
          </div>

          <div className="panel"><div className="panel-header">Initial vs Current Comparison (Bar Chart)</div><div className="panel-body"><GroupedBarChart data={progress.categoryComparison || []} /></div></div>

          <div className="panel">
            <div className="panel-header">Published Reports</div>
            <div className="panel-body">
              {progress.reports.length === 0 ? <p className="muted">No reports published yet.</p> : (
                <table className="erp-table">
                  <thead><tr><th>ID</th><th>Date</th><th>Attendance</th><th>Observations</th><th>Recommendations</th></tr></thead>
                  <tbody>
                    {progress.reports.map((r) => (
                      <tr key={r._id}>
                        <td>{r.reportId}</td>
                        <td>{formatDate(r.reportDate)}</td>
                        <td>{r.summaryMetrics?.attendanceRate !== null ? `${r.summaryMetrics.attendanceRate}%` : '—'}</td>
                        <td>{r.specialistObservations || '—'}</td>
                        <td>{r.recommendations || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {showReportModal && (
        <Modal title="Generate & Publish Progress Report" onClose={() => setShowReportModal(false)}>
          <form onSubmit={handleGenerate}>
            <div className="form-group">
              <label>Specialist Observations *</label>
              <textarea value={reportForm.specialistObservations} onChange={(e) => setReportForm({ ...reportForm, specialistObservations: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Skill Development Notes</label>
              <textarea value={reportForm.skillDevelopmentNotes} onChange={(e) => setReportForm({ ...reportForm, skillDevelopmentNotes: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Recommendations</label>
              <textarea value={reportForm.recommendations} onChange={(e) => setReportForm({ ...reportForm, recommendations: e.target.value })} />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowReportModal(false)}>Cancel</button>
              <button type="submit" className="btn">Publish Report</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
