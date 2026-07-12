import React, { useEffect, useState } from 'react';
import api from '../api/axios';

const leaveTypeLabels = {
  sick: 'Sick Leave',
  on_duty: 'On Duty (OD)',
  personal: 'Personal Leave',
  emergency: 'Emergency Leave',
};

const statusColor = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

export default function LeaveApplyPanel({ studentId }) {
  const [leaves, setLeaves] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ leaveType: 'sick', fromDate: '', toDate: '', reason: '' });
  const [proofFile, setProofFile] = useState(null);
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadLeaves = async () => {
    try {
      const { data } = await api.get(`/leaves/student/${studentId}`);
      setLeaves(data.leaves);
    } catch (err) {
      // silent - non-critical
    }
  };

  useEffect(() => {
    if (studentId) loadLeaves();
  }, [studentId]);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (proofFile) formData.append('proof', proofFile);

      const { data } = await api.post('/leaves', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      let text = 'Leave request submitted.';
      if (data.requiresHodApproval) text += ' This is a long leave, so it will be routed to your HOD for approval.';
      setMessage({ type: 'success', text });
      setForm({ leaveType: 'sick', fromDate: '', toDate: '', reason: '' });
      setProofFile(null);
      loadLeaves();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to submit leave request.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="flex justify-between items-center">
        <h2 className="font-semibold text-gray-800 dark:text-white">Leave Requests</h2>
        <button onClick={() => setOpen((o) => !o)} className="btn-primary text-sm">
          {open ? 'Close' : '+ Apply Leave'}
        </button>
      </div>

      {open && (
        <form onSubmit={handleSubmit} className="mt-4 grid md:grid-cols-2 gap-3">
          {message && (
            <div
              className={`md:col-span-2 text-sm rounded-lg px-4 py-2 border ${
                message.type === 'success'
                  ? 'bg-green-50 text-green-700 border-green-100'
                  : 'bg-red-50 text-red-600 border-red-100'
              }`}
            >
              {message.text}
            </div>
          )}

          <div>
            <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Leave Type</label>
            <select
              value={form.leaveType}
              onChange={update('leaveType')}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
            >
              {Object.entries(leaveTypeLabels).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">From</label>
              <input
                type="date"
                required
                value={form.fromDate}
                onChange={update('fromDate')}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
              />
            </div>
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">To</label>
              <input
                type="date"
                required
                value={form.toDate}
                onChange={update('toDate')}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Reason</label>
            <textarea
              required
              value={form.reason}
              onChange={update('reason')}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
              placeholder="Briefly explain the reason for leave"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">
              Medical Certificate / Proof (optional)
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              onChange={(e) => setProofFile(e.target.files[0])}
              className="w-full text-sm text-gray-600 dark:text-gray-300"
            />
          </div>

          <div className="md:col-span-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Submitting...' : 'Submit Leave Request'}
            </button>
          </div>
        </form>
      )}

      <div className="mt-5 space-y-2">
        {leaves.length === 0 ? (
          <p className="text-sm text-gray-500">No leave requests yet.</p>
        ) : (
          leaves.map((l) => (
            <div key={l._id} className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-2">
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-white">{leaveTypeLabels[l.leaveType] || l.leaveType}</p>
                <p className="text-xs text-gray-500">
                  {new Date(l.fromDate).toLocaleDateString()} - {new Date(l.toDate).toLocaleDateString()}
                </p>
              </div>
              <span className={`badge ${statusColor[l.status]}`}>{l.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
