import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/auth.css';

interface LoginLocationState {
  verifiedEmail?: string;
}

const Login: React.FC = () => {
  const location = useLocation();
  const state = (location.state as LoginLocationState) || {};
  const [identifier, setIdentifier] = useState<string>(state.verifiedEmail || '');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await res.json();
      if (res.ok) {
        login(data);
        navigate('/');
      } else if (res.status === 403 && data.requiresVerification) {
        navigate('/verify-account', {
          state: {
            email: data.email,
            phone: data.phone,
            message: data.message,
          },
        });
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Network or server error during login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleSubmit} className="auth-form">
        <h2>Login</h2>
        {state.verifiedEmail && (
          <p style={{ color: '#10b981', marginBottom: '10px', fontSize: '0.9rem' }}>
            Account verified! Please sign in below.
          </p>
        )}
        {error && (
          <p style={{ color: '#ef4444', marginBottom: '12px', fontSize: '0.9rem' }}>{error}</p>
        )}
        <input
          type="text"
          placeholder="Email or Mobile Number"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" className="btn" disabled={loading}>
          {loading ? 'Signing In...' : 'Login'}
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', fontSize: '0.9rem' }}>
          <Link to="/forgot-password" style={{ color: '#f97316' }}>
            Forgot Password?
          </Link>
          <Link to="/verify-account" style={{ color: '#a1a1aa' }}>
            Verify OTP
          </Link>
        </div>
        <p>
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </form>
    </div>
  );
};

export default Login;
