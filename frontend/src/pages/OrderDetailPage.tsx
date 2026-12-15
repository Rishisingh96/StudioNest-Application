import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

type OrderKind = 'shop' | 'studio' | 'album';

const OrderDetailPage: React.FC = () => {
  const { type, id } = useParams<{ type: OrderKind; id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [cancelling, setCancelling] = useState<boolean>(false);

  const orderKind: OrderKind =
    type === 'studio' || type === 'album' ? type : 'shop';

  useEffect(() => {
    if (!user || !id) return;
    const fetchOrder = async () => {
      try {
        const endpoint =
          orderKind === 'shop'
            ? `/api/orders/${id}`
            : orderKind === 'studio'
            ? `/api/orders/document/${id}`
            : `/api/album-orders/${id}`;

        const res = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Could not load order details');
        }
        setOrder(orderKind === 'album' && json.data ? json.data : json);
      } catch (err: any) {
        setError(err.message || 'Error loading order');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [user, id, orderKind]);

  const executeCancelOrder = async () => {
    if (!user || !id) return;
    setCancelling(true);
    try {
      const endpoint =
        orderKind === 'shop'
          ? `/api/orders/${id}/cancel`
          : orderKind === 'studio'
          ? `/api/orders/document/${id}/cancel`
          : `/api/album-orders/${id}`;

      const method = orderKind === 'album' ? 'DELETE' : 'PUT';
      const res = await fetch(endpoint, {
        method,
        headers: { Authorization: `Bearer ${user.token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to cancel order');
      }
      if (orderKind === 'album') {
        toast.success('Album order cancelled successfully');
        navigate('/profile');
      } else {
        const updated = json.order || json;
        setOrder(updated);
        toast.success('Order cancelled successfully');
      }
    } catch (err: any) {
      toast.error(err.message || 'Could not cancel order');
    } finally {
      setCancelling(false);
    }
  };

  const handleCancelOrder = () => {
    if (!user || !id) return;
    toast.warning('Are you sure you want to cancel this order?', {
      action: {
        label: 'Confirm Cancel',
        onClick: () => executeCancelOrder(),
      },
    });
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '80px', color: '#f97316' }}>Loading Order Tracker...</div>;
  }

  if (error || !order) {
    return (
      <div style={{ textAlign: 'center', padding: '80px', color: '#ef4444' }}>
        <p>{error || 'Order not found'}</p>
        <Link to="/profile" className="btn">Back to My Orders</Link>
      </div>
    );
  }

  const status = String(order.status || 'pending').toLowerCase();
  const isCancelled = status === 'cancelled';

  const steps =
    orderKind === 'shop'
      ? [
          { key: 'pending', label: 'Order Placed' },
          { key: 'shipped', label: 'Shipped' },
          { key: 'delivered', label: 'Delivered' },
        ]
      : [
          { key: 'pending', label: 'Order Placed' },
          { key: 'processing', label: 'In Studio Production' },
          { key: 'completed', label: 'Completed / Ready' },
        ];

  const activeIndex = isCancelled
    ? -1
    : Math.max(
        0,
        steps.findIndex((s) => s.key === status)
      );

  const totalAmount = Number(order.totalAmount ?? order.totalPrice ?? 0);

  return (
    <div style={{ maxWidth: '960px', margin: '35px auto', padding: '24px', color: '#fafafa' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <Link to="/profile" style={{ color: '#f97316', fontSize: '0.9rem' }}>← Back to My Orders</Link>
          <h2 style={{ marginTop: '6px', color: '#fff' }}>Order Tracking & Details</h2>
          <p style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>
            Order ID: <strong>{order._id || order.id}</strong> · Placed on{' '}
            {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to={`/invoice/${orderKind}/${order._id || order.id}`} className="btn">
            📄 View / Download Tax Invoice
          </Link>
          {status === 'pending' && (
            <button
              type="button"
              className="btn"
              onClick={handleCancelOrder}
              disabled={cancelling}
              style={{ background: '#ef4444' }}
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>

      {/* Flipkart-Style Horizontal Progress Tracker */}
      <div
        style={{
          background: '#18181b',
          border: '1px solid #27272a',
          borderRadius: '12px',
          padding: '28px 24px',
          marginBottom: '24px',
        }}
      >
        {isCancelled ? (
          <div style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '1.1rem', textAlign: 'center' }}>
            ✕ This order has been Cancelled
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
            {steps.map((step, idx) => {
              const reached = idx <= activeIndex;
              return (
                <div key={step.key} style={{ flex: 1, textAlign: 'center', position: 'relative' }}>
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      margin: '0 auto 10px',
                      borderRadius: '50%',
                      background: reached ? '#10b981' : '#27272a',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 'bold',
                      border: idx === activeIndex ? '3px solid #f97316' : 'none',
                    }}
                  >
                    {reached ? '✓' : idx + 1}
                  </div>
                  <div style={{ color: reached ? '#fff' : '#71717a', fontWeight: reached ? 600 : 400, fontSize: '0.9rem' }}>
                    {step.label}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Items / Service Details */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
        <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '12px', padding: '20px' }}>
          <h3 style={{ color: '#f97316', marginBottom: '14px' }}>Items & Specifications</h3>

          {orderKind === 'shop' && Array.isArray(order.items) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {order.items.map((item: any, idx: number) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #27272a', paddingBottom: '10px' }}>
                  <div>
                    <strong style={{ color: '#fff' }}>{item.name || item.product?.name || 'Product'}</strong>
                    <div style={{ fontSize: '0.85rem', color: '#a1a1aa' }}>
                      Qty: {item.qty} × ₹{Number(item.price).toFixed(2)}
                    </div>
                  </div>
                  <strong style={{ color: '#10b981' }}>
                    ₹{(Number(item.price) * Number(item.qty)).toFixed(2)}
                  </strong>
                </div>
              ))}
            </div>
          )}

          {orderKind === 'studio' && (
            <div style={{ color: '#d4d4d8', lineHeight: 1.7 }}>
              <p><strong>Service:</strong> {String(order.serviceType).replace(/-/g, ' ').toUpperCase()}</p>
              {order.printType && <p><strong>Print Type:</strong> {String(order.printType).toUpperCase()}</p>}
              {order.totalPages > 0 && <p><strong>Total Pages:</strong> {order.totalPages}</p>}
              {order.quantity > 0 && <p><strong>Quantity:</strong> {order.quantity}</p>}
              {order.specifications && (
                <div style={{ background: '#09090b', padding: '10px', borderRadius: '8px', marginTop: '10px', fontSize: '0.9rem' }}>
                  {order.specifications.variant && <div><strong>Variant:</strong> {order.specifications.variant}</div>}
                  {order.specifications.notes && <div><strong>Notes:</strong> {order.specifications.notes}</div>}
                </div>
              )}
              {Array.isArray(order.files) && order.files.length > 0 && (
                <div style={{ marginTop: '10px' }}>
                  <strong>Attached Files ({order.files.length}):</strong>
                  <ul style={{ paddingLeft: '18px', color: '#a1a1aa', fontSize: '0.85rem' }}>
                    {order.files.map((f: any, idx: number) => (
                      <li key={idx}>
                        {f.originalName || f.filename}{' '}
                        {(f.pdfUrl || f.imageUrl) && (
                          <a href={f.pdfUrl || f.imageUrl} target="_blank" rel="noreferrer" style={{ color: '#f97316' }}>
                            (View)
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {orderKind === 'album' && (
            <div style={{ color: '#d4d4d8', lineHeight: 1.7 }}>
              <p><strong>Album:</strong> {order.album?.name || order.albumId?.name || 'Custom Album'}</p>
              <p><strong>Total Photos:</strong> {order.totalImages}</p>
              <p><strong>Sheets:</strong> {order.sheets} (₹{Number(order.pricePerSheet || 0).toFixed(2)}/sheet)</p>
            </div>
          )}
        </div>

        <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '12px', padding: '20px' }}>
          <h3 style={{ color: '#f97316', marginBottom: '14px' }}>Payment & Delivery Info</h3>
          {order.address && (
            <div style={{ marginBottom: '14px', color: '#d4d4d8', fontSize: '0.95rem', lineHeight: 1.6 }}>
              <strong>Delivery Address:</strong>
              <div>{order.address.fullName}</div>
              <div>{order.address.street}, {order.address.city}</div>
              <div>{order.address.postalCode}, {order.address.country}</div>
            </div>
          )}
          <div style={{ borderTop: '1px solid #27272a', paddingTop: '12px', color: '#d4d4d8' }}>
            <p>
              <strong>Payment Reference:</strong>{' '}
              <span style={{ color: '#10b981' }}>{order.paymentId || 'Studio / Online Order'}</span>
            </p>
            <p style={{ fontSize: '1.2rem', marginTop: '10px' }}>
              <strong>Grand Total:</strong>{' '}
              <strong style={{ color: '#f97316' }}>₹{totalAmount.toFixed(2)}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
