import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function ProgressMonitoring() {
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(
    searchParams.get('studentId') || ''
  );
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({
    specialist: '',
    periodStart: '',
    periodEnd: '',
    specialistObservations: '',
    skillDevelopmentNotes: '',
    recommendations: '',
  });

  useEffect(() => {
    Promise.all([api.get('/students'), api.get('/specialists')])
      .then(([sRes, spRes]) => {
        setStudents(sRes.data);
        setSpecialists(spRes.data);
        if (!selectedStudent && sRes.data.length > 0) {
          setSelectedStudent(sRes.data[0]._id);
        }
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  const loadProgress = async (sid) => {
    if (!sid) return;
    setLoading(true);
    setError('');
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
    if (selectedStudent) loadProgress(selectedStudent);
  }, [selectedStudent]);

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/progress/reports', {
        student: selectedStudent,
        ...reportForm,
      });
      setMessage('Progress report generated from actual records and saved to MongoDB.');
      setShowReportModal(false);
      loadProgress(selectedStudent);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Progress Monitoring</h2>
          <div className="page-subtitle">
            Calculated strictly from recorded assessments and training session logs (not a measure of autism recovery)
          </div>
        </div>
        {selectedStudent && (
          <button className="btn" onClick={() => setShowReportModal(true)}>
            + Generate Progress Report
          </button>
        )}
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <label><strong>Select Student:</strong></label>
        <select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}>
          {students.map((s) => (
            <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>
          ))}
        </select>
      </div>

      {loading && <p>Loading progress records...</p>}

      {progress && !loading && (
        <div>
          <div className="stats-grid">
            <div className="stat-box">
              <div className="stat-label">Recorded Assessments</div>
              <div className="stat-value">{progress.assessmentsCount}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Total Sessions Logged</div>
              <div className="stat-value">{progress.sessionMetrics.totalSessionsRecorded}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Attendance Rate</div>
              <div className="stat-value">
                {progress.sessionMetrics.attendanceRate !== null
                  ? `${progress.sessionMetrics.attendanceRate}%`
                  : 'N/A'}
              </div>
              <div className="muted">
                Attended: {progress.sessionMetrics.completedOrPresentSessions} | Absent: {progress.sessionMetrics.absentSessions}
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Skills Requiring Less Support</div>
              <div className="stat-value">
                {progress.comparison.improvedCount} / {progress.comparison.comparableCount}
              </div>
              <div className="muted">Comparing initial vs recent assessment</div>
            </div>
          </div>

          {progress.comparison.categorySummary.length > 0 && (
            <div className="panel">
              <div className="panel-header">
                Most Recent Assessment Support Distribution by Category
                {progress.recentAssessment && (
                  <span className="muted">
                    ({progress.recentAssessment.assessmentId} &middot; {formatDate(progress.recentAssessment.assessmentDate)})
                  </span>
                )}
              </div>
              <div className="panel-body">
                <div className="bar-chart">
                  {progress.comparison.categorySummary.map((c) => {
                    const total = c.totalItems || 1;
                    return (
                      <div className="bar-row" key={c.category}>
                        <div className="bar-label">{c.category}</div>
                        <div className="bar-track">
                          <div className="bar-seg-ind" style={{ width: `${(c.independent / total) * 100}%` }} title={`Independent: ${c.independent}`} />
                          <div className="bar-seg-prm" style={{ width: `${(c.promptingRequired / total) * 100}%` }} title={`Prompting required: ${c.promptingRequired}`} />
                          <div className="bar-seg-par" style={{ width: `${(c.partialAssistance / total) * 100}%` }} title={`Partial assistance: ${c.partialAssistance}`} />
                          <div className="bar-seg-ful" style={{ width: `${(c.fullAssistance / total) * 100}%` }} title={`Full assistance: ${c.fullAssistance}`} />
                          <div className="bar-seg-oth" style={{ width: `${(c.other / total) * 100}%` }} title={`Other: ${c.other}`} />
                        </div>
                        <div className="bar-count">{c.totalItems} items</div>
                      </div>
                    );
                  })}
                </div>
                <div className="legend">
                  <div className="legend-item"><span className="legend-swatch bar-seg-ind" /> Independent</div>
                  <div className="legend-item"><span className="legend-swatch bar-seg-prm" /> Prompting required</div>
                  <div className="legend-item"><span className="legend-swatch bar-seg-par" /> Partial assistance</div>
                  <div className="legend-item"><span className="legend-swatch bar-seg-ful" /> Full assistance</div>
                  <div className="legend-item"><span className="legend-swatch bar-seg-oth" /> Not assessed / N/A / Declined</div>
                </div>
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel-header">
              Initial vs Recent Assessment Comparison
              <span className="muted">
                {progress.initialAssessment ? formatDate(progress.initialAssessment.assessmentDate) : '—'}
                {' vs '}
                {progress.recentAssessment ? formatDate(progress.recentAssessment.assessmentDate) : '—'}
              </span>
            </div>
            <div className="panel-body">
              {progress.comparison.rows.length === 0 ? (
                <p className="muted">No assessment data available yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Skill / Activity</th>
                        <th>Initial Rating</th>
                        <th>Recent Rating</th>
                        <th>Observed Change</th>
                      </tr>
                    </thead>
                    <tbody>
                      {progress.comparison.rows.map((r, i) => (
                        <tr key={i}>
                          <td>{r.category}</td>
                          <td>{r.question}</td>
                          <td><StatusBadge status={r.initialRating} /></td>
                          <td><StatusBadge status={r.recentRating} /></td>
                          <td>{r.change}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">Saved Progress Reports ({progress.reports.length})</div>
            <div className="panel-body">
              {progress.reports.length === 0 ? (
                <p className="muted">No progress reports generated yet.</p>
              ) : (
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Report ID</th>
                      <th>Date</th>
                      <th>Specialist</th>
                      <th>Sessions / Attendance</th>
                      <th>Observations</th>
                      <th>Recommendations</th>
                    </tr>
                  </thead>
                  <tbody>
                    {progress.reports.map((rep) => (
                      <tr key={rep._id}>
                        <td>{rep.reportId}</td>
                        <td>{formatDate(rep.reportDate)}</td>
                        <td>{rep.specialist?.name || '—'}</td>
                        <td>
                          {rep.summaryMetrics?.totalSessionsRecorded} sessions
                          <div className="muted">
                            {rep.summaryMetrics?.attendanceRate !== null
                              ? `${rep.summaryMetrics.attendanceRate}% attended`
                              : 'No attendance'}
                          </div>
                        </td>
                        <td>{rep.specialistObservations || '—'}</td>
                        <td>{rep.recommendations || '—'}</td>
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
        <Modal title="Generate & Save Progress Report" onClose={() => setShowReportModal(false)}>
          <form onSubmit={handleGenerateReport}>
            <div className="alert alert-info">
              Session counts, attendance rate, and assessment comparisons will be calculated automatically from MongoDB records.
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label>Specialist</label>
                <select value={reportForm.specialist} onChange={(e) => setReportForm({ ...reportForm, specialist: e.target.value })}>
                  <option value="">-- Optional --</option>
                  {specialists.map((sp) => <option key={sp._id} value={sp._id}>{sp.name} ({sp.specialization})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Period Start</label>
                <input type="date" value={reportForm.periodStart} onChange={(e) => setReportForm({ ...reportForm, periodStart: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Period End</label>
                <input type="date" value={reportForm.periodEnd} onChange={(e) => setReportForm({ ...reportForm, periodEnd: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Specialist Observations</label>
                <textarea value={reportForm.specialistObservations} onChange={(e) => setReportForm({ ...reportForm, specialistObservations: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Individual Skill Development Notes</label>
                <textarea value={reportForm.skillDevelopmentNotes} onChange={(e) => setReportForm({ ...reportForm, skillDevelopmentNotes: e.target.value })} />
              </div>
              <div className="form-group full">
                <label>Recommendations</label>
                <textarea value={reportForm.recommendations} onChange={(e) => setReportForm({ ...reportForm, recommendations: e.target.value })} />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowReportModal(false)}>Cancel</button>
              <button type="submit" className="btn">Generate Report</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
