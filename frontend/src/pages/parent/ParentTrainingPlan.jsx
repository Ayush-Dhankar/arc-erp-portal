import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function ParentTrainingPlan() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/training-plans')
      .then((res) => setPlans(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Personalized Training Plan &amp; Development Goals</h2>
          <div className="page-subtitle">Read-only view of individualized goals, activities &amp; specialist instructions</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading ? (
        <p>Loading training plans...</p>
      ) : plans.length === 0 ? (
        <div className="panel"><div className="panel-body muted">No training plans assigned yet.</div></div>
      ) : (
        plans.map((pl) => (
          <div className="panel" key={pl._id}>
            <div className="panel-header">
              <span>{pl.planId}: {pl.title}</span>
              <StatusBadge status={pl.status} />
            </div>
            <div className="panel-body">
              <div className="detail-grid" style={{ marginBottom: '12px' }}>
                <div className="detail-item"><strong>Student</strong>{pl.student?.name}</div>
                <div className="detail-item"><strong>Specialist</strong>{pl.specialist?.name} ({pl.specialist?.specialization})</div>
                <div className="detail-item"><strong>Category</strong>{pl.trainingCategory || 'Multi-domain'}</div>
                <div className="detail-item"><strong>Start / Review</strong>{formatDate(pl.startDate)} / {formatDate(pl.reviewDate)}</div>
                <div className="detail-item"><strong>Initial Performance</strong>{pl.initialPerformance || '—'}</div>
                <div className="detail-item"><strong>Target Performance</strong>{pl.targetPerformance || '—'}</div>
                <div className="detail-item" style={{ gridColumn: '1 / -1' }}><strong>Objectives</strong>{pl.objectives || '—'}</div>
                {pl.specialInstructions && (
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}><strong>Professional Instructions</strong>{pl.specialInstructions}</div>
                )}
              </div>

              {(pl.developmentGoals || []).length > 0 && (
                <div style={{ marginBottom: '14px' }}>
                  <h4 style={{ marginBottom: '6px', color: '#1b365d' }}>Development Goals</h4>
                  <table className="erp-table">
                    <thead><tr><th>Goal</th><th>Category</th><th>Baseline</th><th>Target</th><th>Status</th><th>Notes</th></tr></thead>
                    <tbody>
                      {pl.developmentGoals.map((g) => (
                        <tr key={g._id}>
                          <td><strong>{g.title}</strong></td>
                          <td>{g.category}</td>
                          <td>{g.baseline || '—'}</td>
                          <td>{g.target || '—'}</td>
                          <td><StatusBadge status={g.currentStatus} /></td>
                          <td>{g.progressNotes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <h4 style={{ marginBottom: '6px', color: '#1b365d' }}>Assigned Activities</h4>
              <table className="erp-table">
                <thead>
                  <tr><th>Training Activity</th><th>Trainer</th><th>Frequency</th><th>Duration</th><th>Objective</th></tr>
                </thead>
                <tbody>
                  {(pl.methods || []).map((m, i) => (
                    <tr key={i}>
                      <td><strong>{m.trainingMethod?.name}</strong></td>
                      <td>{m.trainer?.name || 'Specialist-led'}</td>
                      <td>{m.frequency}</td>
                      <td>{m.sessionDurationMinutes} min</td>
                      <td>{m.objective || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
