import { NavLink } from 'react-router-dom';
import { LayoutDashboard, CalendarCheck, Users, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <ShieldCheck size={24} />
        <span>AttendEase</span>
      </div>

      <nav className="nav-links">
        <NavLink to="/dashboard" className="nav-item">
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/attendance" className="nav-item">
          <CalendarCheck size={18} />
          <span>{user?.role === 'admin' ? 'Attendance Logs' : 'My Attendance'}</span>
        </NavLink>

        {user?.role === 'admin' && (
          <NavLink to="/employees" className="nav-item">
            <Users size={18} />
            <span>Employees</span>
          </NavLink>
        )}
      </nav>
    </aside>
  );
};

export default Sidebar;