import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { AlbumOrder, Order, StudioOrder } from '../types/domain.types';

const AdminOrders: React.FC = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [documentOrders, setDocumentOrders] = useState<StudioOrder[]>([]);
  const [albumOrders, setAlbumOrders] = useState<AlbumOrder[]>([]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;

    const fetchOrders = async () => {
      try {
        const [shopRes, documentRes, albumRes] = await Promise.all([
          fetch('/api/orders', {
            headers: { Authorization: `Bearer ${user.token}` },
          }),
          fetch('/api/orders/document/admin', {
            headers: { Authorization: `Bearer ${user.token}` },
          }),
          fetch('/api/album-orders/admin/all', {
            headers: { Authorization: `Bearer ${user.token}` },
          }),
        ]);

        const shopData = await shopRes.json();
        const documentData = await documentRes.json();
        const albumData = await albumRes.json();

        setOrders(Array.isArray(shopData) ? shopData : []);
        setDocumentOrders(Array.isArray(documentData) ? documentData : []);
        const resolvedAlbums = Array.isArray(albumData?.data)
          ? albumData.data
          : Array.isArray(albumData)
          ? albumData
          : [];
        setAlbumOrders(resolvedAlbums);
      } catch (error) {
        console.error('Error fetching admin orders:', error);
      }
    };
    fetchOrders();
  }, [user]);

  const updateStatus = async (id: string, status: Order['status']) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/orders/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((order) => (order._id === id ? { ...order, status } : order))
        );
        toast.success(`Shop order updated to ${status}`);
      } else {
        toast.error('Failed to update shop order status');
      }
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const updateDocumentStatus = async (id: string, status: StudioOrder['status']) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/orders/document/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setDocumentOrders((prev) =>
          prev.map((order) => (order._id === id ? { ...order, status } : order))
        );
        toast.success(`Studio order updated to ${status}`);
      } else {
        toast.error('Failed to update studio order status');
      }
    } catch (error) {
      console.error('Error updating document order status:', error);
    }
  };

  const updateAlbumStatus = async (id: string, status: AlbumOrder['status']) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/album-orders/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setAlbumOrders((prev) =>
          prev.map((order) => (order._id === id ? { ...order, status } : order))
        );
        toast.success(`Album order updated to ${status}`);
      } else {
        toast.error('Failed to update album order status');
      }
    } catch (error) {
      console.error('Error updating album order status:', error);
    }
  };

  const containerStyle: React.CSSProperties = {
    maxWidth: '1200px',
    margin: '40px auto',
    padding: '30px',
    background: '#18181b',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.05)',
    color: '#fafafa',
  };
  const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse' };
  const rowStyle: React.CSSProperties = { borderBottom: '1px solid rgba(255,255,255,0.1)' };
  const thStyle: React.CSSProperties = {
    padding: '15px',
    textAlign: 'left',
    color: '#a1a1aa',
    fontSize: '0.9rem',
  };
  const tdStyle: React.CSSProperties = { padding: '15px', textAlign: 'left' };

  return (
    <div style={containerStyle}>
      <h2 style={{ color: '#f97316', marginBottom: '20px' }}>Manage Shop Orders</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={tableStyle}>
          <thead>
            <tr style={rowStyle}>
              <th style={thStyle}>ORDER ID</th>
              <th style={thStyle}>USER</th>
              <th style={thStyle}>TOTAL</th>
              <th style={thStyle}>DATE</th>
              <th style={thStyle}>PAYMENT ID</th>
              <th style={thStyle}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const userName =
                typeof order.userId === 'object' && order.userId !== null
                  ? order.userId.name
                  : 'User';
              return (
                <tr key={order._id} style={rowStyle}>
                  <td style={tdStyle}>{order._id.substring(0, 8)}...</td>
                  <td style={tdStyle}>{userName}</td>
                  <td style={tdStyle}>₹{Number(order.totalAmount || 0).toFixed(2)}</td>
                  <td style={tdStyle}>{new Date(order.createdAt).toLocaleDateString()}</td>
                  <td style={tdStyle}>
                    <span
                      style={{
                        background: order.paymentId ? '#10b981' : '#ef4444',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '0.8rem',
                        display: 'inline-block',
                      }}
                    >
                      {order.paymentId ? order.paymentId.substring(0, 12) + '...' : 'No Payment'}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <select
                      value={order.status}
                      onChange={(e) => updateStatus(order._id, e.target.value as Order['status'])}
                      style={{
                        background: '#09090b',
                        color: '#fff',
                        padding: '6px',
                        border: '1px solid #27272a',
                        borderRadius: '4px',
                        outline: 'none',
                      }}
                    >
                      <option value="pending">Pending</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 style={{ color: '#f97316', marginBottom: '20px', marginTop: '30px' }}>
        Manage Studio & Document Orders
      </h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={tableStyle}>
          <thead>
            <tr style={rowStyle}>
              <th style={thStyle}>ORDER ID</th>
              <th style={thStyle}>USER</th>
              <th style={thStyle}>SERVICE</th>
              <th style={thStyle}>TOTAL</th>
              <th style={thStyle}>DATE</th>
              <th style={thStyle}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {documentOrders.map((order) => {
              const userName =
                typeof order.userId === 'object' && order.userId !== null
                  ? order.userId.name || order.userId.email
                  : 'User';
              return (
                <tr key={order._id} style={rowStyle}>
                  <td style={tdStyle}>{order._id.substring(0, 8)}...</td>
                  <td style={tdStyle}>{userName}</td>
                  <td style={tdStyle}>{order.serviceType}</td>
                  <td style={tdStyle}>₹{Number(order.totalPrice || 0).toFixed(2)}</td>
                  <td style={tdStyle}>
                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}
                  </td>
                  <td style={tdStyle}>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateDocumentStatus(order._id, e.target.value as StudioOrder['status'])
                      }
                      style={{
                        background: '#09090b',
                        color: '#fff',
                        padding: '6px',
                        border: '1px solid #27272a',
                        borderRadius: '4px',
                        outline: 'none',
                        textTransform: 'capitalize',
                      }}
                    >
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 style={{ color: '#f97316', marginBottom: '20px', marginTop: '30px' }}>
        Manage Album Orders
      </h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={tableStyle}>
          <thead>
            <tr style={rowStyle}>
              <th style={thStyle}>ORDER ID</th>
              <th style={thStyle}>USER</th>
              <th style={thStyle}>ALBUM</th>
              <th style={thStyle}>SHEETS / PHOTOS</th>
              <th style={thStyle}>TOTAL</th>
              <th style={thStyle}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {albumOrders.map((order) => {
              const userName =
                typeof order.userId === 'object' && order.userId !== null
                  ? order.userId.name || order.userId.email
                  : 'User';
              const albumName =
                typeof order.albumId === 'object' && order.albumId !== null
                  ? order.albumId.name
                  : 'Custom Album';
              return (
                <tr key={order._id} style={rowStyle}>
                  <td style={tdStyle}>{order._id.substring(0, 8)}...</td>
                  <td style={tdStyle}>{userName}</td>
                  <td style={tdStyle}>{albumName}</td>
                  <td style={tdStyle}>
                    {order.sheets} sheets / {order.totalImages} photos
                  </td>
                  <td style={tdStyle}>₹{Number(order.totalPrice || 0).toFixed(2)}</td>
                  <td style={tdStyle}>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateAlbumStatus(order._id, e.target.value as AlbumOrder['status'])
                      }
                      style={{
                        background: '#09090b',
                        color: '#fff',
                        padding: '6px',
                        border: '1px solid #27272a',
                        borderRadius: '4px',
                        outline: 'none',
                        textTransform: 'capitalize',
                      }}
                    >
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminOrders;
