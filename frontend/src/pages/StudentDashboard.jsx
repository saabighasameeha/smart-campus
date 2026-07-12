import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import StatCard from '../components/StatCard';
import LeaveApplyPanel from '../components/LeaveApplyPanel';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [dash, subs, att] = await Promise.all([
          api.get(`/users/dashboard/student/${user._id}`),
          api.get(`/assignments/student/${user._id}`),
          api.get(`/attendance/student/${user._id}`),
        ]);
        setSummary(dash.data);
        setAssignments(subs.data.submissions);
        setAttendance(att.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data');
      }
    })();
  }, [user]);

  const [submitMsg, setSubmitMsg] = useState({});

  const handleSubmit = async (assignmentId) => {
    setSubmitMsg((m) => ({ ...m, [assignmentId]: 'Submitting...' }));
    try {
      await api.post(`/assignment-collection/${assignmentId}/submit`);
      setSubmitMsg((m) => ({ ...m, [assignmentId]: '✅ Collected Successfully' }));
      setAssignments((prev) =>
        prev.map((s) => (s.assignment._id === assignmentId ? { ...s, status: 'submitted' } : s))
      );
    } catch (err) {
      setSubmitMsg((m) => ({
        ...m,
        [assignmentId]: err.response?.data?.message || 'Could not submit right now.',
      }));
    }
  };

  if (error) return <div className="p-6 text-red-500">{error}</div>;
  if (!summary) return <div className="p-6 text-gray-500">Loading dashboard...</div>;

  const statusColor = {
    submitted: 'bg-green-100 text-green-700',
    pending: 'bg-yellow-100 text-yellow-700',
    late: 'bg-red-100 text-red-700',
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Welcome, {user.name} 👋</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon="📅" label="Attendance %" value={`${summary.attendancePercentage}%`} accent="text-primary-600" />
        <StatCard icon="📘" label="Pending Assignments" value={summary.pendingAssignments} accent="text-yellow-500" />
        <StatCard icon="💰" label="Pending Fines" value={summary.pendingFines} accent="text-red-500" />
        <StatCard icon="📝" label="Pending Leaves" value={summary.pendingLeaves} accent="text-blue-500" />
      </div>

      {attendance?.prediction && (
        <div
          className={`card border-l-4 ${
            attendance.prediction.atRisk ? 'border-red-400' : 'border-green-400'
          }`}
        >
          <p className="font-semibold text-gray-800 dark:text-white">AI Attendance Insight</p>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{attendance.prediction.message}</p>
        </div>
      )}

      <div className="card">
        <h2 className="font-semibold text-gray-800 dark:text-white mb-4">My Assignments</h2>
        {assignments.length === 0 ? (
          <p className="text-sm text-gray-500">No assignments yet.</p>
        ) : (
          <div className="space-y-2">
            {assignments.map((s) => (
              <div key={s._id} className="border-b border-gray-100 dark:border-gray-700 pb-2">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-800 dark:text-white">{s.assignment?.title}</p>
                    <p className="text-xs text-gray-500">
                      {s.assignment?.subject?.name} · Due {new Date(s.assignment?.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`badge ${statusColor[s.status] || 'bg-gray-100 text-gray-600'}`}>{s.status}</span>
                    {s.status !== 'submitted' && (
                      <button
                        onClick={() => handleSubmit(s.assignment._id)}
                        className="text-xs bg-primary-500 hover:bg-primary-600 text-white px-3 py-1.5 rounded-lg"
                      >
                        Submit
                      </button>
                    )}
                  </div>
                </div>
                {submitMsg[s.assignment?._id] && (
                  <p className="text-xs text-gray-500 mt-1">{submitMsg[s.assignment._id]}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <LeaveApplyPanel studentId={user._id} />
    </div>
  );
}
