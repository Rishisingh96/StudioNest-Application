import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import PasswordInput from '../components/PasswordInput';
import '../styles/auth.css';

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [identifier, setIdentifier] = useState<string>('');
  const [otp, setOtp] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [devOtp, setDevOtp] = useState<string>('');
  const [otpSecondsLeft, setOtpSecondsLeft] = useState<number>(0);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  React.useEffect(() => {
    if (step !== 'reset' || otpSecondsLeft <= 0) return undefined;
    const timer = window.setInterval(() => {
      setOtpSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, otpSecondsLeft]);

  const passwordsEntered = newPassword.length > 0 && confirmNewPassword.length > 0;
  const passwordsMatch = newPassword === confirmNewPassword;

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
        toast.success(data.message || 'Password reset OTP sent!');
        if (data.devPreviewOtp) setDevOtp(data.devPreviewOtp);
        setOtpSecondsLeft(Number(data.otpExpiresInSeconds) || 120);
        setStep('reset');
      } else {
        const msg = data.message || 'Could not send reset OTP';
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error('Forgot password error:', err);
      const msg = 'Network or server error';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      const msg = 'New password must be at least 6 characters long';
      setError(msg);
      toast.error(msg);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      const msg = 'New Password and Confirm Password do not match';
      setError(msg);
      toast.error(msg);
      return;
    }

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
        toast.success(data.message || 'Password reset successful! Please log in.');
        navigate('/login');
      } else {
        const msg = data.message || 'Password reset failed';
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error('Reset password error:', err);
      const msg = 'Network or server error';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      {step === 'request' ? (
        <form onSubmit={handleRequestOtp} className="auth-form">
          <h2>Reset Password</h2>
          <div className="auth-subtitle">
            Enter your registered mobile number or email to receive a 6-digit OTP.
          </div>
          {error && <div className="auth-error-banner">{error}</div>}
          <input
            type="text"
            placeholder="Mobile Number or Email"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
          <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Sending OTP...' : 'Send Reset OTP'}
          </button>
          <p>
            Remember your password? <Link to="/login">Login</Link>
          </p>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="auth-form">
          <h2>Enter Reset OTP</h2>
          {message && (
            <div className="auth-success-banner">
              <div>
                <strong>Sent to:</strong> {identifier}
              </div>
              <div
                style={{
                  marginTop: '4px',
                  fontSize: '0.84rem',
                  color: otpSecondsLeft <= 0 ? '#fca5a5' : '#6ee7b7',
                }}
              >
                {otpSecondsLeft <= 0
                  ? 'Reset OTP expired (2:00 limit). Please request a new OTP.'
                  : `Expires in ${String(Math.floor(otpSecondsLeft / 60)).padStart(2, '0')}:${String(
                      otpSecondsLeft % 60
                    ).padStart(2, '0')} (valid for 2 minutes)`}
              </div>
            </div>
          )}
          {devOtp && (
            <div className="dev-otp-banner">
              <span>
                Dev Reset OTP: <strong>{devOtp}</strong>
              </span>
              <button
                type="button"
                className="dev-otp-fill-btn"
                onClick={() => setOtp(devOtp)}
              >
                Auto-fill
              </button>
            </div>
          )}
          {error && <div className="auth-error-banner">{error}</div>}
          <input
            type="text"
            className="otp-input"
            inputMode="numeric"
            maxLength={6}
            placeholder="••••••"
            aria-label="6-digit Reset OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
          />
          <PasswordInput
            placeholder="New Password (min 6 characters)"
            minLength={6}
            value={newPassword}
            onChange={setNewPassword}
            autoComplete="new-password"
            required
          />
          <PasswordInput
            placeholder="Confirm New Password"
            minLength={6}
            value={confirmNewPassword}
            onChange={setConfirmNewPassword}
            autoComplete="new-password"
            required
          />
          {passwordsEntered && (
            <div className={`field-hint ${passwordsMatch ? 'match' : 'mismatch'}`}>
              {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
            </div>
          )}
          <button
            type="submit"
            className="btn"
            style={{ width: '100%' }}
            disabled={loading || otp.length !== 6}
          >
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
