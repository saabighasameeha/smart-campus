import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function CrDashboard() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [students, setStudents] = useState([]);
  const [liveStatus, setLiveStatus] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { data } = await api.get('/assignments/class', {
          params: { department: user.department, year: user.year, section: user.section },
        });
        setAssignments(data.assignments);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load assignments');
      }
    })();
  }, [user]);

  // Poll the live collection window every 5s while an assignment is selected
  useEffect(() => {
    if (!selected) {
      setLiveStatus(null);
      return;
    }
    const loadLive = async () => {
      try {
        const { data } = await api.get(`/assignment-collection/${selected._id}/active`);
        setLiveStatus(data);
      } catch (err) {
        // silent - live panel is best-effort
      }
    };
    loadLive();
    const interval = setInterval(loadLive, 5000);
    return () => clearInterval(interval);
  }, [selected]);

  const confirmCollection = async () => {
    try {
      await api.put(`/assignment-collection/${selected._id}/confirm`);
      setLiveStatus((prev) => (prev ? { ...prev, confirmed: true } : prev));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to confirm collection');
    }
  };

  const loadSubmissions = async (assignment) => {
    setSelected(assignment);
    try {
      const { data } = await api.get(`/assignments/faculty-analytics/${assignment._id}`);
      // faculty-analytics returns pendingStudents; for full roster with status we fetch per-student
      const { data: classUsers } = await api.get('/users', {
        params: { role: 'student', department: user.department, year: user.year, section: user.section },
      });
      const rows = classUsers.users.map((s) => ({
        student: s,
        status: data.pendingStudents.find((p) => p._id === s._id) ? 'pending' : 'submitted',
      }));
      setStudents(rows);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load submissions');
    }
  };

  const toggleStatus = async (studentRow) => {
    // Find the submission id via student's own submissions list (simplified approach)
    try {
      const { data } = await api.get(`/assignments/student/${studentRow.student._id}`);
      const sub = data.submissions.find((s) => s.assignment._id === selected._id);
      if (!sub) return;
      const newStatus = studentRow.status === 'submitted' ? 'pending' : 'submitted';
      await api.put(`/assignments/submission/${sub._id}`, { status: newStatus });
      setStudents((prev) =>
        prev.map((r) => (r.student._id === studentRow.student._id ? { ...r, status: newStatus } : r))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update submission');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white">CR Dashboard — Assignment Tracking</h1>
      {error && <div className="text-red-500 text-sm">{error}</div>}

      <div className="grid md:grid-cols-3 gap-6">
        <div className="card md:col-span-1">
          <h2 className="font-semibold text-gray-800 dark:text-white mb-3">Class Assignments</h2>
          <div className="space-y-2">
            {assignments.map((a) => (
              <button
                key={a._id}
                onClick={() => loadSubmissions(a)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm ${
                  selected?._id === a._id ? 'bg-primary-500 text-white' : 'bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                }`}
              >
                {a.title}
                <span className="block text-xs opacity-70">Due {new Date(a.dueDate).toLocaleDateString()}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="card md:col-span-2 space-y-4">
          <div>
            <h2 className="font-semibold text-gray-800 dark:text-white mb-3">
              {selected ? `Submissions - ${selected.title}` : 'Select an assignment'}
            </h2>
            {students.length === 0 ? (
              <p className="text-sm text-gray-500">No data to show.</p>
            ) : (
              <div className="space-y-2">
                {students.map((row) => (
                  <label
                    key={row.student._id}
                    className="flex items-center justify-between border-b border-gray-100 dark:border-gray-700 pb-2 cursor-pointer"
                  >
                    <span className="text-sm text-gray-700 dark:text-gray-200">
                      {row.student.name} ({row.student.rollNumber})
                    </span>
                    <input
                      type="checkbox"
                      checked={row.status === 'submitted'}
                      onChange={() => toggleStatus(row)}
                      className="w-5 h-5 accent-primary-500"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          {selected && liveStatus && (
            <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold text-gray-800 dark:text-white text-sm">📥 Live Collection Window</h3>
                {liveStatus.session ? (
                  <span className="badge bg-green-100 text-green-700">
                    Open — closes {new Date(liveStatus.session.closesAt).toLocaleTimeString()}
                  </span>
                ) : (
                  <span className="badge bg-gray-100 text-gray-500">Not open</span>
                )}
              </div>
              <p className="text-xs text-gray-500 mb-2">
                {liveStatus.submittedCount} submitted · {liveStatus.pendingCount} pending
              </p>
              {!liveStatus.session && liveStatus.submittedCount > 0 && (
                <button onClick={confirmCollection} className="btn-primary text-xs">
                  Confirm Collection to Faculty
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
