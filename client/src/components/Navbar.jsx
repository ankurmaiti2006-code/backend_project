import { LogOut, UserCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div>
        <strong>Employee Attendance Management System</strong>
      </div>

      <div className="user-pill">
        <UserCircle size={20} color="#1e3a8a" />
        <span>{user?.name}</span>
        <span className="role-badge">{user?.role}</span>
        <button onClick={handleLogout} className="btn btn-outline btn-sm">
          <LogOut size={15} />
          Logout
        </button>
      </div>
    </header>
  );
};

export default Navbar;