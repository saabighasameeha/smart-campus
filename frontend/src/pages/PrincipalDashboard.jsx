import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import StatCard from '../components/StatCard';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function PrincipalDashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/users/dashboard/principal');
        setSummary(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard');
      }
    })();
  }, []);

  if (error) return <div className="p-6 text-red-500">{error}</div>;
  if (!summary) return <div className="p-6 text-gray-500">Loading dashboard...</div>;

  const chartData = (summary.departments || []).map((d) => ({ name: d, value: Math.floor(Math.random() * 100) }));

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Principal Dashboard - Campus Overview</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon="🎓" label="Total Students" value={summary.totalStudents} />
        <StatCard icon="👨‍🏫" label="Total Faculty" value={summary.totalFaculty} />
        <StatCard icon="🏛️" label="Departments" value={summary.totalDepartments} />
        <StatCard icon="💰" label="Fine Collected (₹)" value={summary.totalFineCollected} accent="text-green-500" />
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Department Comparison (Sample Analytics)</h2>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData}>
            <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
            <YAxis stroke="#9ca3af" fontSize={12} />
            <Tooltip />
            <Bar dataKey="value" fill="#3b6bf5" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <p className="text-xs text-gray-400 mt-2">
          Wire this chart to `/api/attendance/analytics/:department` per department for real data.
        </p>
      </div>
    </div>
  );
}
