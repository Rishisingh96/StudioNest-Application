import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useAppSelector } from '../hooks/useAppSelector';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { clearCart } from '../redux/cartSlice';
import { PaymentOrderResponse, PaymentVerifyResponse } from '../types/api.types';

interface ShippingAddressState {
  fullName: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (response: any) => void) => void;
    };
  }
}

const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export interface CreatedOrderSummary {
  type: 'shop' | 'studio' | 'album';
  id: string;
  title: string;
  totalAmount: number;
  paymentMode: 'RAZORPAY' | 'COD';
}

const Checkout: React.FC = () => {
  const { user } = useAuth();
  const cartItems = useAppSelector((state) => state.cart.cartItems);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [address, setAddress] = useState<ShippingAddressState>({
    fullName: user?.name || '',
    street: '',
    city: '',
    postalCode: '',
    country: 'India',
  });

  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'COD'>('RAZORPAY');
  const [processing, setProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const shopItems = cartItems.filter((i) => !i.itemType || i.itemType === 'product');
  const studioItems = cartItems.filter((i) => i.itemType === 'studio' && i.studioPayload);
  const albumItems = cartItems.filter((i) => i.itemType === 'album' && i.albumPayload);

  const totalPrice = cartItems.reduce((acc, item) => acc + Number(item.price) * item.qty, 0);

  const persistAllCartOrders = async (paymentDetails: {
    paymentId: string;
    razorpayOrderId?: string;
    razorpaySignature?: string;
    mode: 'RAZORPAY' | 'COD';
  }) => {
    if (!user) return;
    const createdOrders: CreatedOrderSummary[] = [];

    // 1. Persist Shop Orders
    if (shopItems.length > 0) {
      const formattedShopItems = shopItems.map((item) => ({
        productId: item.productId || item._id || '',
        name: item.name,
        price: Number(item.price),
        qty: item.qty,
        imageUrl: item.imageUrl,
      }));

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          items: formattedShopItems,
          address,
          paymentId: paymentDetails.paymentId,
          ...(paymentDetails.razorpayOrderId
            ? {
                razorpayOrderId: paymentDetails.razorpayOrderId,
                razorpaySignature: paymentDetails.razorpaySignature,
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Shop order saving failed');
      }
      createdOrders.push({
        type: 'shop',
        id: json._id || json.id,
        title: `Shop Order (${shopItems.length} item${shopItems.length !== 1 ? 's' : ''})`,
        totalAmount: Number(json.totalAmount || 0),
        paymentMode: paymentDetails.mode,
      });
    }

    // 2. Persist Studio Service Orders
    for (const sItem of studioItems) {
      const studioPayloadWithMeta = {
        ...sItem.studioPayload,
        specifications: {
          ...(sItem.studioPayload?.specifications || {}),
          paymentId: paymentDetails.paymentId,
          paymentMode: paymentDetails.mode,
          ...(paymentDetails.razorpayOrderId
            ? { razorpayOrderId: paymentDetails.razorpayOrderId }
            : {}),
          address,
        },
      };

      const res = await fetch('/api/orders/document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify(studioPayloadWithMeta),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || `Failed to place studio order: ${sItem.name}`);
      }
      const orderObj = json.order || json;
      createdOrders.push({
        type: 'studio',
        id: orderObj.id || orderObj._id,
        title: sItem.name,
        totalAmount: Number(orderObj.totalPrice || sItem.price),
        paymentMode: paymentDetails.mode,
      });
    }

    // 3. Persist Album Orders
    for (const aItem of albumItems) {
      const payload = aItem.albumPayload!;
      const res = await fetch('/api/album-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          albumId: payload.albumId,
          images: payload.images,
          totalImages: payload.totalImages,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || `Failed to place album order: ${aItem.name}`);
      }
      const saved = json.data || json;
      createdOrders.push({
        type: 'album',
        id: saved._id || saved.id,
        title: aItem.name,
        totalAmount: Number(saved.totalPrice || aItem.price),
        paymentMode: paymentDetails.mode,
      });
    }

    dispatch(clearCart());
    toast.success('Order placed successfully!');
    navigate('/ordersuccess', { state: { createdOrders } });
  };

  const handlePayment = async () => {
    if (!user) return;
    setError('');
    setProcessing(true);

    try {
      if (cartItems.length === 0) {
        setError('Your cart is empty');
        setProcessing(false);
        return;
      }

      if (paymentMethod === 'COD') {
        await persistAllCartOrders({
          paymentId: `COD_${Date.now()}`,
          mode: 'COD',
        });
        return;
      }

      // Online Razorpay Flow
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error('Failed to load Razorpay Checkout SDK. Try Cash on Delivery or check connection.');
      }

      const orderRes = await fetch('/api/payment/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          amount: totalPrice,
          ...(shopItems.length > 0 && studioItems.length === 0 && albumItems.length === 0
            ? {
                items: shopItems.map((i) => ({
                  productId: i.productId || i._id || '',
                  qty: i.qty,
                })),
              }
            : {}),
        }),
      });

      const orderData: PaymentOrderResponse & { message?: string } = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.message || 'Payment initialization failed');
      }

      const rzp = new window.Razorpay({
        key: orderData.key_id,
        amount: orderData.amount_paise,
        currency: orderData.currency || 'INR',
        name: 'StudioNest',
        description: `Order Payment (${cartItems.length} item(s))`,
        order_id: orderData.id,
        prefill: {
          name: address.fullName || user.name,
          email: user.email,
          contact: user.phone || '',
        },
        theme: { color: '#f97316' },
        handler: async (rzpResponse: RazorpayHandlerResponse) => {
          try {
            setProcessing(true);
            const verifyRes = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${user.token}`,
              },
              body: JSON.stringify(rzpResponse),
            });
            const verifyData: PaymentVerifyResponse & { message?: string } = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.verified) {
              throw new Error(verifyData.message || 'Payment verification failed');
            }

            await persistAllCartOrders({
              paymentId: rzpResponse.razorpay_payment_id,
              razorpayOrderId: rzpResponse.razorpay_order_id,
              razorpaySignature: rzpResponse.razorpay_signature,
              mode: 'RAZORPAY',
            });
          } catch (innerErr: any) {
            const msg = innerErr.message || 'Payment verification failed';
            setError(msg);
            toast.error(msg);
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => setProcessing(false),
        },
      });

      rzp.on('payment.failed', (failure: any) => {
        const msg = failure?.error?.description || 'Payment failed or cancelled';
        setError(msg);
        toast.error(msg);
        setProcessing(false);
      });

      rzp.open();
    } catch (err: any) {
      console.error('Checkout error:', err);
      const msg = err.message || 'Checkout error';
      setError(msg);
      toast.error(msg);
      setProcessing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login first');
      navigate('/login');
      return;
    }
    handlePayment();
  };

  return (
    <div className="checkout-container" style={{ maxWidth: '1050px', margin: '30px auto', padding: '20px' }}>
      <h2 style={{ color: '#f97316', marginBottom: '20px' }}>Flipkart-Style Express Checkout</h2>
      {error && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid #ef4444',
            color: '#fca5a5',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '16px',
          }}
        >
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        <form onSubmit={handleSubmit} className="shipping-form" style={{ background: '#18181b', padding: '24px', borderRadius: '12px' }}>
          <h3 style={{ color: '#fff', marginBottom: '14px' }}>1. Delivery / Billing Address</h3>
          <input
            type="text"
            placeholder="Full Name"
            required
            value={address.fullName}
            onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
          />
          <input
            type="text"
            placeholder="House No, Building, Street"
            required
            value={address.street}
            onChange={(e) => setAddress({ ...address, street: e.target.value })}
          />
          <input
            type="text"
            placeholder="City"
            required
            value={address.city}
            onChange={(e) => setAddress({ ...address, city: e.target.value })}
          />
          <input
            type="text"
            placeholder="Postal / PIN Code"
            required
            value={address.postalCode}
            onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
          />
          <input
            type="text"
            placeholder="Country"
            required
            value={address.country}
            onChange={(e) => setAddress({ ...address, country: e.target.value })}
          />

          <h3 style={{ color: '#fff', margin: '20px 0 12px' }}>2. Payment Method</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px',
                borderRadius: '8px',
                border: paymentMethod === 'RAZORPAY' ? '1px solid #f97316' : '1px solid #27272a',
                background: '#09090b',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === 'RAZORPAY'}
                onChange={() => setPaymentMethod('RAZORPAY')}
              />
              <div>
                <strong style={{ color: '#fff' }}>Pay Online via Razorpay</strong>
                <div style={{ fontSize: '0.8rem', color: '#a1a1aa' }}>UPI, Debit/Credit Card, NetBanking (HMAC Verified)</div>
              </div>
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px',
                borderRadius: '8px',
                border: paymentMethod === 'COD' ? '1px solid #f97316' : '1px solid #27272a',
                background: '#09090b',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === 'COD'}
                onChange={() => setPaymentMethod('COD')}
              />
              <div>
                <strong style={{ color: '#fff' }}>Cash on Delivery / Pay at Studio Pickup</strong>
                <div style={{ fontSize: '0.8rem', color: '#a1a1aa' }}>Pay when your order arrives or at studio desk</div>
              </div>
            </label>
          </div>

          <button type="submit" className="btn" style={{ width: '100%' }} disabled={processing || cartItems.length === 0}>
            {processing
              ? 'Processing Order...'
              : paymentMethod === 'RAZORPAY'
              ? `Pay ₹${totalPrice.toFixed(2)} via Razorpay`
              : `Confirm COD Order (₹${totalPrice.toFixed(2)})`}
          </button>
        </form>

        <div style={{ background: '#18181b', padding: '24px', borderRadius: '12px', height: 'fit-content' }}>
          <h3 style={{ color: '#fff', marginBottom: '16px' }}>3. Order Summary ({cartItems.length} item{cartItems.length !== 1 ? 's' : ''})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
            {cartItems.map((item) => (
              <div
                key={item.productId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid #27272a',
                  paddingBottom: '10px',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ color: '#fff', fontWeight: 600 }}>{item.name}</div>
                  {item.detailsText && (
                    <div style={{ color: '#a1a1aa', fontSize: '0.8rem' }}>{item.detailsText}</div>
                  )}
                  <div style={{ color: '#71717a', fontSize: '0.8rem' }}>Qty: {item.qty}</div>
                </div>
                <strong style={{ color: '#10b981' }}>₹{(Number(item.price) * item.qty).toFixed(2)}</strong>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#a1a1aa', marginBottom: '8px' }}>
            <span>Delivery Charges</span>
            <span style={{ color: '#10b981' }}>FREE</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '1.25rem',
              fontWeight: 'bold',
              color: '#fff',
              borderTop: '1px solid #27272a',
              paddingTop: '12px',
            }}
          >
            <span>Total Payable</span>
            <span style={{ color: '#f97316' }}>₹{totalPrice.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
