import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import StudentProfileSearch from '../components/StudentProfileSearch';
import StatCard from '../components/StatCard';

const modules = [
  { title: 'Smart Attendance', description: 'Track period-wise attendance, alerts, and parent communication.', icon: '📅', path: '/attendance' },
  { title: 'Academic Performance', description: 'Monitor internal marks, assignments, and AI-based predictions.', icon: '📘', path: '/internal-marks' },
  { title: 'Leave & Fine Management', description: 'Review approvals, fines, and department-level reports.', icon: '🧾', path: '/leave-fine' },
  { title: 'Faculty & HOD Analytics', description: 'Understand workload, pass rates, and performance trends.', icon: '👨‍🏫', path: '/faculty' },
];

export default function CampusOps() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;

    const getDashboardSummary = async () => {
      try {
        let endpoint = null;

        if (user.role === 'principal' || user.role === 'admin') {
          endpoint = '/users/dashboard/principal';
        } else if (user.role === 'hod') {
          endpoint = `/users/dashboard/hod/${user.department || ''}`;
        }

        if (!endpoint) {
          setSummary(null);
          setError('');
          return;
        }

        const { data } = await api.get(endpoint);
        setSummary(data);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load campus operations summary.');
      }
    };

    getDashboardSummary();
  }, [user]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Campus Operations Center</h1>
          <p className="text-sm text-gray-500">Enterprise-ready modules for attendance, performance, leaves, fines, and student insight.</p>
        </div>
        <div className="text-sm text-gray-500">Role: {user?.role || 'User'}</div>
      </div>

      {error && <div className="text-sm text-red-500">{error}</div>}

      {summary && (
        <div className="grid md:grid-cols-3 gap-4">
          <StatCard icon="🏛️" label="Department" value={summary.department || 'Campus'} accent="text-primary-600" />
          <StatCard icon="🎓" label="Students" value={summary.studentCount || summary.totalStudents || 0} accent="text-green-600" />
          <StatCard icon="👨‍🏫" label="Faculty" value={summary.facultyCount || summary.totalFaculty || 0} accent="text-blue-600" />
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {modules.map((item) => (
          <div
            key={item.title}
            role="button"
            tabIndex={0}
            onClick={() => {
              console.log('card clicked', item.path);
              navigate(item.path);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                console.log('card clicked', item.path);
                navigate(item.path);
              }
            }}
            className="card space-y-2 text-left hover:scale-[1.01] cursor-pointer"
          >
            <div className="text-3xl">{item.icon}</div>
            <h3 className="font-semibold text-gray-800 dark:text-white">{item.title}</h3>
            <p className="text-sm text-gray-500">{item.description}</p>
          </div>
        ))}
      </div>

      <StudentProfileSearch />
    </div>
  );
}
