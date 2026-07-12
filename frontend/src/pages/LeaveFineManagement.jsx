import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import LeaveApplyPanel from '../components/LeaveApplyPanel';
import FineOfficePanel from '../components/FineOfficePanel';
import StatCard from '../components/StatCard';

export default function LeaveFineManagement() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { data } = await api.get(`/users/dashboard/student/${user._id}`);
        setSummary(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load leave and fine summary.');
      }
    })();
  }, [user]);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Leave & Fine Management</h1>
        <p className="text-sm text-gray-500">Review leave applications, manage fine payments, and keep student records in sync.</p>
      </div>

      {error && <div className="text-sm text-red-500">{error}</div>}

      {summary && (
        <div className="grid md:grid-cols-3 gap-4">
          <StatCard icon="📝" label="Pending Leaves" value={summary.pendingLeaves} accent="text-yellow-500" />
          <StatCard icon="💰" label="Pending Fines" value={summary.pendingFines} accent="text-red-500" />
          <StatCard icon="📅" label="Attendance" value={`${summary.attendancePercentage}%`} accent="text-primary-600" />
        </div>
      )}

      <div className="grid xl:grid-cols-2 gap-6">
        <LeaveApplyPanel studentId={user?._id} />
        <FineOfficePanel />
      </div>
    </div>
  );
}
