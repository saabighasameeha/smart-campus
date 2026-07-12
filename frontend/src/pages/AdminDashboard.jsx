import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import StatCard from '../components/StatCard';
import FineOfficePanel from '../components/FineOfficePanel';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'student',
  department: '',
  year: '',
  section: '',
  rollNumber: '',
  parentEmail: '',
  phone: '',
};

function AddUserForm({ onCreated }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success'|'error', text }

  const isStudentLike = form.role === 'student' || form.role === 'cr';
  const needsDepartment = form.role !== 'principal';

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const payload = { ...form };
      if (payload.year) payload.year = Number(payload.year);
      if (!needsDepartment) delete payload.department;
      if (!isStudentLike) {
        delete payload.year;
        delete payload.section;
        delete payload.rollNumber;
        delete payload.parentEmail;
      }
      await api.post('/auth/register', payload);
      setMessage({ type: 'success', text: `${form.name} added successfully as ${form.role}.` });
      setForm(emptyForm);
      onCreated?.();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to add user.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="flex justify-between items-center">
        <h2 className="font-semibold text-gray-800 dark:text-white">Add New User</h2>
        <button onClick={() => setOpen((o) => !o)} className="btn-primary text-sm">
          {open ? 'Close' : '+ Add Student / Faculty'}
        </button>
      </div>

      {open && (
        <form onSubmit={handleSubmit} className="mt-4 grid md:grid-cols-2 gap-4">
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
            <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Full Name</label>
            <input
              required
              value={form.name}
              onChange={update('name')}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
              placeholder="e.g. Priya Raman"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Role</label>
            <select
              value={form.role}
              onChange={update('role')}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
            >
              <option value="student">Student</option>
              <option value="cr">Class Representative (CR)</option>
              <option value="faculty">Faculty</option>
              <option value="hod">HOD</option>
              <option value="principal">Principal</option>
              <option value="admin">Office / Admin</option>
            </select>
          </div>

          <div>
            <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">College Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={update('email')}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
              placeholder="name@college.edu"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Temporary Password</label>
            <input
              required
              minLength={6}
              value={form.password}
              onChange={update('password')}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
              placeholder="At least 6 characters"
            />
          </div>

          {needsDepartment && (
            <div>
              <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Department</label>
              <input
                required
                value={form.department}
                onChange={update('department')}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                placeholder="e.g. CSE, ECE, MECH"
              />
            </div>
          )}

          <div>
            <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Phone (optional)</label>
            <input
              value={form.phone}
              onChange={update('phone')}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
              placeholder="10-digit number"
            />
          </div>

          {isStudentLike && (
            <>
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Year</label>
                <select
                  required
                  value={form.year}
                  onChange={update('year')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                >
                  <option value="">Select year</option>
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>
              </div>

              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Section</label>
                <input
                  required
                  value={form.section}
                  onChange={update('section')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                  placeholder="e.g. A"
                />
              </div>

              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Roll Number</label>
                <input
                  required
                  value={form.rollNumber}
                  onChange={update('rollNumber')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                  placeholder="e.g. CSE2A045"
                />
              </div>

              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300 mb-1 block">Parent Email (for absentee alerts)</label>
                <input
                  type="email"
                  value={form.parentEmail}
                  onChange={update('parentEmail')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                  placeholder="parent@example.com"
                />
              </div>
            </>
          )}

          <div className="md:col-span-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Adding...' : 'Add User'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [editingUserId, setEditingUserId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    department: '',
    year: '',
    section: '',
    role: 'student',
  });

  const loadUsers = async (q = '') => {
    try {
      const { data } = await api.get('/users', { params: { search: q } });
      setUsers(data.users || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users');
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadUsers(search);
  };

  const startEdit = (user) => {
    setEditingUserId(user._id);
    setEditForm({
      name: user.name || '',
      department: user.department || '',
      year: user.year ? String(user.year) : '',
      section: user.section || '',
      role: user.role || 'student',
    });
  };

  const cancelEdit = () => {
    setEditingUserId(null);
    setEditForm({ name: '', department: '', year: '', section: '', role: 'student' });
  };

  const updateEditField = (field) => (e) => {
    setEditForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSaveEdit = async (userId) => {
    try {
      const payload = { ...editForm };
      if (payload.year) payload.year = Number(payload.year);
      if (!payload.department) delete payload.department;
      if (!['student', 'cr'].includes(payload.role)) {
        delete payload.year;
        delete payload.section;
      }

      await api.put(`/users/${userId}`, payload);
      setEditingUserId(null);
      setError('');
      loadUsers(search);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user');
    }
  };

  const toggleUserStatus = async (user) => {
    try {
      if (user.isActive) {
        const confirmed = window.confirm(`Deactivate ${user.name}? They will no longer be able to log in.`);
        if (!confirmed) return;
        await api.delete(`/users/${user._id}`);
      } else {
        await api.put(`/users/${user._id}`, { isActive: true });
      }

      setError('');
      loadUsers(search);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user status');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Office / Admin Dashboard</h1>
      {error && <div className="text-red-500 text-sm">{error}</div>}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard icon="👥" label="Total Users" value={users.length} />
        <StatCard icon="💰" label="Fine Approvals" value="Manage below" accent="text-yellow-500" />
        <StatCard icon="🗂️" label="Modules" value="Attendance · Fines · Leaves" accent="text-green-500" />
      </div>

      <AddUserForm onCreated={() => loadUsers(search)} />

      <FineOfficePanel />

      <div className="card">
        <form onSubmit={handleSearch} className="flex gap-2 mb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, roll number or email..."
            className="flex-1 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
          />
          <button type="submit" className="btn-primary text-sm">
            Search
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100 dark:border-gray-700">
                <th className="py-2">Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <React.Fragment key={u._id}>
                  <tr className="border-b border-gray-50 dark:border-gray-800 align-top">
                    <td className="py-2 text-gray-800 dark:text-white">{u.name}</td>
                    <td className="text-gray-500">{u.email}</td>
                    <td>
                      <span className="badge bg-primary-50 text-primary-600">{u.role}</span>
                    </td>
                    <td className="text-gray-500">{u.department || '—'}</td>
                    <td>
                      <span className={`badge ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          onClick={() => startEdit(u)}
                          className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded-lg"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => toggleUserStatus(u)}
                          className={`text-xs px-3 py-1.5 rounded-lg ${
                            u.isActive
                              ? 'bg-red-500 hover:bg-red-600 text-white'
                              : 'bg-green-500 hover:bg-green-600 text-white'
                          }`}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>

                  {editingUserId === u._id && (
                    <tr className="border-b border-gray-100 dark:border-gray-700">
                      <td colSpan="6" className="py-3">
                        <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 bg-gray-50 dark:bg-gray-900/50">
                          <div className="grid md:grid-cols-2 gap-3">
                            <div>
                              <label className="text-xs text-gray-600 dark:text-gray-300 mb-1 block">Name</label>
                              <input
                                value={editForm.name}
                                onChange={updateEditField('name')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-600 dark:text-gray-300 mb-1 block">Role</label>
                              <select
                                value={editForm.role}
                                onChange={updateEditField('role')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                              >
                                <option value="student">Student</option>
                                <option value="cr">CR</option>
                                <option value="faculty">Faculty</option>
                                <option value="hod">HOD</option>
                                <option value="principal">Principal</option>
                                <option value="admin">Admin</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-xs text-gray-600 dark:text-gray-300 mb-1 block">Department</label>
                              <input
                                value={editForm.department}
                                onChange={updateEditField('department')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-600 dark:text-gray-300 mb-1 block">Year</label>
                              <input
                                type="number"
                                min="1"
                                max="4"
                                value={editForm.year}
                                onChange={updateEditField('year')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-600 dark:text-gray-300 mb-1 block">Section</label>
                              <input
                                value={editForm.section}
                                onChange={updateEditField('section')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 mt-3">
                            <button onClick={cancelEdit} className="text-xs bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1.5 rounded-lg">
                              Cancel
                            </button>
                            <button onClick={() => handleSaveEdit(u._id)} className="text-xs bg-primary-500 hover:bg-primary-600 text-white px-3 py-1.5 rounded-lg">
                              Save Changes
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
