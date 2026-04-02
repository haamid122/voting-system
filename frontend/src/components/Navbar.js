import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path ? 'active' : '';

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Brand */}
        <Link to="/" className="navbar-brand">
          🗳️ Vote<span>Secure</span>
        </Link>

        {/* Desktop links */}
        <div className="navbar-links">
          <Link to="/" className={`nav-link ${isActive('/')}`}>Home</Link>
          <Link to="/results" className={`nav-link ${isActive('/results')}`}>Results</Link>

          {user ? (
            <>
              <Link to="/vote" className={`nav-link ${isActive('/vote')}`}>Vote</Link>
              <Link to="/dashboard" className={`nav-link ${isActive('/dashboard')}`}>Dashboard</Link>
              {user.role === 'admin' && (
                <Link to="/admin" className={`nav-link ${isActive('/admin')}`}>⚙️ Admin</Link>
              )}
              <button onClick={handleLogout} className="nav-btn outline" style={{ marginLeft: 8 }}>
                Logout
              </button>
              <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.85rem', marginLeft: 4 }}>
                👤 {user.full_name?.split(' ')[0]}
              </span>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-btn outline">Login</Link>
              <Link to="/register" className="nav-btn">Register</Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="mobile-menu-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          style={{ display: 'none', background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer' }}
        >
          ☰
        </button>
      </div>
    </nav>
  );
}
