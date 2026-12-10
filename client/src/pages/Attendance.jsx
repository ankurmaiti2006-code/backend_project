import { useEffect, useState } from 'react';
import { LogIn, LogOut, Trash2, Edit } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const Attendance = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const [editingRecord, setEditingRecord] = useState(null);
  const [editStatus, setEditStatus] = useState('Present');

  const today = new Date().toISOString().split('T')[0];

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateFilter) params.date = dateFilter;
      if (monthFilter) params.month = monthFilter;
      if (statusFilter !== 'all') params.status = statusFilter;

      const { data } = await api.get('/attendance', { params });
      setRecords(data.records);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to load records' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [dateFilter, monthFilter, statusFilter]);

  const todayRecord = records.find((r) => r.date === today);

  const handleCheckIn = async () => {
    try {
      const { data } = await api.post('/attendance/check-in');
      setMessage({ type: 'success', text: data.message });
      fetchRecords();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Check-in failed' });
    }
  };

  const handleCheckOut = async () => {
    try {
      const { data } = await api.put('/attendance/check-out');
      setMessage({ type: 'success', text: data.message });
      fetchRecords();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Check-out failed' });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await api.delete(`/attendance/${id}`);
      setMessage({ type: 'success', text: 'Attendance record deleted.' });
      fetchRecords();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Delete failed' });
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/attendance/${editingRecord._id}`, { status: editStatus });
      setEditingRecord(null);
      setMessage({ type: 'success', text: 'Attendance status updated.' });
      fetchRecords();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Update failed' });
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>{user?.role === 'admin' ? 'All Employee Attendance' : 'My Attendance'}</h2>
        <span>Today: <strong>{today}</strong></span>
      </div>

      {message.text && (
        <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {message.text}
        </div>
      )}

      {user?.role === 'employee' && (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 className="card-title" style={{ marginBottom: '0.25rem' }}>Daily Attendance Marker</h3>
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              Check-In: <strong>{todayRecord?.checkIn ? new Date(todayRecord.checkIn).toLocaleTimeString() : 'Not yet'}</strong> |{' '}
              Check-Out: <strong>{todayRecord?.checkOut ? new Date(todayRecord.checkOut).toLocaleTimeString() : 'Not yet'}</strong> |{' '}
              Hours: <strong>{todayRecord?.workingHours ?? 0}h</strong>
            </p>
          </div>

          <div className="action-btns">
            <button
              className="btn btn-success"
              onClick={handleCheckIn}
              disabled={Boolean(todayRecord)}
            >
              <LogIn size={17} /> Check In
            </button>

            <button
              className="btn btn-primary"
              onClick={handleCheckOut}
              disabled={!todayRecord || Boolean(todayRecord?.checkOut)}
            >
              <LogOut size={17} /> Check Out
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="filters-bar">
          <input
            type="date"
            className="form-input"
            value={dateFilter}
            onChange={(e) => { setDateFilter(e.target.value); setMonthFilter(''); }}
          />
          <input
            type="month"
            className="form-input"
            value={monthFilter}
            onChange={(e) => { setMonthFilter(e.target.value); setDateFilter(''); }}
          />
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="Present">Present</option>
            <option value="Half-day">Half-day</option>
            <option value="Absent">Absent</option>
          </select>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => { setDateFilter(''); setMonthFilter(''); setStatusFilter('all'); }}
          >
            Reset Filters
          </button>
        </div>

        {loading ? (
          <p>Loading records...</p>
        ) : records.length === 0 ? (
          <div className="empty-state">No attendance records found for the selected filters.</div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  {user?.role === 'admin' && <th>Employee</th>}
                  {user?.role === 'admin' && <th>Department</th>}
                  <th>Date</th>
                  <th>Check-In</th>
                  <th>Check-Out</th>
                  <th>Working Hours</th>
                  <th>Status</th>
                  {user?.role === 'admin' && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec._id}>
                    {user?.role === 'admin' && <td>{rec.employeeId?.name || 'Removed'}</td>}
                    {user?.role === 'admin' && <td>{rec.employeeId?.department || '-'}</td>}
                    <td>{rec.date}</td>
                    <td>{rec.checkIn ? new Date(rec.checkIn).toLocaleTimeString() : '-'}</td>
                    <td>{rec.checkOut ? new Date(rec.checkOut).toLocaleTimeString() : '-'}</td>
                    <td>{rec.workingHours ?? 0} hrs</td>
                    <td>
                      <span className={`badge ${rec.status === 'Present' ? 'badge-present' : rec.status === 'Half-day' ? 'badge-half' : 'badge-absent'}`}>
                        {rec.status}
                      </span>
                    </td>
                    {user?.role === 'admin' && (
                      <td>
                        <div className="action-btns">
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => { setEditingRecord(rec); setEditStatus(rec.status); }}
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(rec._id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editingRecord && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 className="card-title">Update Attendance Status</h3>
            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label>Employee</label>
                <input className="form-input" value={editingRecord.employeeId?.name || ''} disabled />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select className="form-select" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                  <option value="Present">Present</option>
                  <option value="Half-day">Half-day</option>
                  <option value="Absent">Absent</option>
                </select>
              </div>
              <div className="action-btns" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditingRecord(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;