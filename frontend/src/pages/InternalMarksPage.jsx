import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import StatCard from '../components/StatCard';

export default function InternalMarksPage() {
  const { user } = useAuth();
  const [marks, setMarks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;

    (async () => {
      try {
        const endpoint = user.role === 'student' || user.role === 'cr'
          ? `/internal-marks/student/${user._id}`
          : `/internal-marks/analytics/${user._id}`;

        const { data } = await api.get(endpoint);

        if (data.marks) {
          setMarks(data.marks);
        } else if (data.subjectSummary) {
          setAnalytics(data);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load internal marks data.');
      }
    })();
  }, [user]);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Internal Marks & Academic Performance</h1>
        <p className="text-sm text-gray-500">View subject-wise internal marks, analytics, and AI-backed academic risk insights.</p>
      </div>

      {error && <div className="text-sm text-red-500">{error}</div>}

      {analytics && (
        <div className="grid md:grid-cols-2 gap-4">
          <StatCard icon="📊" label="Overall" value={`${analytics.overall}%`} accent="text-primary-600" />
          <StatCard icon="⚠️" label="Risk" value={analytics.riskProfile?.riskLevel || 'stable'} accent="text-yellow-500" />
        </div>
      )}

      {analytics?.subjectSummary?.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Subject-wise Performance</h2>
          <div className="space-y-2">
            {analytics.subjectSummary.map((item, index) => (
              <div key={`${item.subject}-${index}`} className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-2">
                <span className="text-sm text-gray-700 dark:text-gray-300">{item.subject}</span>
                <span className="text-sm font-semibold text-gray-800 dark:text-white">{item.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {marks.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Internal Mark Records</h2>
          <div className="space-y-2">
            {marks.map((mark) => (
              <div key={mark._id} className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-2">
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{mark.subject?.name || 'Subject'}</p>
                  <p className="text-xs text-gray-500">Type: {mark.type || 'Internal'}</p>
                </div>
                <span className="text-sm font-semibold text-gray-800 dark:text-white">{mark.marksObtained}/{mark.maxMarks}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
