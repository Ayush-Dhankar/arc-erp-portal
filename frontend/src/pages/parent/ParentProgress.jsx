import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { LineChart, GroupedBarChart, RadarChart, ProgressMeter } from '../../components/Charts';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function ParentProgress() {
  const [students, setStudents] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/parent')
      .then((res) => {
        const list = res.data.students || [];
        setStudents(list);
        if (list.length > 0) setSelectedId(list[0]._id);
        else setLoading(false);
      })
      .catch((err) => {
        setError(getErrorMessage(err));
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setLoading(true);
    api
      .get(`/progress/student/${selectedId}`)
      .then((res) => setProgress(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [selectedId]);

  const lineData = (progress?.scoreTimeline || [])
    .filter((d) => d.overallScore !== null)
    .map((d) => ({
      label: formatDate(d.date),
      sublabel: d.type,
      value: d.overallScore,
    }));

  const sessionLineData = (progress?.sessionScoreTimeline || []).map((d) => ({
    label: formatDate(d.date),
    sublabel: d.method.slice(0, 10),
    value: d.score,
  }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Student Performance &amp; Progress Monitoring</h2>
          <div className="page-subtitle">
            Generated strictly from actual assessment and session evaluation records (not a measure of autism recovery)
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {students.length > 1 && (
        <div className="toolbar">
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
            {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
          </select>
        </div>
      )}

      {loading ? (
        <p>Loading performance analytics...</p>
      ) : !progress ? (
        <div className="alert alert-info">No authorized student records available.</div>
      ) : (
        <div>
          <div className="stats-grid">
            <div className="stat-box">
              <div className="stat-label">Completed Assessments</div>
              <div className="stat-value">{progress.assessmentsCount}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Attendance Percentage</div>
              <div className="stat-value">
                {progress.sessionMetrics.attendanceRate !== null ? `${progress.sessionMetrics.attendanceRate}%` : 'N/A'}
              </div>
              <div className="muted">Completed/Present: {progress.sessionMetrics.completedOrPresentSessions}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Total Training Sessions</div>
              <div className="stat-value">{progress.sessionMetrics.totalSessionsRecorded}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Goals Achieved</div>
              <div className="stat-value">
                {progress.goalsSummary?.achieved ?? 0} / {progress.goalsSummary?.total ?? 0}
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Skills Requiring Less Support</div>
              <div className="stat-value">
                {progress.comparison.improvedCount} / {progress.comparison.comparableCount}
              </div>
            </div>
          </div>

          <div className="two-col">
            <div className="panel">
              <div className="panel-header">Functional Support Score Over Time (Line Chart)</div>
              <div className="panel-body">
                <LineChart data={lineData} yLabel="Functional Score (%)" />
              </div>
            </div>
            <div className="panel">
              <div className="panel-header">Multi-Category Profile (Radar Chart)</div>
              <div className="panel-body">
                <RadarChart data={progress.categoryComparison || []} />
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">Initial vs Current Assessment by Category (Bar Chart)</div>
            <div className="panel-body">
              <GroupedBarChart data={progress.categoryComparison || []} />
            </div>
          </div>

          {sessionLineData.length > 0 && (
            <div className="panel">
              <div className="panel-header">Session Evaluation Trend (Line Chart)</div>
              <div className="panel-body">
                <LineChart data={sessionLineData} yLabel="Session Eval (%)" color="#166534" />
              </div>
            </div>
          )}

          <div className="two-col">
            <div className="panel">
              <div className="panel-header">Development Goals Progress</div>
              <div className="panel-body">
                {(progress.goalsSummary?.goals || []).length === 0 ? (
                  <p className="muted">No development goals assigned yet.</p>
                ) : (
                  <>
                    <ProgressMeter
                      label="Goals Achieved"
                      value={progress.goalsSummary.achieved}
                      max={progress.goalsSummary.total || 1}
                      note={`${progress.goalsSummary.achieved} of ${progress.goalsSummary.total}`}
                    />
                    <table className="erp-table">
                      <thead><tr><th>Goal</th><th>Status</th><th>Notes</th></tr></thead>
                      <tbody>
                        {progress.goalsSummary.goals.map((g, i) => (
                          <tr key={i}>
                            <td><strong>{g.title}</strong><div className="muted">{g.category}</div></td>
                            <td><StatusBadge status={g.currentStatus} /></td>
                            <td>{g.progressNotes || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">Areas Requiring Continued Support</div>
              <div className="panel-body">
                {(progress.areasNeedingContinuedSupport || []).length === 0 ? (
                  <p className="muted">No categories below the support threshold.</p>
                ) : (
                  progress.areasNeedingContinuedSupport.map((a) => (
                    <ProgressMeter
                      key={a.category}
                      label={a.category}
                      value={a.percentage}
                      max={100}
                      note={a.supportLevel}
                    />
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">Specialist Session Feedback</div>
            <div className="panel-body">
              {(progress.specialistFeedback || []).length === 0 ? (
                <p className="muted">No feedback recorded yet.</p>
              ) : (
                <table className="erp-table">
                  <thead><tr><th>Date</th><th>Activity</th><th>By</th><th>Observations</th><th>Improvements</th><th>Next Recommendation</th></tr></thead>
                  <tbody>
                    {progress.specialistFeedback.map((f, i) => (
                      <tr key={i}>
                        <td>{formatDate(f.date)}</td>
                        <td>{f.method}</td>
                        <td>{f.specialist}</td>
                        <td>{f.observations || '—'}</td>
                        <td>{f.improvements || '—'}</td>
                        <td>{f.recommendations || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">Published Progress Reports</div>
            <div className="panel-body">
              {progress.reports.length === 0 ? (
                <p className="muted">No progress reports published yet.</p>
              ) : (
                <table className="erp-table">
                  <thead><tr><th>ID</th><th>Date</th><th>Specialist</th><th>Attendance</th><th>Observations</th><th>Recommendations</th></tr></thead>
                  <tbody>
                    {progress.reports.map((r) => (
                      <tr key={r._id}>
                        <td>{r.reportId}</td>
                        <td>{formatDate(r.reportDate)}</td>
                        <td>{r.specialist?.name || '—'}</td>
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
    </div>
  );
}
