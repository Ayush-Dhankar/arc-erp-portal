import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        Loading portal...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    const home =
      user.role === 'admin'
        ? '/admin'
        : user.role === 'specialist'
        ? '/specialist'
        : '/parent';
    return <Navigate to={home} replace />;
  }

  return children;
}
