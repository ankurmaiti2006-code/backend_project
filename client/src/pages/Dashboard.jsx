import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Users, UserCheck, UserX, Clock } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const PIE_COLORS = ['#16a34a', '#d97706', '#dc2626'];

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/attendance/stats/dashboard');
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <p>Loading dashboard...</p>;
  if (!data) return <p>Unable to load dashboard data.</p>;

  if (user?.role === 'employee') {
    const { stats, todayAttendance, chartData } = data;
    return (
      <div>
        <div className="page-header">
          <h2>Welcome, {user.name}</h2>
          <span>Today: <strong>{data.todayDate}</strong></span>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div>
              <h4>Present Days (Month)</h4>
              <div className="stat-value">{stats.present}</div>
            </div>
            <UserCheck size={28} color="#16a34a" />
          </div>

          <div className="stat-card">
            <div>
              <h4>Half-Days (Month)</h4>
              <div className="stat-value">{stats.halfDay}</div>
            </div>
            <Clock size={28} color="#d97706" />
          </div>

          <div className="stat-card">
            <div>
              <h4>Total Working Hours</h4>
              <div className="stat-value">{stats.totalHours}h</div>
            </div>
            <Clock size={28} color="#1e3a8a" />
          </div>

          <div className="stat-card">
            <div>
              <h4>Today&apos;s Status</h4>
              <div className="stat-value" style={{ fontSize: '1.25rem' }}>
                {todayAttendance
                  ? todayAttendance.checkOut
                    ? 'Checked Out'
                    : 'Checked In'
                  : 'Not Checked In'}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">Monthly Working Hours Trend</h3>
          {chartData.length === 0 ? (
            <div className="empty-state">No attendance logged this month yet.</div>
          ) : (
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={chartData}>
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="hours" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    );
  }

  const { stats, charts, recentActivity } = data;

  return (
    <div>
      <div className="page-header">
        <h2>Organization Overview</h2>
        <span>Date: <strong>{data.todayDate}</strong></span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <h4>Total Employees</h4>
            <div className="stat-value">{stats.totalEmployees}</div>
          </div>
          <Users size={28} color="#1e3a8a" />
        </div>

        <div className="stat-card">
          <div>
            <h4>Present Today</h4>
            <div className="stat-value">{stats.presentToday}</div>
          </div>
          <UserCheck size={28} color="#16a34a" />
        </div>

        <div className="stat-card">
          <div>
            <h4>Absent Today</h4>
            <div className="stat-value">{stats.absentToday}</div>
          </div>
          <UserX size={28} color="#dc2626" />
        </div>

        <div className="stat-card">
          <div>
            <h4>Half-day Today</h4>
            <div className="stat-value">{stats.halfDayToday}</div>
          </div>
          <Clock size={28} color="#d97706" />
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3 className="card-title">Today&apos;s Attendance Split</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={charts.presentVsAbsent} dataKey="value" nameKey="name" outerRadius={85} label>
                  {charts.presentVsAbsent.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">Department-wise Attendance (Today)</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={charts.departmentWise}>
                <XAxis dataKey="department" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Present" fill="#16a34a" />
                <Bar dataKey="Absent" fill="#dc2626" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Recent Attendance Activity</h3>
        {recentActivity.length === 0 ? (
          <div className="empty-state">No attendance activity recorded yet.</div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentActivity.map((rec) => (
                  <tr key={rec._id}>
                    <td>{rec.employeeId?.name || 'Removed Employee'}</td>
                    <td>{rec.employeeId?.department || '-'}</td>
                    <td>{rec.date}</td>
                    <td>{rec.checkIn ? new Date(rec.checkIn).toLocaleTimeString() : '-'}</td>
                    <td>{rec.checkOut ? new Date(rec.checkOut).toLocaleTimeString() : '-'}</td>
                    <td>
                      <span className={`badge ${rec.status === 'Present' ? 'badge-present' : rec.status === 'Half-day' ? 'badge-half' : 'badge-absent'}`}>
                        {rec.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;