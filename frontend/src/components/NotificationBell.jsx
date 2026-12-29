import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function NotificationBell({ role }) {
  const [unread, setUnread] = useState(0);

  const fetchCount = () => {
    api
      .get('/notifications?limit=1')
      .then((res) => setUnread(res.data.unreadCount || 0))
      .catch(() => {});
  };

  useEffect(() => {
    fetchCount();
    const timer = setInterval(fetchCount, 30000);
    return () => clearInterval(timer);
  }, []);

  const target =
    role === 'admin'
      ? '/admin/notifications'
      : role === 'specialist'
      ? '/specialist/notifications'
      : '/parent/notifications';

  return (
    <Link to={target} className="btn btn-secondary btn-sm" style={{ position: 'relative' }}>
      Notifications {unread > 0 && <span className="badge badge-red" style={{ marginLeft: '4px' }}>{unread}</span>}
    </Link>
  );
}
