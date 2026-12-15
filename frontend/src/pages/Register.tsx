import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import PasswordInput from '../components/PasswordInput';
import '../styles/auth.css';

const Register: React.FC = () => {
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const navigate = useNavigate();

  const passwordsEntered = password.length > 0 && confirmPassword.length > 0;
  const passwordsMatch = password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      const msg = 'Mobile number is required for OTP verification';
      setError(msg);
      toast.error(msg);
      return;
    }

    if (password.length < 6) {
      const msg = 'Password must be at least 6 characters long';
      setError(msg);
      toast.error(msg);
      return;
    }

    if (password !== confirmPassword) {
      const msg = 'Password and Confirm Password do not match';
      setError(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: cleanPhone,
          password,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Account created! Verify your mobile OTP.');
        navigate('/verify-account', {
          state: {
            email: data.email || email.trim(),
            phone: data.phone || cleanPhone,
            devPreviewOtp: data.devPreviewOtp,
            otpExpiresInSeconds: data.otpExpiresInSeconds,
            message: data.message,
          },
        });
      } else {
        const msg = data.message || 'Registration failed';
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error('Registration error:', err);
      const msg = 'Network or server error during registration';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleSubmit} className="auth-form">
        <h2>Create Account</h2>
        <div className="auth-subtitle">
          Verify your mobile number via one-time SMS OTP (like Flipkart) to activate your account.
        </div>

        {error && <div className="auth-error-banner">{error}</div>}

        <input
          type="text"
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
        />
        <input
          type="email"
          placeholder="Email Address (for order invoices)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
        <input
          type="tel"
          placeholder="Mobile Number (10 digits, e.g. 9876543210)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
          required
        />

        <PasswordInput
          placeholder="Password (min 6 characters)"
          value={password}
          minLength={6}
          onChange={setPassword}
          autoComplete="new-password"
          required
        />

        <PasswordInput
          placeholder="Confirm Password"
          value={confirmPassword}
          minLength={6}
          onChange={setConfirmPassword}
          autoComplete="new-password"
          required
        />

        {passwordsEntered && (
          <div className={`field-hint ${passwordsMatch ? 'match' : 'mismatch'}`}>
            {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
          </div>
        )}

        <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Sending Mobile OTP...' : 'Register & Send Mobile OTP'}
        </button>

        <p>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
};

export default Register;
