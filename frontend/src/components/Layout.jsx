import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import { useAuth } from '../context/AuthContext';

const baseTabs = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/campus-ops', label: 'Campus Ops' },
  { path: '/digital-twin', label: 'Digital Twin' },
];

export default function Layout() {
  const location = useLocation();
  const { user } = useAuth();

  const tabs = baseTabs.filter((tab) => {
    if (tab.path === '/digital-twin' && user?.role === 'admin') {
      return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar />
      <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-6 flex flex-wrap gap-2">
        {tabs.map((t) => {
          const active = location.pathname.startsWith(t.path);
          return (
            <Link
              key={t.path}
              to={t.path}
              className={`py-3 px-2 text-sm font-medium border-b-2 transition-colors ${
                active
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
      <Outlet />
    </div>
  );
}
