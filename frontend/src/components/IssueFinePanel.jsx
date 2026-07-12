import React, { useState } from 'react';
import api from '../api/axios';

const reasonOptions = [
  { value: 'uniform', label: 'Improper Uniform' },
  { value: 'haircut', label: 'Haircut' },
  { value: 'id_card', label: 'ID Card Missing' },
  { value: 'late_entry', label: 'Late Coming' },
  { value: 'library', label: 'Library Fine' },
  { value: 'lab_damage', label: 'Lab Damage' },
  { value: 'other', label: 'Others' },
];

export default function IssueFinePanel() {
  const [open, setOpen] = useState(false);
  const [rollNumber, setRollNumber] = useState('');
  const [student, setStudent] = useState(null);
  const [form, setForm] = useState({ reason: 'uniform', amount: 50, description: '' });
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [searching, setSearching] = useState(false);

  const findStudent = async () => {
    setSearching(true);
    setMessage(null);
    setStudent(null);
    try {
      const { data } = await api.get('/fines/search', { params: { rollNumber } });
      setStudent(data.student);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'No student found with that roll number.' });
    } finally {
      setSearching(false);
    }
  };

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleIssue = async (e) => {
    e.preventDefault();
    if (!student) return;
    setSaving(true);
    setMessage(null);
    try {
      await api.post('/fines', { student: student._id, ...form, amount: Number(form.amount) });
      setMessage({ type: 'success', text: `Fine issued to ${student.name}.` });
      setForm({ reason: 'uniform', amount: 50, description: '' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to issue fine.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="flex justify-between items-center">
        <h2 className="font-semibold text-gray-800 dark:text-white">Fine Management</h2>
        <button onClick={() => setOpen((o) => !o)} className="btn-primary text-sm">
          {open ? 'Close' : '+ Issue Fine'}
        </button>
      </div>

      {open && (
        <div className="mt-4 space-y-4">
          {message && (
            <div
              className={`text-sm rounded-lg px-4 py-2 border ${
                message.type === 'success'
                  ? 'bg-green-50 text-green-700 border-green-100'
                  : 'bg-red-50 text-red-600 border-red-100'
              }`}
            >
              {message.text}
            </div>
          )}

          <div className="flex gap-2">
            <input
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="Enter student roll number..."
              className="flex-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
            />
            <button onClick={findStudent} disabled={!rollNumber || searching} className="btn-primary text-sm whitespace-nowrap">
              {searching ? 'Searching...' : 'Find Student'}
            </button>
          </div>

          {student && (
            <form onSubmit={handleIssue} className="grid md:grid-cols-2 gap-3 border border-gray-100 dark:border-gray-700 rounded-lg p-4">
              <p className="md:col-span-2 text-sm font-medium text-gray-800 dark:text-white">
                Issuing fine to: {student.name} ({student.rollNumber})
              </p>

              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Reason</label>
                <select
                  value={form.reason}
                  onChange={update('reason')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                >
                  {reasonOptions.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Amount (₹)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.amount}
                  onChange={update('amount')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Remarks (optional)</label>
                <input
                  value={form.description}
                  onChange={update('description')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                  placeholder="Any additional notes"
                />
              </div>

              <div className="md:col-span-2">
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Issuing...' : 'Issue Fine'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
