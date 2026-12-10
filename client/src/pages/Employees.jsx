import { useEffect, useState } from 'react';
import { UserPlus, Edit, UserX, Trash2 } from 'lucide-react';
import api from '../services/api';

const Employees = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [status, setStatus] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: 'Engineering',
    role: 'employee',
    isActive: true,
  });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users', {
        params: { search, department, status },
      });
      setUsers(data.users);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to fetch employees' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search, department, status]);

  const openAddModal = () => {
    setEditingUser(null);
    setForm({ name: '', email: '', password: '', department: 'Engineering', role: 'employee', isActive: true });
    setShowModal(true);
  };

  const openEditModal = (emp) => {
    setEditingUser(emp);
    setForm({
      name: emp.name,
      email: emp.email,
      password: '',
      department: emp.department,
      role: emp.role,
      isActive: emp.isActive,
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await api.put(`/users/${editingUser._id}`, form);
        setMessage({ type: 'success', text: 'Employee updated successfully.' });
      } else {
        await api.post('/users', form);
        setMessage({ type: 'success', text: 'New employee added.' });
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Operation failed' });
    }
  };

  const handleDeactivateOrDelete = async (id, permanent = false) => {
    const confirmMsg = permanent
      ? 'Permanently delete this employee? Historical attendance records will still be preserved.'
      : 'Deactivate this employee account?';
    if (!window.confirm(confirmMsg)) return;

    try {
      await api.delete(`/users/${id}${permanent ? '?permanent=true' : ''}`);
      setMessage({ type: 'success', text: permanent ? 'Employee deleted.' : 'Employee deactivated.' });
      fetchUsers();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Action failed' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Employee Management</h2>
        <button className="btn btn-primary" onClick={openAddModal}>
          <UserPlus size={17} /> Add Employee
        </button>
      </div>

      {message.text && (
        <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {message.text}
        </div>
      )}

      <div className="card">
        <div className="filters-bar">
          <input
            type="text"
            className="form-input"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="form-select" value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="all">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Human Resources">Human Resources</option>
            <option value="Marketing">Marketing</option>
            <option value="Finance">Finance</option>
            <option value="Management">Management</option>
          </select>
          <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {loading ? (
          <p>Loading employees...</p>
        ) : users.length === 0 ? (
          <div className="empty-state">No employees found.</div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((emp) => (
                  <tr key={emp._id}>
                    <td>{emp._id.slice(-6).toUpperCase()}</td>
                    <td>{emp.name}</td>
                    <td>{emp.email}</td>
                    <td>{emp.department}</td>
                    <td style={{ textTransform: 'capitalize' }}>{emp.role}</td>
                    <td>
                      <span className={`badge ${emp.isActive ? 'badge-present' : 'badge-absent'}`}>
                        {emp.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div className="action-btns">
                        <button className="btn btn-outline btn-sm" onClick={() => openEditModal(emp)} title="Edit">
                          <Edit size={14} />
                        </button>
                        {emp.isActive && (
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => handleDeactivateOrDelete(emp._id, false)}
                            title="Deactivate"
                          >
                            <UserX size={14} />
                          </button>
                        )}
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeactivateOrDelete(emp._id, true)}
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 className="card-title">{editingUser ? 'Edit Employee' : 'Add New Employee'}</h3>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              {!editingUser && (
                <div className="form-group">
                  <label>Password</label>
                  <input
                    type="password"
                    className="form-input"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                </div>
              )}
              <div className="form-group">
                <label>Department</label>
                <select
                  className="form-select"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Human Resources">Human Resources</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Finance">Finance</option>
                  <option value="Management">Management</option>
                </select>
              </div>
              <div className="form-group">
                <label>Role</label>
                <select
                  className="form-select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="employee">Employee</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              {editingUser && (
                <div className="form-group">
                  <label>Account Status</label>
                  <select
                    className="form-select"
                    value={form.isActive ? 'true' : 'false'}
                    onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })}
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              )}
              <div className="action-btns" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Employees;