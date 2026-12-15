import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import '../styles/auth.css';

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [identifier, setIdentifier] = useState<string>('');
  const [otp, setOtp] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [devOtp, setDevOtp] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(data.message);
        if (data.devPreviewOtp) setDevOtp(data.devPreviewOtp);
        setStep('reset');
      } else {
        setError(data.message || 'Could not send reset OTP');
      }
    } catch (err) {
      console.error('Forgot password error:', err);
      setError('Network or server error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          otp: otp.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Password reset successful!');
        navigate('/login');
      } else {
        const msg = data.message || 'Password reset failed';
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error('Reset password error:', err);
      setError('Network or server error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      {step === 'request' ? (
        <form onSubmit={handleRequestOtp} className="auth-form">
          <h2>Reset Password</h2>
          <p style={{ color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '12px' }}>
            Enter your registered email or mobile number to receive a 6-digit OTP.
          </p>
          {error && <p style={{ color: '#ef4444', marginBottom: '12px' }}>{error}</p>}
          <input
            type="text"
            placeholder="Email or Mobile Number"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Sending OTP...' : 'Send Reset OTP'}
          </button>
          <p>
            Remember your password? <Link to="/login">Login</Link>
          </p>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="auth-form">
          <h2>Enter Reset OTP</h2>
          {message && <p style={{ color: '#10b981', fontSize: '0.9rem', marginBottom: '10px' }}>{message}</p>}
          {devOtp && (
            <div
              style={{
                background: 'rgba(249, 115, 22, 0.12)',
                border: '1px solid #f97316',
                borderRadius: '6px',
                padding: '8px 12px',
                marginBottom: '12px',
                fontSize: '0.85rem',
                color: '#fdba74',
              }}
            >
              Dev Preview Reset OTP: <strong>{devOtp}</strong>
            </div>
          )}
          {error && <p style={{ color: '#ef4444', marginBottom: '12px' }}>{error}</p>}
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="6-digit OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
          />
          <input
            type="password"
            placeholder="New Password (min 6 characters)"
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <button type="submit" className="btn" disabled={loading || otp.length !== 6}>
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
          <p>
            <Link to="/login">Back to Login</Link>
          </p>
        </form>
      )}
    </div>
  );
};

export default ForgotPassword;
