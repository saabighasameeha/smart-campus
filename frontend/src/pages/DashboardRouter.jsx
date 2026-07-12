import React from 'react';
import { useAuth } from '../context/AuthContext';
import StudentDashboard from './StudentDashboard';
import FacultyDashboard from './FacultyDashboard';
import HodDashboard from './HodDashboard';
import PrincipalDashboard from './PrincipalDashboard';
import CrDashboard from './CrDashboard';
import AdminDashboard from './AdminDashboard';

export default function DashboardRouter() {
  const { user } = useAuth();

  switch (user?.role) {
    case 'student':
      return <StudentDashboard />;
    case 'cr':
      return <CrDashboard />;
    case 'faculty':
      return <FacultyDashboard />;
    case 'hod':
      return <HodDashboard />;
    case 'principal':
      return <PrincipalDashboard />;
    case 'admin':
      return <AdminDashboard />;
    default:
      return <div className="p-6 text-gray-500">Unknown role.</div>;
  }
}
