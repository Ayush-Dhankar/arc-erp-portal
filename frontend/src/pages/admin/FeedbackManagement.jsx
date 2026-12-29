import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/format';

export default function FeedbackManagement() {
  const [list, setList] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [replyItem, setReplyItem] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('Replied');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/feedback', { params: { status: statusFilter } });
      setList(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const openReply = (item) => {
    setReplyItem(item);
    setReplyText(item.adminReply || '');
    setReplyStatus(item.status === 'Closed' ? 'Closed' : 'Replied');
  };

  const handleReply = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.put(`/feedback/${replyItem._id}/reply`, {
        adminReply: replyText,
        status: replyStatus,
      });
      setMessage('Reply saved.');
      setReplyItem(null);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Parent Feedback &amp; Inquiries</h2>
          <div className="page-subtitle">Review and respond to feedback, home observations, and concerns</div>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Open">Open</option>
          <option value="Replied">Replied</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      <div className="panel">
        <div className="panel-body">
          {loading ? (
            <p>Loading feedback...</p>
          ) : list.length === 0 ? (
            <p className="muted">No feedback records found.</p>
          ) : (
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Parent</th>
                    <th>Student</th>
                    <th>Category</th>
                    <th>Subject &amp; Message</th>
                    <th>Admin Reply</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((item) => (
                    <tr key={item._id}>
                      <td>{formatDate(item.createdAt)}</td>
                      <td>{item.parent?.name}<div className="muted">{item.parent?.phone}</div></td>
                      <td>{item.student?.name}</td>
                      <td>{item.category}</td>
                      <td>
                        <strong>{item.subject}</strong>
                        <div style={{ marginTop: '4px' }}>{item.message}</div>
                      </td>
                      <td>
                        {item.adminReply || '—'}
                        {item.repliedAt && <div className="muted">{formatDate(item.repliedAt)}</div>}
                      </td>
                      <td><StatusBadge status={item.status} /></td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => openReply(item)}>
                          {item.adminReply ? 'Update Reply' : 'Reply'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {replyItem && (
        <Modal title={`Reply to ${replyItem.parent?.name}`} onClose={() => setReplyItem(null)}>
          <p style={{ marginBottom: '10px' }}>
            <strong>Subject:</strong> {replyItem.subject}<br />
            <strong>Message:</strong> {replyItem.message}
          </p>
          <form onSubmit={handleReply}>
            <div className="form-group">
              <label>Reply Message *</label>
              <textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={replyStatus} onChange={(e) => setReplyStatus(e.target.value)}>
                <option value="Replied">Replied</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setReplyItem(null)}>Cancel</button>
              <button type="submit" className="btn">Send Reply</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
