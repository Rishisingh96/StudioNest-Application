import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import '../styles/auth.css';

interface LocationState {
  email?: string;
  phone?: string;
  devPreviewOtp?:
    | {
        phoneOtp?: string;
      }
    | string;
  otpExpiresInSeconds?: number;
  message?: string;
}

const extractPhoneOtp = (preview?: LocationState['devPreviewOtp']): string => {
  if (!preview) return '';
  if (typeof preview === 'string') return preview;
  return preview.phoneOtp || '';
};

const formatTimer = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const VerifyAccount: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state as LocationState) || {};

  const initialDevOtp = extractPhoneOtp(state.devPreviewOtp);
  const initialExpiry =
    typeof state.otpExpiresInSeconds === 'number'
      ? state.otpExpiresInSeconds
      : initialDevOtp
      ? 120
      : 0;

  const [phone, setPhone] = useState<string>(state.phone || '');
  const [otp, setOtp] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>(
    state.message || 'Enter the 6-digit SMS OTP sent to your registered mobile number.'
  );
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [cooldown, setCooldown] = useState<number>(0);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState<number>(initialExpiry);
  const [hasActiveOtp, setHasActiveOtp] = useState<boolean>(
    Boolean(initialDevOtp || state.otpExpiresInSeconds !== undefined)
  );
  const [devPhoneOtp, setDevPhoneOtp] = useState<string>(initialDevOtp);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!hasActiveOtp || otpSecondsLeft <= 0) return undefined;
    const expiryTimer = window.setInterval(() => {
      setOtpSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(expiryTimer);
  }, [hasActiveOtp, otpSecondsLeft]);

  const isExpired = hasActiveOtp && otpSecondsLeft <= 0;

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!phone.trim()) {
      const msg = 'Please enter your registered mobile number';
      setError(msg);
      toast.error(msg);
      return;
    }

    if (isExpired) {
      const msg = 'OTP expired after 2 minutes. Please click Resend SMS OTP.';
      setError(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: phone.trim(),
          otp: otp.trim(),
          channel: 'PHONE',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Mobile number verified! Please log in.');
        navigate('/login', {
          state: {
            verifiedPhone: phone.trim(),
            verifiedEmail: state.email || '',
          },
        });
      } else {
        const msg = data.message || 'OTP verification failed';
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error('Verify OTP error:', err);
      const msg = 'Network or server error during verification';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    if (!phone.trim()) {
      toast.error('Enter your registered mobile number first.');
      return;
    }

    setError('');
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: phone.trim(),
          channel: 'PHONE',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const msg = data.message || 'New mobile OTP dispatched.';
        setStatusMessage(msg);
        setCooldown(60);
        setHasActiveOtp(true);
        setOtpSecondsLeft(Number(data.otpExpiresInSeconds) || 120);
        setOtp('');
        toast.success(msg);
        if (data.devPreviewOtp) {
          setDevPhoneOtp(String(data.devPreviewOtp));
        }
      } else {
        const msg = data.message || 'Could not resend mobile OTP';
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error('Resend OTP error:', err);
      const msg = 'Network error while resending OTP';
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleVerify} className="auth-form">
        <h2>Verify Mobile OTP</h2>
        <div className="auth-subtitle">{statusMessage}</div>

        {phone && (
          <div className="auth-success-banner">
            <div>
              <strong>OTP Sent To:</strong> {phone}
            </div>
            {hasActiveOtp && (
              <div
                style={{
                  marginTop: '4px',
                  fontSize: '0.84rem',
                  color: isExpired ? '#fca5a5' : otpSecondsLeft <= 30 ? '#fcd34d' : '#6ee7b7',
                }}
              >
                {isExpired
                  ? 'OTP expired (2:00 limit reached). Please click Resend SMS OTP.'
                  : `Expires in ${formatTimer(otpSecondsLeft)} (valid for 2 minutes)`}
              </div>
            )}
          </div>
        )}

        {devPhoneOtp && !isExpired && (
          <div className="dev-otp-banner">
            <span>
              Testing OTP (SMS): <strong>{devPhoneOtp}</strong>
            </span>
            <button
              type="button"
              className="dev-otp-fill-btn"
              onClick={() => setOtp(devPhoneOtp)}
            >
              Auto-fill
            </button>
          </div>
        )}

        {error && <div className="auth-error-banner">{error}</div>}

        <input
          type="tel"
          placeholder="Registered Mobile Number (e.g. 9876543210)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />

        <input
          type="text"
          className="otp-input"
          inputMode="numeric"
          maxLength={6}
          placeholder="••••••"
          aria-label="6-digit Mobile OTP"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          required
        />

        <button
          type="submit"
          className="btn"
          style={{ width: '100%' }}
          disabled={loading || otp.length !== 6 || isExpired}
        >
          {loading ? 'Verifying OTP...' : 'Verify Mobile & Continue'}
        </button>

        <div className="auth-links-row">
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
              fontWeight: 600,
            }}
          >
            {cooldown > 0
              ? `Resend OTP in ${cooldown}s`
              : hasActiveOtp
              ? 'Resend SMS OTP'
              : 'Send / Resend SMS OTP'}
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
