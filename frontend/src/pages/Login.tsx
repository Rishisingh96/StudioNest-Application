import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import '../styles/auth.css';

interface LoginLocationState {
  verifiedPhone?: string;
  verifiedEmail?: string;
}

const Login: React.FC = () => {
  const location = useLocation();
  const state = (location.state as LoginLocationState) || {};
  const [identifier, setIdentifier] = useState<string>(
    state.verifiedPhone || state.verifiedEmail || ''
  );
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const isVerifiedRedirect = Boolean(state.verifiedPhone || state.verifiedEmail);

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
        toast.success(`Welcome back, ${data.name}!`);
        navigate('/');
      } else if (res.status === 403 && data.requiresVerification) {
        toast.warning(data.message || 'Please verify your mobile OTP before logging in.');
        navigate('/verify-account', {
          state: {
            email: data.email,
            phone: data.phone || (!identifier.includes('@') ? identifier.trim() : ''),
            devPreviewOtp: data.devPreviewOtp,
            otpExpiresInSeconds: data.otpExpiresInSeconds,
            message: data.message,
          },
        });
      } else {
        const msg = data.message || 'Login failed';
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error('Login error:', err);
      const msg = 'Network or server error during login';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleSubmit} className="auth-form">
        <h2>Login</h2>
        <div className="auth-subtitle">Sign in using your registered mobile number or email.</div>

        {isVerifiedRedirect && (
          <div className="auth-success-banner">
            Mobile number verified! Please sign in below.
          </div>
        )}

        {error && <div className="auth-error-banner">{error}</div>}

        <input
          type="text"
          placeholder="Mobile Number or Email"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          autoComplete="username"
          required
        />

        <PasswordInput
          placeholder="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          required
        />

        <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Signing In...' : 'Login'}
        </button>

        <div className="auth-links-row">
          <Link to="/forgot-password" style={{ color: '#f97316' }}>
            Forgot Password?
          </Link>
          <Link to="/verify-account" style={{ color: '#a1a1aa' }}>
            Verify Mobile OTP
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
