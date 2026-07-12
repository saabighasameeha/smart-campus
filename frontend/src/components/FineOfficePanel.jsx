import React, { useState } from 'react';
import api from '../api/axios';

const reasonLabels = {
  uniform: 'Improper Uniform',
  haircut: 'Haircut',
  id_card: 'ID Card Missing',
  late_entry: 'Late Coming',
  library: 'Library Fine',
  lab_damage: 'Lab Damage',
  discipline: 'Discipline Issue',
  other: 'Other',
};

export default function FineOfficePanel() {
  const [rollNumber, setRollNumber] = useState('');
  const [student, setStudent] = useState(null);
  const [fines, setFines] = useState([]);
  const [error, setError] = useState('');
  const [receiptInputs, setReceiptInputs] = useState({});

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setStudent(null);
    setFines([]);
    try {
      const { data } = await api.get('/fines/search', { params: { rollNumber } });
      setStudent(data.student);
      setFines(data.fines);
    } catch (err) {
      setError(err.response?.data?.message || 'No student found with that roll number.');
    }
  };

  const markPaid = async (fineId) => {
    const receiptNumber = receiptInputs[fineId];
    if (!receiptNumber) {
      setError('Enter a receipt number before marking as paid.');
      return;
    }
    try {
      await api.put(`/fines/${fineId}/pay`, { receiptNumber });
      setFines((prev) =>
        prev.map((f) => (f._id === fineId ? { ...f, paymentStatus: 'paid', receiptNumber } : f))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark as paid');
    }
  };

  return (
    <div className="card">
      <h2 className="font-semibold text-gray-800 dark:text-white mb-3">💰 Fine Collection — Office Counter</h2>
      {error && <div className="text-red-500 text-sm mb-2">{error}</div>}

      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <input
          value={rollNumber}
          onChange={(e) => setRollNumber(e.target.value)}
          placeholder="Enter student roll number..."
          className="flex-1 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
        />
        <button type="submit" className="btn-primary text-sm">
          Search
        </button>
      </form>

      {student && (
        <div className="mb-4">
          <p className="font-medium text-gray-800 dark:text-white">
            {student.name} ({student.rollNumber}) — {student.department}
          </p>
        </div>
      )}

      {fines.length > 0 && (
        <div className="space-y-3">
          {fines.map((f) => (
            <div key={f._id} className="border border-gray-100 dark:border-gray-700 rounded-lg p-3 flex justify-between items-center">
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-white">
                  {reasonLabels[f.reason] || f.reason} — ₹{f.amount}
                </p>
                <p className="text-xs text-gray-500">
                  {new Date(f.date).toLocaleDateString()} ·{' '}
                  <span className={f.paymentStatus === 'paid' ? 'text-green-600' : 'text-yellow-600'}>
                    {f.paymentStatus === 'paid' ? `Paid (Receipt: ${f.receiptNumber})` : 'Pending — Pay at Office'}
                  </span>
                </p>
              </div>
              {f.paymentStatus !== 'paid' && (
                <div className="flex gap-2 items-center shrink-0">
                  <input
                    placeholder="Receipt No."
                    value={receiptInputs[f._id] || ''}
                    onChange={(e) => setReceiptInputs((r) => ({ ...r, [f._id]: e.target.value }))}
                    className="w-28 px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-xs"
                  />
                  <button
                    onClick={() => markPaid(f._id)}
                    className="text-xs bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded-lg whitespace-nowrap"
                  >
                    Mark as Paid
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
