import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import StatCard from '../components/StatCard';

export default function FacultyAnalyticsPage() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.department) return;

    (async () => {
      try {
        const { data } = await api.get(`/users/hod/faculty/${user.department}`);
        setRecords(data.records || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load faculty analytics.');
      }
    })();
  }, [user]);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Faculty & HOD Analytics</h1>
        <p className="text-sm text-gray-500">Review department faculty, workload, and performance indicators from the existing HOD records API.</p>
      </div>

      {error && <div className="text-sm text-red-500">{error}</div>}

      <div className="grid md:grid-cols-2 gap-4">
        <StatCard icon="👨‍🏫" label="Faculty in Department" value={records.length} accent="text-primary-600" />
        <StatCard icon="📚" label="Workload Focus" value="Subjects + Leaves" accent="text-green-600" />
      </div>

      {records.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Department Faculty Overview</h2>
          <div className="space-y-2">
            {records.map((entry) => (
              <div key={entry.faculty?._id || entry._id} className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-2">
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{entry.faculty?.name || 'Faculty'}</p>
                  <p className="text-xs text-gray-500">Subjects: {entry.subjects?.length || 0} · Leaves: {entry.leaves?.length || 0}</p>
                </div>
                <span className="text-sm font-semibold text-gray-800 dark:text-white">Workload {entry.workload || 0}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
