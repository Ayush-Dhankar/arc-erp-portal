import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { formatDate, getErrorMessage } from '../utils/format';

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications?limit=100');
      setItems(res.data.items || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    load();
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Notifications</h2>
          <div className="page-subtitle">Unread: {unreadCount}</div>
        </div>
        {unreadCount > 0 && (
          <button className="btn btn-secondary btn-sm" onClick={markAllRead}>
            Mark All Read
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading notifications...</p>
          ) : items.length === 0 ? (
            <p className="muted">No notifications yet.</p>
          ) : (
            <table className="erp-table">
              <thead>
                <tr><th>Date</th><th>Type</th><th>Notification</th><th>Student</th><th>Action</th></tr>
              </thead>
              <tbody>
                {items.map((n) => (
                  <tr key={n._id} style={{ backgroundColor: n.isRead ? undefined : '#eff6ff' }}>
                    <td>{formatDate(n.createdAt)}</td>
                    <td><span className="badge">{n.type}</span></td>
                    <td>
                      <strong>{n.title}</strong>
                      <div>{n.message}</div>
                    </td>
                    <td>{n.student?.name || '—'}</td>
                    <td>
                      <div className="btn-group">
                        {n.link && (
                          <Link className="btn btn-secondary btn-sm" to={n.link} onClick={() => !n.isRead && markRead(n._id)}>
                            Open
                          </Link>
                        )}
                        {!n.isRead && (
                          <button className="btn btn-sm" onClick={() => markRead(n._id)}>Mark Read</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
