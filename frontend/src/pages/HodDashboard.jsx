import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import StatCard from '../components/StatCard';

const leaveTypeLabels = {
  sick: 'Sick Leave',
  on_duty: 'On Duty (OD)',
  personal: 'Personal Leave',
  emergency: 'Emergency Leave',
};

export default function HodDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [atRisk, setAtRisk] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [leaveReport, setLeaveReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.department) return;
    (async () => {
      try {
        const [dash, risk, leaves, report] = await Promise.all([
          api.get(`/users/dashboard/hod/${user.department}`),
          api.get(`/digital-twin/at-risk/${user.department}`),
          api.get(`/leaves/pending-hod/${user.department}`),
          api.get(`/leaves/department-report/${user.department}`),
        ]);
        setSummary(dash.data);
        setAtRisk(risk.data.atRiskStudents);
        setPendingLeaves(leaves.data.leaves);
        setLeaveReport(report.data);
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

  const riskColor = { high: 'bg-red-100 text-red-700', medium: 'bg-yellow-100 text-yellow-700', low: 'bg-green-100 text-green-700' };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white">HOD Dashboard - {summary.department}</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard icon="👨‍🏫" label="Faculty" value={summary.facultyCount} />
        <StatCard icon="🎓" label="Students" value={summary.studentCount} />
        <StatCard icon="📘" label="Subjects" value={summary.subjectCount} />
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-800 dark:text-white mb-4">🤖 AI: At-Risk Students</h2>
        {atRisk.length === 0 ? (
          <p className="text-sm text-gray-500">No at-risk students detected. 🎉</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100 dark:border-gray-700">
                  <th className="py-2">Student</th>
                  <th>Attendance %</th>
                  <th>Assignment Score</th>
                  <th>Internal Marks %</th>
                  <th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {atRisk.map((r) => (
                  <tr key={r.student._id} className="border-b border-gray-50 dark:border-gray-800">
                    <td className="py-2 text-gray-800 dark:text-white">
                      {r.student.name} ({r.student.rollNumber})
                    </td>
                    <td>{r.attendancePercentage}%</td>
                    <td>{r.assignmentScore}</td>
                    <td>{r.internalMarksPercentage}%</td>
                    <td>
                      <span className={`badge ${riskColor[r.dropoutRisk]}`}>{r.dropoutRisk}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-800 dark:text-white mb-4">📝 Long Leave Requests Awaiting Your Approval</h2>
        {pendingLeaves.length === 0 ? (
          <p className="text-sm text-gray-500">No long leave requests pending.</p>
        ) : (
          <div className="space-y-3">
            {pendingLeaves.map((l) => (
              <div key={l._id} className="border border-gray-100 dark:border-gray-700 rounded-lg p-3 flex justify-between items-start">
                <div>
                  <p className="font-medium text-gray-800 dark:text-white">
                    {l.student?.name} ({l.student?.rollNumber}) · Year {l.student?.year} - {l.student?.section}
                  </p>
                  <p className="text-xs text-gray-500">
                    {leaveTypeLabels[l.leaveType] || l.leaveType} · {new Date(l.fromDate).toLocaleDateString()} -{' '}
                    {new Date(l.toDate).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{l.reason}</p>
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
            ))}
          </div>
        )}
      </div>

      {leaveReport && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 dark:text-white mb-4">📊 Monthly Leave Statistics — {leaveReport.department}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard icon="📋" label="Total Requests" value={leaveReport.total} />
            <StatCard icon="✅" label="Approved" value={leaveReport.approved} accent="text-green-500" />
            <StatCard icon="❌" label="Rejected" value={leaveReport.rejected} accent="text-red-500" />
            <StatCard icon="⏳" label="Pending" value={leaveReport.pending} accent="text-yellow-500" />
          </div>
        </div>
      )}
    </div>
  );
}
