import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppSelector } from '../hooks/useAppSelector';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { removeFromCart, addToCart, CartItemState } from '../redux/cartSlice';
import '../styles/cart.css';

const Cart: React.FC = () => {
  const cartItems = useAppSelector((state) => state.cart.cartItems);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const handleRemove = (id: string) => {
    dispatch(removeFromCart(id));
  };

  const handleUpdateQty = (item: CartItemState, qty: number) => {
    if (qty > 0) {
      dispatch(addToCart({ ...item, qty }));
    }
  };

  const totalPrice = cartItems.reduce((acc, item) => acc + Number(item.price) * item.qty, 0);

  return (
    <div className="cart-container">
      <h2>Shopping & Studio Cart</h2>
      {cartItems.length === 0 ? (
        <div style={{ padding: '30px', textAlign: 'center', background: '#18181b', borderRadius: '10px' }}>
          <p style={{ marginBottom: '15px', color: '#a1a1aa' }}>
            Your cart is empty. Explore Shop products or Studio printing services!
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/shop" className="btn">
              Go Shopping
            </Link>
            <Link to="/studio" className="btn" style={{ background: '#3f3f46' }}>
              Explore Studio Services
            </Link>
          </div>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cartItems.map((item) => {
              const targetId = item.productId || item._id || '';
              const itemType = item.itemType || 'product';
              const badgeLabel =
                itemType === 'studio'
                  ? 'Studio Service'
                  : itemType === 'album'
                  ? 'Custom Album'
                  : 'Shop Product';

              return (
                <div key={targetId} className="cart-item">
                  <img
                    src={item.imageUrl || '/StudioNestLogo.png'}
                    alt={item.name}
                    className="cart-item-image"
                  />
                  <div className="cart-item-details">
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: '0.75rem',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        background: 'rgba(249, 115, 22, 0.15)',
                        color: '#f97316',
                        marginBottom: '6px',
                      }}
                    >
                      {badgeLabel}
                    </span>
                    <h4>{item.name}</h4>
                    {item.detailsText && (
                      <p style={{ fontSize: '0.85rem', color: '#a1a1aa', marginBottom: '4px' }}>
                        {item.detailsText}
                      </p>
                    )}
                    <p>₹{Number(item.price).toFixed(2)}</p>
                    {itemType === 'product' ? (
                      <div className="qty-controls">
                        <button onClick={() => handleUpdateQty(item, item.qty - 1)}>-</button>
                        <span>{item.qty}</span>
                        <button onClick={() => handleUpdateQty(item, item.qty + 1)}>+</button>
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.85rem', color: '#71717a' }}>Qty: {item.qty}</p>
                    )}
                    <button onClick={() => handleRemove(targetId)} className="btn-remove">
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="cart-summary">
            <h3>Price Details ({cartItems.length} item{cartItems.length !== 1 ? 's' : ''})</h3>
            <p style={{ color: '#10b981', marginBottom: '10px', fontSize: '0.9rem' }}>
              ✓ Free Studio Pickup / Standard Delivery
            </p>
            <h3>Total: ₹{totalPrice.toFixed(2)}</h3>
            <button onClick={() => navigate('/checkout')} className="btn btn-checkout">
              Proceed to Flipkart-Style Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
