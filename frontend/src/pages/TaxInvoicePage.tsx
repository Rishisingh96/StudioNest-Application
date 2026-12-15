import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

type OrderKind = 'shop' | 'studio' | 'album';

const TaxInvoicePage: React.FC = () => {
  const { type, id } = useParams<{ type: OrderKind; id: string }>();
  const { user } = useAuth();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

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
        if (!res.ok) throw new Error(json.message || 'Invoice unavailable');
        setOrder(orderKind === 'album' && json.data ? json.data : json);
      } catch (err: any) {
        setError(err.message || 'Failed to load invoice');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [user, id, orderKind]);

  if (loading) return <div style={{ textAlign: 'center', padding: '80px', color: '#f97316' }}>Generating Tax Invoice...</div>;
  if (error || !order) {
    return (
      <div style={{ textAlign: 'center', padding: '80px', color: '#ef4444' }}>
        <p>{error || 'Invoice not found'}</p>
        <Link to="/profile" className="btn">Back to My Orders</Link>
      </div>
    );
  }

  const grandTotal = Number(order.totalAmount ?? order.totalPrice ?? 0);
  const taxableValue = grandTotal / 1.18;
  const cgst = (grandTotal - taxableValue) / 2;
  const sgst = cgst;
  const orderIdStr = String(order._id || order.id);
  const invoiceNo = `SN-${orderKind.toUpperCase()}-${orderIdStr.slice(0, 8).toUpperCase()}`;
  const resolvedPaymentId = String(
    order.paymentId || order.specifications?.paymentId || ''
  );
  const resolvedAddress = order.address || order.specifications?.address;
  const isCOD =
    resolvedPaymentId.startsWith('COD_') ||
    order.specifications?.paymentMode === 'COD';

  const lineItems: Array<{ description: string; qty: number; rate: number; total: number }> = [];
  if (orderKind === 'shop' && Array.isArray(order.items)) {
    order.items.forEach((item: any) => {
      const rate = Number(item.price || 0);
      const qty = Number(item.qty || 1);
      lineItems.push({
        description: item.name || item.product?.name || 'E-Commerce Product',
        qty,
        rate,
        total: rate * qty,
      });
    });
  } else if (orderKind === 'studio') {
    const qty = Number(order.quantity || 1);
    lineItems.push({
      description: `Studio Service: ${String(order.serviceType).replace(/-/g, ' ').toUpperCase()}${
        order.specifications?.variant ? ` (${order.specifications.variant})` : ''
      }`,
      qty,
      rate: grandTotal / Math.max(1, qty),
      total: grandTotal,
    });
  } else {
    const sheets = Number(order.sheets || 1);
    const rate = Number(order.pricePerSheet || grandTotal / Math.max(1, sheets));
    lineItems.push({
      description: `Custom Album: ${order.album?.name || order.albumId?.name || 'Photo Album'} (${order.totalImages} photos)`,
      qty: sheets,
      rate,
      total: grandTotal,
    });
  }

  return (
    <div style={{ padding: '30px 16px' }}>
      <style>{`
        @media print {
          .no-print, nav, footer { display: none !important; }
          body { background: #fff !important; color: #000 !important; }
          .invoice-paper { box-shadow: none !important; border: none !important; margin: 0 !important; width: 100% !important; }
        }
      `}</style>

      <div className="no-print" style={{ maxWidth: '820px', margin: '0 auto 16px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <Link to={`/order/${orderKind}/${orderIdStr}`} className="btn" style={{ background: '#3f3f46' }}>
          ← Back to Order Tracker
        </Link>
        <button type="button" className="btn" onClick={() => window.print()}>
          🖨️ Print / Save PDF Tax Invoice
        </button>
      </div>

      <div
        className="invoice-paper"
        style={{
          maxWidth: '820px',
          margin: '0 auto',
          background: '#ffffff',
          color: '#18181b',
          padding: '36px',
          borderRadius: '10px',
          boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #f97316', paddingBottom: '18px', marginBottom: '22px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ margin: 0, color: '#f97316', fontSize: '1.8rem' }}>StudioNest</h1>
            <p style={{ margin: '4px 0', fontSize: '0.85rem', color: '#52525b' }}>
              StudioNest Print & Commerce Pvt. Ltd.
            </p>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#52525b' }}>
              GSTIN: 09AABCS1429B1Z5 · Support: support@studionest.com
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h2 style={{ margin: 0, fontSize: '1.3rem', color: '#18181b' }}>TAX INVOICE</h2>
            <p style={{ margin: '4px 0', fontSize: '0.9rem' }}><strong>Invoice No:</strong> {invoiceNo}</p>
            <p style={{ margin: '2px 0', fontSize: '0.85rem', color: '#52525b' }}>
              <strong>Date:</strong> {new Date(order.createdAt).toLocaleDateString()}
            </p>
            <p style={{ margin: '2px 0', fontSize: '0.85rem', color: '#52525b' }}>
              <strong>Order ID:</strong> {orderIdStr}
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '24px' }}>
          <div>
            <h4 style={{ margin: '0 0 6px', color: '#52525b', textTransform: 'uppercase', fontSize: '0.8rem' }}>
              Billed To
            </h4>
            <p style={{ margin: '2px 0', fontWeight: 'bold' }}>
              {order.user?.name || resolvedAddress?.fullName || user?.name}
            </p>
            <p style={{ margin: '2px 0', fontSize: '0.9rem', color: '#3f3f46' }}>
              {order.user?.email || user?.email}
            </p>
            {resolvedAddress && (
              <p style={{ margin: '4px 0', fontSize: '0.88rem', color: '#52525b' }}>
                {resolvedAddress.street}, {resolvedAddress.city} - {resolvedAddress.postalCode}, {resolvedAddress.country}
              </p>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <h4 style={{ margin: '0 0 6px', color: '#52525b', textTransform: 'uppercase', fontSize: '0.8rem' }}>
              Payment Information
            </h4>
            <p style={{ margin: '2px 0', fontSize: '0.9rem' }}>
              <strong>Status:</strong>{' '}
              <span style={{ color: isCOD ? '#d97706' : '#059669', fontWeight: 'bold' }}>
                {isCOD ? 'Cash on Delivery (Due on Delivery)' : 'PAID'}
              </span>
            </p>
            {resolvedPaymentId && (
              <p style={{ margin: '2px 0', fontSize: '0.85rem', color: '#52525b' }}>
                <strong>Transaction Ref:</strong> {resolvedPaymentId}
              </p>
            )}
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '22px' }}>
          <thead>
            <tr style={{ background: '#f4f4f5', borderBottom: '2px solid #e4e4e7' }}>
              <th style={{ padding: '10px', textAlign: 'left', fontSize: '0.85rem' }}>#</th>
              <th style={{ padding: '10px', textAlign: 'left', fontSize: '0.85rem' }}>Description</th>
              <th style={{ padding: '10px', textAlign: 'right', fontSize: '0.85rem' }}>Qty</th>
              <th style={{ padding: '10px', textAlign: 'right', fontSize: '0.85rem' }}>Unit Rate (₹)</th>
              <th style={{ padding: '10px', textAlign: 'right', fontSize: '0.85rem' }}>Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {lineItems.map((item, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid #e4e4e7' }}>
                <td style={{ padding: '10px', fontSize: '0.9rem' }}>{idx + 1}</td>
                <td style={{ padding: '10px', fontSize: '0.9rem' }}>{item.description}</td>
                <td style={{ padding: '10px', textAlign: 'right', fontSize: '0.9rem' }}>{item.qty}</td>
                <td style={{ padding: '10px', textAlign: 'right', fontSize: '0.9rem' }}>{item.rate.toFixed(2)}</td>
                <td style={{ padding: '10px', textAlign: 'right', fontSize: '0.9rem', fontWeight: 600 }}>
                  {item.total.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: '280px', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#52525b' }}>
              <span>Taxable Value:</span>
              <span>₹{taxableValue.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#52525b' }}>
              <span>CGST (9%):</span>
              <span>₹{cgst.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#52525b' }}>
              <span>SGST (9%):</span>
              <span>₹{sgst.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: '#52525b' }}>
              <span>Delivery / Pickup:</span>
              <span>₹0.00</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', marginTop: '6px', borderTop: '2px solid #18181b', fontSize: '1.1rem', fontWeight: 'bold' }}>
              <span>Grand Total:</span>
              <span>₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '36px', borderTop: '1px solid #e4e4e7', paddingTop: '14px', fontSize: '0.8rem', color: '#71717a', textAlign: 'center' }}>
          This is a computer-generated GST Tax Invoice and does not require a physical signature. Thank you for choosing StudioNest!
        </div>
      </div>
    </div>
  );
};

export default TaxInvoicePage;
