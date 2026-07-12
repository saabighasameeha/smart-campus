import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function AssignmentCollectionPanel() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [selected, setSelected] = useState('');
  const [status, setStatus] = useState(null);
  const [duration, setDuration] = useState(10);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { data } = await api.get(`/assignments/faculty/${user._id}`);
        setAssignments(data.assignments);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load assignments');
      }
    })();
  }, [user]);

  const loadStatus = async (assignmentId) => {
    if (!assignmentId) return;
    try {
      const { data } = await api.get(`/assignment-collection/${assignmentId}/active`);
      setStatus(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load collection status');
    }
  };

  const handleSelect = (e) => {
    const val = e.target.value;
    setSelected(val);
    setStatus(null);
    if (val) loadStatus(val);
  };

  const startCollection = async () => {
    try {
      await api.post(`/assignment-collection/${selected}/start`, { durationMinutes: Number(duration) });
      await loadStatus(selected);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start collection');
    }
  };

  const closeCollection = async () => {
    try {
      await api.put(`/assignment-collection/${selected}/close`);
      await loadStatus(selected);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to close collection');
    }
  };

  return (
    <div className="card">
      <h2 className="font-semibold text-gray-800 dark:text-white mb-3">📥 Smart Assignment Collection</h2>
      {error && <div className="text-red-500 text-sm mb-2">{error}</div>}

      <div className="flex flex-wrap gap-2 mb-4">
        <select
          value={selected}
          onChange={handleSelect}
          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
        >
          <option value="">Select assignment</option>
          {assignments.map((a) => (
            <option key={a._id} value={a._id}>
              {a.title} ({a.subject?.code})
            </option>
          ))}
        </select>

        {!status?.session && (
          <>
            <input
              type="number"
              min="1"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-24 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
              title="Duration in minutes"
            />
            <button onClick={startCollection} disabled={!selected} className="btn-primary text-sm whitespace-nowrap">
              Start Collection
            </button>
          </>
        )}
        {status?.session && (
          <button onClick={closeCollection} className="text-sm bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg whitespace-nowrap">
            Close Collection
          </button>
        )}
      </div>

      {status?.session && (
        <p className="text-xs text-green-600 mb-3">
          🟢 Collection open — closes at {new Date(status.session.closesAt).toLocaleTimeString()}
        </p>
      )}

      {status && (
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="font-medium text-green-600 mb-1">Submitted ({status.submittedCount})</p>
            {status.submittedStudents.map((s) => (
              <p key={s._id} className="text-gray-600 dark:text-gray-300 text-xs">
                {s.name} ({s.rollNumber})
              </p>
            ))}
          </div>
          <div>
            <p className="font-medium text-red-500 mb-1">Pending ({status.pendingCount})</p>
            {status.pendingStudents.map((s) => (
              <p key={s._id} className="text-gray-600 dark:text-gray-300 text-xs">
                {s.name} ({s.rollNumber})
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
