import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLabel = {
    student: 'Student',
    cr: 'Class Representative',
    faculty: 'Faculty',
    hod: 'HOD',
    principal: 'Principal',
    admin: 'Office / Admin',
  };

  return (
    <nav className="bg-white/90 dark:bg-gray-800/90 backdrop-blur border-b border-gray-100 dark:border-gray-700 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-2">
        <span className="text-xl">🎓</span>
        <div>
          <div className="font-bold text-gray-800 dark:text-white">Smart Campus</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">College Operations Platform</div>
        </div>
      </div>
      <div className="flex items-center gap-4">
        {user && (
          <span className="text-sm text-gray-600 dark:text-gray-300 hidden sm:block">
            {user.name} · <span className="text-primary-600 dark:text-primary-400">{roleLabel[user.role] || user.role}</span>
          </span>
        )}
        <button
          onClick={() => setDark(!dark)}
          className="text-lg px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          title="Toggle dark mode"
        >
          {dark ? '☀️' : '🌙'}
        </button>
        {user && (
          <button onClick={handleLogout} className="text-sm text-red-500 hover:text-red-600 font-medium">
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}
