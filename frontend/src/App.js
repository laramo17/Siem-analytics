import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import Landing from './components/Landing';
import Analytics from './components/Analytics'; // make sure this exists
import { AuthProvider } from './context/AuthContext';
import useAuth from './hooks/useAuth';

function ProtectedRoute({ children }) {
  const { isAuthenticated, isVerifying } = useAuth();
  if (isVerifying) return null; // could render a spinner here
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { isAuthenticated, login, logout } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={<Login onLogin={() => { /* handled in context */ }} onShowRegister={() => { window.location.href = '/register'; }} />} />
      <Route path="/register" element={<Register onRegister={() => { window.location.href = '/login'; }} />} />
      <Route path="/" element={<ProtectedRoute><Landing /></ProtectedRoute>} />
      <Route path="/analytics/:fileId" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to={isAuthenticated ? '/' : '/login'} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
