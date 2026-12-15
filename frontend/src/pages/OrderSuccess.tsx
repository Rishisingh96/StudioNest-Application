import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CreatedOrderSummary } from './Checkout';

interface OrderSuccessLocationState {
  createdOrders?: CreatedOrderSummary[];
}

const OrderSuccess: React.FC = () => {
  const location = useLocation();
  const state = (location.state as OrderSuccessLocationState) || {};
  const createdOrders = state.createdOrders || [];

  const containerStyle: React.CSSProperties = {
    maxWidth: '720px',
    margin: '50px auto',
    padding: '40px 30px',
    background: '#18181b',
    borderRadius: '16px',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
    textAlign: 'center',
    color: '#fff',
  };

  return (
    <div style={containerStyle}>
      <div style={{ fontSize: '3rem', marginBottom: '10px' }}>🎉</div>
      <h2 style={{ fontSize: '2.2rem', marginBottom: '12px', color: '#10b981' }}>
        Order Confirmed!
      </h2>
      <p style={{ color: '#a1a1aa', fontSize: '1.05rem', marginBottom: '30px' }}>
        Thank you for shopping with StudioNest. You can track live progress or download your GST Tax Invoice below.
      </p>

      {createdOrders.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '30px', textAlign: 'left' }}>
          {createdOrders.map((ord) => (
            <div
              key={`${ord.type}-${ord.id}`}
              style={{
                background: '#09090b',
                border: '1px solid #27272a',
                padding: '16px',
                borderRadius: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div>
                <strong style={{ color: '#fff', display: 'block' }}>{ord.title}</strong>
                <span style={{ fontSize: '0.85rem', color: '#a1a1aa' }}>
                  Order ID: {ord.id.slice(0, 12)}... · ₹{Number(ord.totalAmount).toFixed(2)} ({ord.paymentMode})
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Link to={`/order/${ord.type}/${ord.id}`} className="btn" style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
                  Track Order
                </Link>
                <Link
                  to={`/invoice/${ord.type}/${ord.id}`}
                  className="btn"
                  style={{ padding: '8px 14px', fontSize: '0.85rem', background: '#3f3f46' }}
                >
                  📄 Tax Invoice
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/profile" className="btn">
          View All My Orders
        </Link>
        <Link to="/shop" className="btn" style={{ background: '#3f3f46' }}>
          Continue Shopping
        </Link>
      </div>
    </div>
  );
};

export default OrderSuccess;
