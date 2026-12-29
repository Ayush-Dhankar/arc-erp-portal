import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { DAYS_OF_WEEK, formatDate, getErrorMessage } from '../../utils/format';

export default function ParentSchedule() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/schedules')
      .then((res) => setSchedules(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const recurringByDay = DAYS_OF_WEEK.map((day) => ({
    day,
    items: schedules
      .filter((s) => s.isRecurring && s.status !== 'Cancelled' && (s.recurringDays || []).includes(day))
      .sort((a, b) => a.startTime.localeCompare(b.startTime)),
  })).filter((g) => g.items.length > 0);

  const singleDateItems = schedules.filter((s) => !s.isRecurring);

  const renderJoin = (item) => {
    if (item.mode === 'Online' && item.meetingLink) {
      return (
        <a
          href={item.meetingLink}
          target="_blank"
          rel="noreferrer"
          className={`btn btn-sm ${item.status === 'Live' ? 'btn-success' : ''}`}
        >
          {item.status === 'Live' ? 'Join Live Session' : 'Join Online Session'}
        </a>
      );
    }
    return <span className="muted">{item.mode === 'Online' ? 'Link pending' : 'Offline'}</span>;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Online &amp; Offline Training Schedule</h2>
          <div className="page-subtitle">Join live online sessions directly via meeting links</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading ? (
        <p>Loading schedule...</p>
      ) : schedules.length === 0 ? (
        <div className="panel"><div className="panel-body muted">No training schedule recorded yet.</div></div>
      ) : (
        <div>
          {singleDateItems.length > 0 && (
            <div className="panel">
              <div className="panel-header">Scheduled Single-Date Sessions</div>
              <div className="panel-body">
                <table className="erp-table">
                  <thead>
                    <tr><th>Date &amp; Time</th><th>Activity</th><th>Specialist / Trainer</th><th>Mode</th><th>Status</th><th>Join</th></tr>
                  </thead>
                  <tbody>
                    {singleDateItems.map((item) => (
                      <tr key={item._id}>
                        <td>{formatDate(item.date)}<div className="muted">{item.startTime} - {item.endTime}</div></td>
                        <td><strong>{item.trainingMethod?.name}</strong></td>
                        <td>{item.specialist?.name || item.trainer?.name || '—'}</td>
                        <td><span className={`badge ${item.mode === 'Online' ? 'badge-blue' : ''}`}>{item.mode || 'Offline'}</span></td>
                        <td><StatusBadge status={item.status} /></td>
                        <td>{renderJoin(item)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {recurringByDay.map((group) => (
            <div className="timetable-day" key={group.day}>
              <h4>{group.day}</h4>
              <table className="erp-table">
                <thead>
                  <tr><th>Time</th><th>Training Method</th><th>Specialist / Trainer</th><th>Mode</th><th>Join</th></tr>
                </thead>
                <tbody>
                  {group.items.map((item) => (
                    <tr key={`${group.day}-${item._id}`}>
                      <td><strong>{item.startTime} - {item.endTime}</strong></td>
                      <td>{item.trainingMethod?.name}</td>
                      <td>{item.specialist?.name || item.trainer?.name || '—'}</td>
                      <td><span className={`badge ${item.mode === 'Online' ? 'badge-blue' : ''}`}>{item.mode || 'Offline'}</span></td>
                      <td>{renderJoin(item)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
