import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import StatCard from '../components/StatCard';
import AttendanceSessionPanel from '../components/AttendanceSessionPanel';
import AssignmentCollectionPanel from '../components/AssignmentCollectionPanel';
import IssueFinePanel from '../components/IssueFinePanel';

export default function FacultyDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [dash, leaves] = await Promise.all([
          api.get(`/users/dashboard/faculty/${user._id}`),
          api.get('/leaves/pending'),
        ]);
        setSummary(dash.data);
        setPendingLeaves(leaves.data.leaves);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard');
      }
    })();
  }, [user]);

  const handleReview = async (id, decision) => {
    await api.put(`/leaves/${id}/review`, { decision });
    setPendingLeaves((prev) => prev.filter((l) => l._id !== id));
  };

  if (error) return <div className="p-6 text-red-500">{error}</div>;
  if (!summary) return <div className="p-6 text-gray-500">Loading dashboard...</div>;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Faculty Dashboard - {user.name}</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard icon="📚" label="Subjects Handled" value={summary.subjectsHandled} />
        <StatCard icon="📝" label="Pending Leave Approvals" value={summary.pendingLeaveApprovals} accent="text-yellow-500" />
        <StatCard icon="✅" label="Subjects" value={summary.subjects?.map((s) => s.code).join(', ') || '—'} accent="text-green-500" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <AttendanceSessionPanel subjects={summary.subjects} />
        <AssignmentCollectionPanel />
      </div>

      <IssueFinePanel />

      <div className="card">
        <h2 className="font-semibold text-gray-800 dark:text-white mb-4">Leave Requests Awaiting Review</h2>
        {pendingLeaves.length === 0 ? (
          <p className="text-sm text-gray-500">No pending leave requests.</p>
        ) : (
          <div className="space-y-3">
            {pendingLeaves.map((l) => (
              <div key={l._id} className="border border-gray-100 dark:border-gray-700 rounded-lg p-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-gray-800 dark:text-white">
                      {l.student?.name} ({l.student?.rollNumber})
                    </p>
                    <p className="text-xs text-gray-500">
                      {l.leaveType} · {new Date(l.fromDate).toLocaleDateString()} - {new Date(l.toDate).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{l.reason}</p>
                    {l.aiRecommendation && (
                      <span
                        className={`badge mt-2 inline-block ${
                          l.aiRecommendation.label === 'Recommended to Approve'
                            ? 'bg-green-100 text-green-700'
                            : l.aiRecommendation.label === 'High Attendance Risk'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        AI: {l.aiRecommendation.label}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => handleReview(l._id, 'approved')}
                      className="text-xs bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded-lg"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleReview(l._id, 'rejected')}
                      className="text-xs bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
