import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import DashboardRouter from './pages/DashboardRouter';
import DigitalTwin from './pages/DigitalTwin';
import CampusOps from './pages/CampusOps';
import LeaveFineManagement from './pages/LeaveFineManagement';
import AttendancePage from './pages/AttendancePage';
import InternalMarksPage from './pages/InternalMarksPage';
import FacultyAnalyticsPage from './pages/FacultyAnalyticsPage';
import NotFound from './pages/NotFound';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardRouter />} />
        <Route path="/campus-ops" element={<CampusOps />} />
        <Route path="/leave-fine" element={<LeaveFineManagement />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/internal-marks" element={<InternalMarksPage />} />
        <Route path="/faculty" element={<FacultyAnalyticsPage />} />
        <Route path="/digital-twin" element={<DigitalTwin />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
