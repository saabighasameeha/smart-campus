import React, { useState } from 'react';
import api from '../api/axios';

export default function StudentProfileSearch() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const { data } = await api.get('/users/search', { params: { query: query.trim() } });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to locate the student profile right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Global Student Search</h2>
        <p className="text-sm text-gray-500">Search by roll number, name, or email to pull up attendance, marks, leaves, fines, and academic insights.</p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try a roll number or student name"
          className="flex-1 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
        />
        <button type="submit" className="btn-primary text-sm" disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && <div className="text-sm text-red-500">{error}</div>}

      {result?.student && (
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-100 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-900/60">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-gray-800 dark:text-white">{result.student.name}</p>
                <p className="text-sm text-gray-500">
                  {result.student.rollNumber} · {result.student.department} · {result.student.year} {result.student.section}
                </p>
              </div>
              <span className="badge bg-primary-50 text-primary-700">{result.student.role}</span>
            </div>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="card p-4">
              <p className="stat-label">Attendance</p>
              <p className="stat-value">{result.attendancePercentage}%</p>
            </div>
            <div className="card p-4">
              <p className="stat-label">Assignment Score</p>
              <p className="stat-value">{result.performanceSummary?.assignmentScore ?? 0}%</p>
            </div>
            <div className="card p-4">
              <p className="stat-label">Internal Marks</p>
              <p className="stat-value">{result.performanceSummary?.internalMarksPercentage ?? 0}%</p>
            </div>
            <div className="card p-4">
              <p className="stat-label">Risk Profile</p>
              <p className="stat-value text-sm capitalize">{result.performanceSummary?.riskProfile?.riskLevel || 'Stable'}</p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="card p-4">
              <p className="font-semibold text-gray-800 dark:text-white mb-2">Leave History</p>
              <p className="text-sm text-gray-500">{result.leaveHistory?.length || 0} records</p>
            </div>
            <div className="card p-4">
              <p className="font-semibold text-gray-800 dark:text-white mb-2">Fine History</p>
              <p className="text-sm text-gray-500">{result.fineHistory?.length || 0} records</p>
            </div>
            <div className="card p-4">
              <p className="font-semibold text-gray-800 dark:text-white mb-2">AI Insight</p>
              <p className="text-sm text-gray-500">{result.performanceSummary?.riskProfile?.recommendations?.[0] || 'No concerns detected.'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
