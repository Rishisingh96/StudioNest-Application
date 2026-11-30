import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAppSelector } from '../hooks/useAppSelector';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { clearCart } from '../redux/cartSlice';
import { PaymentOrderResponse } from '../types/api.types';

interface ShippingAddressState {
  fullName: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

const Checkout: React.FC = () => {
  const { user } = useAuth();
  const cartItems = useAppSelector((state) => state.cart.cartItems);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [address, setAddress] = useState<ShippingAddressState>({
    fullName: '',
    street: '',
    city: '',
    postalCode: '',
    country: '',
  });

  const [showQR, setShowQR] = useState<boolean>(false);
  const [orderData, setOrderData] = useState<PaymentOrderResponse | null>(null);
  const [processing, setProcessing] = useState<boolean>(false);

  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);

  const handlePayment = async () => {
    setProcessing(true);
    try {
      const orderRes = await fetch('/api/payment/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: totalPrice }),
      });
      const data: PaymentOrderResponse = await orderRes.json();

      if (orderRes.ok) {
        setOrderData(data);
        setShowQR(true);
      } else {
        alert('Payment initialization failed');
      }
    } catch (error) {
      console.error('Payment error:', error);
      alert('Payment error');
    } finally {
      setProcessing(false);
    }
  };

  const simulateQRScan = async () => {
    if (!orderData || !user) return;
    setProcessing(true);
    try {
      const completeRes = await fetch(`/api/payment/complete/${orderData.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (completeRes.ok) {
        const paymentData = await completeRes.json();

        // Format order items with required productId
        const formattedItems = cartItems.map((item) => ({
          productId: item.productId || item._id || '',
          name: item.name,
          price: item.price,
          qty: item.qty,
          imageUrl: item.imageUrl,
        }));

        const saveOrderRes = await fetch('/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user.token}`,
          },
          body: JSON.stringify({
            items: formattedItems,
            totalAmount: totalPrice,
            address,
            paymentId: paymentData.payment_id,
          }),
        });

        if (saveOrderRes.ok) {
          dispatch(clearCart());
          navigate('/ordersuccess');
        } else {
          alert('Order saving failed');
        }
      } else {
        alert('Payment completion failed');
      }
    } catch (error) {
      console.error('Payment completion error:', error);
      alert('Payment error');
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert('Please login first');
      navigate('/login');
      return;
    }
    handlePayment();
  };

  if (showQR && orderData) {
    return (
      <div className="checkout-container">
        <h2>Scan QR Code to Pay</h2>
        <div className="qr-payment-container">
          <div className="qr-code-section">
            <img
              src={orderData.qr_code_url}
              alt="Payment QR Code"
              style={{
                width: '200px',
                height: '200px',
                border: '2px solid #ddd',
                borderRadius: '8px',
              }}
            />
            <p>Scan this QR code with any UPI app</p>
          </div>
          <div className="payment-details">
            <h3>Payment Details</h3>
            <p>
              <strong>Order ID:</strong> {orderData.id}
            </p>
            <p>
              <strong>Amount:</strong> ₹{orderData.amount}
            </p>
            <p>
              <strong>Status:</strong> {orderData.status}
            </p>
            <button
              onClick={simulateQRScan}
              className="btn"
              disabled={processing}
              style={{ marginTop: '20px' }}
            >
              {processing ? 'Processing...' : 'Simulate QR Scan (Complete Payment)'}
            </button>
            <button
              onClick={() => setShowQR(false)}
              className="btn"
              style={{ marginTop: '10px', backgroundColor: '#6c757d', marginLeft: '10px' }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-container">
      <h2>Checkout</h2>
      <div className="checkout-content">
        <form onSubmit={handleSubmit} className="shipping-form">
          <h3>Shipping Address</h3>
          <input
            type="text"
            placeholder="Full Name"
            required
            value={address.fullName}
            onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
          />
          <input
            type="text"
            placeholder="Street"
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
            placeholder="Postal Code"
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
          <div className="checkout-summary">
            <h4>Total to Pay: ₹{totalPrice.toFixed(2)}</h4>
            <button type="submit" className="btn" disabled={processing}>
              {processing ? 'Processing...' : 'Pay Now'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Checkout;
