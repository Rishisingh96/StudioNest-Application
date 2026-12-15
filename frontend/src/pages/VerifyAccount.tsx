import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import '../styles/auth.css';

interface LocationState {
  email?: string;
  phone?: string;
  devPreviewOtp?: {
    emailOtp?: string;
    phoneOtp?: string;
  };
  message?: string;
}

const VerifyAccount: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state as LocationState) || {};

  const [channel, setChannel] = useState<'EMAIL' | 'PHONE'>(
    state.email ? 'EMAIL' : state.phone ? 'PHONE' : 'EMAIL'
  );
  const [identifier, setIdentifier] = useState<string>(state.email || state.phone || '');
  const [otp, setOtp] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>(
    state.message || 'Enter the 6-digit one-time verification code sent to you.'
  );
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [cooldown, setCooldown] = useState<number>(0);
  const [devOtpHint, setDevOtpHint] = useState<{ emailOtp?: string; phoneOtp?: string } | undefined>(
    state.devPreviewOtp
  );

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleChannelSwitch = (nextChannel: 'EMAIL' | 'PHONE') => {
    setChannel(nextChannel);
    setError('');
    if (nextChannel === 'EMAIL' && state.email) {
      setIdentifier(state.email);
    } else if (nextChannel === 'PHONE' && state.phone) {
      setIdentifier(state.phone);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          otp: otp.trim(),
          channel,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Verification successful! Please log in.');
        navigate('/login', { state: { verifiedEmail: state.email || identifier } });
      } else {
        const msg = data.message || 'Verification failed';
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error('Verify OTP error:', err);
      setError('Network or server error during verification');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !identifier.trim()) return;
    setError('');
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          channel,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMessage(data.message || 'New OTP dispatched.');
        setCooldown(60);
        if (data.devPreviewOtp) {
          setDevOtpHint((prev) => ({
            ...prev,
            ...(channel === 'EMAIL'
              ? { emailOtp: data.devPreviewOtp }
              : { phoneOtp: data.devPreviewOtp }),
          }));
        }
      } else {
        setError(data.message || 'Could not resend OTP');
      }
    } catch (err) {
      console.error('Resend OTP error:', err);
      setError('Network error while resending OTP');
    }
  };

  const activeDevOtp = channel === 'EMAIL' ? devOtpHint?.emailOtp : devOtpHint?.phoneOtp;

  return (
    <div className="auth-container">
      <form onSubmit={handleVerify} className="auth-form">
        <h2>Verify Account (One-Time OTP)</h2>
        <p style={{ color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '12px' }}>
          {statusMessage}
        </p>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
          <button
            type="button"
            className="btn"
            onClick={() => handleChannelSwitch('EMAIL')}
            style={{
              flex: 1,
              backgroundColor: channel === 'EMAIL' ? '#f97316' : '#27272a',
              padding: '8px',
            }}
          >
            Email OTP
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => handleChannelSwitch('PHONE')}
            style={{
              flex: 1,
              backgroundColor: channel === 'PHONE' ? '#f97316' : '#27272a',
              padding: '8px',
            }}
          >
            Phone OTP
          </button>
        </div>

        {activeDevOtp && (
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
            Dev Preview OTP ({channel}): <strong>{activeDevOtp}</strong>
          </div>
        )}

        {error && (
          <p style={{ color: '#ef4444', marginBottom: '12px', fontSize: '0.9rem' }}>{error}</p>
        )}

        <input
          type={channel === 'EMAIL' ? 'email' : 'tel'}
          placeholder={channel === 'EMAIL' ? 'Registered Email' : 'Registered Mobile Number'}
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          required
        />

        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          placeholder="Enter 6-digit OTP"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          required
        />

        <button type="submit" className="btn" disabled={loading || otp.length !== 6}>
          {loading ? 'Verifying...' : 'Verify & Continue to Login'}
        </button>

        <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between' }}>
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0}
            style={{
              background: 'transparent',
              border: 'none',
              color: cooldown > 0 ? '#71717a' : '#f97316',
              cursor: cooldown > 0 ? 'not-allowed' : 'pointer',
              padding: 0,
            }}
          >
            {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
          </button>
          <Link to="/login" style={{ color: '#a1a1aa' }}>
            Back to Login
          </Link>
        </div>
      </form>
    </div>
  );
};

export default VerifyAccount;
