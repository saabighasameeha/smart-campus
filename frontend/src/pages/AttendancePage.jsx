import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import StatCard from '../components/StatCard';

export default function AttendancePage() {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState(null);
  const [records, setRecords] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;

    (async () => {
      try {
        if (user.role === 'student' || user.role === 'cr') {
          const { data } = await api.get(`/attendance/student/${user._id}`);
          setAttendance(data);
          setRecords(data.records || []);
          return;
        }

        if (user.department) {
          const [{ data: analyticsData }, { data: dashboardData }] = await Promise.all([
            api.get(`/attendance/analytics/${user.department}`),
            api.get(`/users/dashboard/hod/${user.department}`),
          ]);
          setAnalytics(analyticsData);
          setAttendance({ percentage: analyticsData.overallPercentage, prediction: { severity: 'stable' }, ...dashboardData });
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load attendance data.');
      }
    })();
  }, [user]);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Attendance Center</h1>
        <p className="text-sm text-gray-500">Track daily attendance, attendance health, and department-level trends.</p>
      </div>

      {error && <div className="text-sm text-red-500">{error}</div>}

      {attendance && (
        <div className="grid md:grid-cols-3 gap-4">
          <StatCard icon="📅" label="Attendance" value={`${attendance.percentage ?? attendance.overallPercentage ?? 0}%`} accent="text-primary-600" />
          <StatCard icon="⚠️" label="Prediction" value={attendance.prediction?.severity || 'stable'} accent="text-yellow-500" />
          <StatCard icon="🏛️" label="Department" value={user?.department || 'Campus'} accent="text-green-600" />
        </div>
      )}

      {analytics && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 dark:text-white mb-3">Department Attendance Summary</h2>
          <p className="text-sm text-gray-500">Recorded attendance entries: {analytics.totalRecords}</p>
          <p className="text-sm text-gray-500">Overall percentage: {analytics.overallPercentage}%</p>
        </div>
      )}

      {records.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Recent Attendance Records</h2>
          <div className="space-y-2">
            {records.map((record) => (
              <div key={record._id} className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-2">
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{record.subject?.name || 'Subject'}</p>
                  <p className="text-xs text-gray-500">{new Date(record.date).toLocaleDateString()}</p>
                </div>
                <span className={`badge ${record.status === 'present' || record.status === 'late' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {record.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
