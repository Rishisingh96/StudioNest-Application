import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { AlbumOrder, Order, StudioOrder } from '../types/domain.types';

const Profile: React.FC = () => {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [documentOrders, setDocumentOrders] = useState<StudioOrder[]>([]);
  const [albumOrders, setAlbumOrders] = useState<AlbumOrder[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'shop' | 'studio' | 'album'>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [phoneInput, setPhoneInput] = useState<string>(user?.phone || '');
  const [phoneOtp, setPhoneOtp] = useState<string>('');
  const [phoneOtpStep, setPhoneOtpStep] = useState<boolean>(false);
  const [phoneMsg, setPhoneMsg] = useState<string>('');
  const [devPhoneOtp, setDevPhoneOtp] = useState<string>('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    const fetchMyOrders = async () => {
      try {
        const [shopRes, documentRes, albumRes] = await Promise.all([
          fetch('/api/orders/myorders', {
            headers: { Authorization: `Bearer ${user.token}` },
          }),
          fetch('/api/orders/document', {
            headers: { Authorization: `Bearer ${user.token}` },
          }),
          fetch('/api/album-orders', {
            headers: { Authorization: `Bearer ${user.token}` },
          }),
        ]);

        const shopData = await shopRes.json();
        const documentData = await documentRes.json();
        const albumData = await albumRes.json();

        if (shopRes.ok) {
          setOrders(Array.isArray(shopData) ? shopData : []);
        } else {
          if (shopRes.status === 401) {
            logout();
            navigate('/login');
          }
          setOrders([]);
        }

        setDocumentOrders(documentRes.ok && Array.isArray(documentData) ? documentData : []);
        const resolvedAlbums = Array.isArray(albumData?.data)
          ? albumData.data
          : Array.isArray(albumData)
          ? albumData
          : [];
        setAlbumOrders(albumRes.ok ? resolvedAlbums : []);
      } catch (error) {
        console.error('Error fetching orders:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchMyOrders();
  }, [user, navigate, logout]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleRequestPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !phoneInput.trim()) return;
    setPhoneMsg('');
    try {
      const res = await fetch('/api/auth/verify-phone/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ phone: phoneInput.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setPhoneOtpStep(true);
        setPhoneMsg(data.message || 'Phone OTP sent.');
        toast.success(data.message || 'Phone OTP sent!');
        if (data.devPreviewOtp) setDevPhoneOtp(data.devPreviewOtp);
      } else {
        const msg = data.message || 'Could not send phone OTP';
        setPhoneMsg(msg);
        toast.error(msg);
      }
    } catch {
      setPhoneMsg('Network error sending phone OTP');
      toast.error('Network error sending phone OTP');
    }
  };

  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !phoneInput.trim() || !phoneOtp.trim()) return;
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: phoneInput.trim(),
          otp: phoneOtp.trim(),
          channel: 'PHONE',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        login({ ...user, phone: phoneInput.trim(), isPhoneVerified: true });
        setPhoneOtpStep(false);
        setPhoneOtp('');
        setDevPhoneOtp('');
        setPhoneMsg('Phone number verified!');
        toast.success('Phone number verified!');
      } else {
        const msg = data.message || 'Invalid OTP';
        setPhoneMsg(msg);
        toast.error(msg);
      }
    } catch {
      setPhoneMsg('Network error verifying phone OTP');
      toast.error('Network error verifying phone OTP');
    }
  };

  const containerStyle: React.CSSProperties = {
    maxWidth: '1000px',
    margin: '40px auto',
    padding: '30px',
    background: '#18181b',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.05)',
    color: '#fafafa',
  };

  const badgeStyle: React.CSSProperties = {
    background: 'rgba(249,115,22,0.1)',
    color: '#f97316',
    padding: '6px 12px',
    borderRadius: '8px',
    fontSize: '0.9rem',
    fontWeight: 'bold',
    display: 'inline-block',
    marginRight: '10px',
  };

  if (!user) return null;

  const showShop = activeTab === 'all' || activeTab === 'shop';
  const showStudio = activeTab === 'all' || activeTab === 'studio';
  const showAlbum = activeTab === 'all' || activeTab === 'album';

  const statusColor = (st: string) =>
    st === 'delivered' || st === 'completed'
      ? '#10b981'
      : st === 'shipped' || st === 'processing'
      ? '#3b82f6'
      : st === 'cancelled'
      ? '#ef4444'
      : '#f59e0b';

  return (
    <div style={containerStyle}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          paddingBottom: '30px',
          marginBottom: '30px',
          flexWrap: 'wrap',
          gap: '20px',
        }}
      >
        <div>
          <h2 style={{ color: '#fff', fontSize: '2.2rem', marginBottom: '10px' }}>My Profile</h2>
          <p style={{ color: '#a1a1aa', fontSize: '1.1rem', marginBottom: '5px' }}>
            <strong>Name:</strong> {user.name}
          </p>
          <p style={{ color: '#a1a1aa', fontSize: '1.1rem', marginBottom: '5px' }}>
            <strong>Email:</strong> {user.email}{' '}
            <span style={{ color: user.isEmailVerified ? '#10b981' : '#f59e0b', fontSize: '0.85rem' }}>
              ({user.isEmailVerified ? 'Verified' : 'Unverified'})
            </span>
          </p>
          <p style={{ color: '#a1a1aa', fontSize: '1.1rem', marginBottom: '15px' }}>
            <strong>Phone:</strong> {user.phone || 'Not linked'}{' '}
            {user.phone && (
              <span style={{ color: user.isPhoneVerified ? '#10b981' : '#f59e0b', fontSize: '0.85rem' }}>
                ({user.isPhoneVerified ? 'Verified' : 'Unverified'})
              </span>
            )}
          </p>
          <span style={badgeStyle}>Account Type: {user.role.toUpperCase()}</span>
        </div>

        <button
          onClick={handleLogout}
          className="btn"
          style={{ background: '#ef4444', boxShadow: 'none' }}
        >
          Logout
        </button>
      </div>

      {!user.isPhoneVerified && (
        <div
          style={{
            background: '#09090b',
            padding: '18px',
            borderRadius: '10px',
            border: '1px solid #27272a',
            marginBottom: '25px',
          }}
        >
          <h4 style={{ color: '#f97316', marginBottom: '8px' }}>Verify Mobile Number</h4>
          {phoneMsg && <p style={{ color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '8px' }}>{phoneMsg}</p>}
          {devPhoneOtp && (
            <p style={{ color: '#fdba74', fontSize: '0.85rem', marginBottom: '8px' }}>
              Dev Preview Phone OTP: <strong>{devPhoneOtp}</strong>
            </p>
          )}
          {!phoneOtpStep ? (
            <form onSubmit={handleRequestPhoneOtp} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="tel"
                placeholder="10-digit Mobile Number"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                required
                style={{
                  padding: '10px',
                  borderRadius: '6px',
                  background: '#18181b',
                  color: '#fff',
                  border: '1px solid #3f3f46',
                }}
              />
              <button type="submit" className="btn">
                Send Phone OTP
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyPhoneOtp} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="text"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                value={phoneOtp}
                onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                required
                style={{
                  padding: '10px',
                  borderRadius: '6px',
                  background: '#18181b',
                  color: '#fff',
                  border: '1px solid #3f3f46',
                }}
              />
              <button type="submit" className="btn">
                Confirm Phone OTP
              </button>
            </form>
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <h3 style={{ color: '#f97316', fontSize: '1.5rem', margin: 0 }}>My Orders</h3>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(['all', 'shop', 'studio', 'album'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className="btn"
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '7px 14px',
                fontSize: '0.85rem',
                background: activeTab === tab ? '#f97316' : '#27272a',
              }}
            >
              {tab === 'all'
                ? `All (${orders.length + documentOrders.length + albumOrders.length})`
                : tab === 'shop'
                ? `Shop (${orders.length})`
                : tab === 'studio'
                ? `Studio (${documentOrders.length})`
                : `Albums (${albumOrders.length})`}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p style={{ color: '#a1a1aa' }}>Fetching your orders...</p>
      ) : orders.length === 0 && documentOrders.length === 0 && albumOrders.length === 0 ? (
        <div
          style={{
            background: '#09090b',
            padding: '30px',
            borderRadius: '8px',
            textAlign: 'center',
            border: '1px solid #27272a',
          }}
        >
          <p style={{ color: '#a1a1aa', marginBottom: '15px' }}>
            You haven't placed any orders yet.
          </p>
          <Link to="/shop" className="btn">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {showShop &&
            orders.map((order) => (
              <div
                key={order._id}
                style={{
                  background: '#09090b',
                  padding: '20px',
                  borderRadius: '12px',
                  border: '1px solid #27272a',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '16px',
                }}
              >
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#f97316', fontWeight: 'bold' }}>
                    SHOP ORDER
                  </span>
                  <p style={{ color: '#a1a1aa', fontSize: '0.9rem', margin: '4px 0' }}>
                    Order ID: <span style={{ color: '#fff' }}>{order._id}</span>
                  </p>
                  <p style={{ color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '4px' }}>
                    Placed On: <span style={{ color: '#fff' }}>{new Date(order.createdAt).toLocaleDateString()}</span> ·{' '}
                    <strong style={{ color: '#10b981' }}>₹{Number(order.totalAmount || 0).toFixed(2)}</strong>
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      color: statusColor(order.status),
                      background: 'rgba(255,255,255,0.05)',
                      padding: '6px 14px',
                      borderRadius: '20px',
                      fontWeight: 'bold',
                      textTransform: 'capitalize',
                      fontSize: '0.85rem',
                    }}
                  >
                    {order.status}
                  </span>
                  <Link to={`/order/shop/${order._id}`} className="btn" style={{ padding: '7px 12px', fontSize: '0.85rem' }}>
                    Track Order
                  </Link>
                  <Link
                    to={`/invoice/shop/${order._id}`}
                    className="btn"
                    style={{ padding: '7px 12px', fontSize: '0.85rem', background: '#3f3f46' }}
                  >
                    📄 Invoice
                  </Link>
                </div>
              </div>
            ))}

          {showStudio &&
            documentOrders.map((order) => (
              <div
                key={order._id}
                style={{
                  background: '#09090b',
                  padding: '20px',
                  borderRadius: '12px',
                  border: '1px solid #27272a',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '16px',
                }}
              >
                <div>
                  <span style={{ fontSize: '0.75rem', color: '#3b82f6', fontWeight: 'bold' }}>
                    STUDIO SERVICE
                  </span>
                  <p style={{ color: '#fff', fontSize: '1rem', fontWeight: 600, margin: '4px 0', textTransform: 'capitalize' }}>
                    {order.serviceType.replace(/-/g, ' ')}
                  </p>
                  <p style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>
                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'} ·{' '}
                    <strong style={{ color: '#10b981' }}>₹{Number(order.totalPrice || 0).toFixed(2)}</strong>
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      color: statusColor(order.status),
                      background: 'rgba(255,255,255,0.05)',
                      padding: '6px 14px',
                      borderRadius: '20px',
                      fontWeight: 'bold',
                      textTransform: 'capitalize',
                      fontSize: '0.85rem',
                    }}
                  >
                    {order.status}
                  </span>
                  <Link to={`/order/studio/${order._id}`} className="btn" style={{ padding: '7px 12px', fontSize: '0.85rem' }}>
                    Track Order
                  </Link>
                  <Link
                    to={`/invoice/studio/${order._id}`}
                    className="btn"
                    style={{ padding: '7px 12px', fontSize: '0.85rem', background: '#3f3f46' }}
                  >
                    📄 Invoice
                  </Link>
                </div>
              </div>
            ))}

          {showAlbum &&
            albumOrders.map((order) => {
              const albumName =
                typeof order.albumId === 'object' && order.albumId !== null
                  ? order.albumId.name
                  : 'Custom Album';
              return (
                <div
                  key={order._id}
                  style={{
                    background: '#09090b',
                    padding: '20px',
                    borderRadius: '12px',
                    border: '1px solid #27272a',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '16px',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.75rem', color: '#a855f7', fontWeight: 'bold' }}>
                      CUSTOM ALBUM
                    </span>
                    <p style={{ color: '#fff', fontSize: '1rem', fontWeight: 600, margin: '4px 0' }}>
                      {albumName} ({order.totalImages} photos / {order.sheets} sheets)
                    </p>
                    <p style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>
                      {new Date(order.createdAt).toLocaleDateString()} ·{' '}
                      <strong style={{ color: '#10b981' }}>₹{Number(order.totalPrice || 0).toFixed(2)}</strong>
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        color: statusColor(order.status),
                        background: 'rgba(255,255,255,0.05)',
                        padding: '6px 14px',
                        borderRadius: '20px',
                        fontWeight: 'bold',
                        textTransform: 'capitalize',
                        fontSize: '0.85rem',
                      }}
                    >
                      {order.status}
                    </span>
                    <Link to={`/order/album/${order._id}`} className="btn" style={{ padding: '7px 12px', fontSize: '0.85rem' }}>
                      Track Order
                    </Link>
                    <Link
                      to={`/invoice/album/${order._id}`}
                      className="btn"
                      style={{ padding: '7px 12px', fontSize: '0.85rem', background: '#3f3f46' }}
                    >
                      📄 Invoice
                    </Link>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};

export default Profile;
