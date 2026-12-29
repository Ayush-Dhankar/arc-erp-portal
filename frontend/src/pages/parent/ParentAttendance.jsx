import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function ParentAttendance() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/training-sessions')
      .then((res) => setSessions(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Attendance History &amp; Session Feedback</h2>
          <div className="page-subtitle">Daily attendance, participation, improvements &amp; specialist recommendations</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading records...</p>
          ) : sessions.length === 0 ? (
            <p className="muted">No attendance records yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Activity / Mode</th>
                    <th>By</th>
                    <th>Attendance</th>
                    <th>Participation</th>
                    <th>Observations &amp; Feedback</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={s._id}>
                      <td>{formatDate(s.sessionDate)}</td>
                      <td><strong>{s.trainingMethod?.name}</strong><div className="muted">{s.mode || 'Offline'}</div></td>
                      <td>{s.specialist?.name || s.trainer?.name || '—'}</td>
                      <td><StatusBadge status={s.attendanceStatus} /></td>
                      <td>{s.participation || '—'}</td>
                      <td>
                        {s.performanceObservations || '—'}
                        {s.improvements && <div className="muted">Improvements: {s.improvements}</div>}
                        {s.difficulties && <div className="muted">Difficulties: {s.difficulties}</div>}
                        {s.nextSessionRecommendations && <div className="muted">Next: {s.nextSessionRecommendations}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
