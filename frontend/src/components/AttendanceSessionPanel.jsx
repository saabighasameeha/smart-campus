import React, { useState } from 'react';
import api from '../api/axios';

export default function AttendanceSessionPanel({ subjects }) {
  const [selectedSubject, setSelectedSubject] = useState('');
  const [session, setSession] = useState(null);
  const [roster, setRoster] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadActive = async (subjectId) => {
    if (!subjectId) return;
    try {
      const { data } = await api.get(`/attendance-sessions/active/${subjectId}`);
      setSession(data.session);
      setRoster(data.roster || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load session');
    }
  };

  const handleSubjectChange = (e) => {
    const val = e.target.value;
    setSelectedSubject(val);
    setSession(null);
    setRoster([]);
    if (val) loadActive(val);
  };

  const startSession = async () => {
    if (!selectedSubject) return;
    setLoading(true);
    setError('');
    try {
      await api.post('/attendance-sessions/start', { subject: selectedSubject });
      await loadActive(selectedSubject);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start session');
    } finally {
      setLoading(false);
    }
  };

  const markArrival = async (studentId) => {
    try {
      const { data } = await api.post('/attendance-sessions/mark', { sessionId: session._id, student: studentId });
      setRoster((prev) =>
        prev.map((r) => (r.student._id === studentId ? { ...r, status: data.computedStatus } : r))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark arrival');
    }
  };

  const closeSession = async () => {
    try {
      await api.put(`/attendance-sessions/${session._id}/close`);
      await loadActive(selectedSubject);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to close session');
    }
  };

  const statusColor = {
    present: 'bg-green-100 text-green-700',
    late: 'bg-yellow-100 text-yellow-700',
    absent: 'bg-red-100 text-red-700',
    not_marked: 'bg-gray-100 text-gray-500',
  };

  return (
    <div className="card">
      <h2 className="font-semibold text-gray-800 dark:text-white mb-3">📅 Live Attendance Session</h2>
      {error && <div className="text-red-500 text-sm mb-2">{error}</div>}

      <div className="flex gap-2 mb-4">
        <select
          value={selectedSubject}
          onChange={handleSubjectChange}
          className="flex-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
        >
          <option value="">Select subject</option>
          {(subjects || []).map((s) => (
            <option key={s._id} value={s._id}>
              {s.name} ({s.code})
            </option>
          ))}
        </select>

        {!session && (
          <button onClick={startSession} disabled={!selectedSubject || loading} className="btn-primary text-sm whitespace-nowrap">
            {loading ? 'Starting...' : 'Start Attendance'}
          </button>
        )}
        {session && (
          <button onClick={closeSession} className="text-sm bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg whitespace-nowrap">
            Close Session
          </button>
        )}
      </div>

      {session && (
        <p className="text-xs text-gray-500 mb-3">
          Started at {new Date(session.startedAt).toLocaleTimeString()} · Present within {session.presentWindowMinutes} min ·
          Late until {session.lateWindowMinutes} min · After that = Absent
        </p>
      )}

      {roster.length > 0 && (
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {roster.map((r) => (
            <div key={r.student._id} className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-2">
              <span className="text-sm text-gray-700 dark:text-gray-200">
                {r.student.name} ({r.student.rollNumber})
              </span>
              <div className="flex items-center gap-2">
                <span className={`badge ${statusColor[r.status]}`}>{r.status.replace('_', ' ')}</span>
                {session && r.status === 'not_marked' && (
                  <button
                    onClick={() => markArrival(r.student._id)}
                    className="text-xs bg-primary-500 hover:bg-primary-600 text-white px-2 py-1 rounded-lg"
                  >
                    Mark Arrived
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
