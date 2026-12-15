import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { useAuth } from '../context/AuthContext';
import { addToCart } from '../redux/cartSlice';
import { Product } from '../types/domain.types';
import '../styles/product.css';

const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [reviewLoading, setReviewLoading] = useState<boolean>(false);
  const [reviewMessage, setReviewMessage] = useState<string>('');
  const dispatch = useAppDispatch();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        if (!id) return;
        const res = await fetch(`/api/products/${id}`);
        if (res.ok) {
          const data: Product = await res.json();
          setProduct(data);
        }
      } catch (error) {
        console.error('Error fetching product details:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = () => {
    if (product && product.stock > 0) {
      dispatch(
        addToCart({
          productId: product._id,
          name: product.name,
          price: Number(product.price),
          imageUrl: product.imageUrl,
          qty: 1,
        })
      );
      toast.success(`${product.name} added to your cart!`, {
        action: {
          label: 'View Cart',
          onClick: () => navigate('/cart'),
        },
      });
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!id || !comment.trim()) return;

    setReviewLoading(true);
    setReviewMessage('');
    try {
      const res = await fetch(`/api/products/${id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setProduct(data);
        setComment('');
        setReviewMessage('Thank you! Your review has been submitted.');
        toast.success('Review submitted!');
      } else {
        const msg = data.message || 'Could not submit review';
        setReviewMessage(msg);
        toast.error(msg);
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      setReviewMessage('Network error submitting review');
      toast.error('Network error submitting review');
    } finally {
      setReviewLoading(false);
    }
  };

  if (loading)
    return (
      <div style={{ textAlign: 'center', margin: '100px', color: '#f97316' }}>
        Loading Product...
      </div>
    );
  if (!product)
    return (
      <div style={{ textAlign: 'center', margin: '100px', color: '#ef4444' }}>
        Product Not Found
      </div>
    );

  const numericPrice = Number(product.price || 0);
  const numericRating = Number(product.ratings || 0);

  return (
    <div
      className="product-detail-wrapper"
      style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}
    >
      {/* Breadcrumb Navigation */}
      <div style={{ color: '#a1a1aa', marginBottom: '20px', fontSize: '0.95rem' }}>
        <Link to="/" style={{ color: '#f97316' }}>
          Home
        </Link>{' '}
        /{' '}
        <Link to="/shop" style={{ color: '#f97316' }}>
          Shop
        </Link>{' '}
        / {product.category} / <span style={{ color: '#fff' }}>{product.name}</span>
      </div>

      <div className="product-detail">
        {/* Left Side: Image */}
        <div className="detail-image-container">
          <img src={product.imageUrl} alt={product.name} className="detail-image" />
        </div>

        {/* Right Side: Information Block */}
        <div className="detail-info">
          <h2 style={{ fontSize: '2.8rem', marginBottom: '10px' }}>{product.name}</h2>

          <p style={{ color: '#fbbf24', fontSize: '1.05rem', marginBottom: '10px' }}>
            ★ {numericRating.toFixed(1)} ({product.numReviews || 0} reviews)
          </p>

          <p className="detail-price" style={{ fontSize: '2.5rem', margin: '15px 0' }}>
            ₹{numericPrice.toFixed(2)}
          </p>

          {/* Description */}
          <div style={{ marginBottom: '25px' }}>
            <h4 style={{ color: '#fff', marginBottom: '10px' }}>Product Description</h4>
            <p style={{ color: '#a1a1aa', lineHeight: '1.8' }}>{product.description}</p>
          </div>

          {/* Cart & Stock Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <button
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
              className="btn"
              style={{
                flexGrow: '1',
                padding: '18px',
                fontSize: '1.2rem',
                opacity: product.stock <= 0 ? 0.5 : 1,
                cursor: product.stock <= 0 ? 'not-allowed' : 'pointer',
              }}
            >
              {product.stock > 0 ? 'Add to Shopping Cart' : 'Out of Stock'}
            </button>
          </div>

          <p
            style={{
              marginTop: '20px',
              color: product.stock > 0 ? '#10b981' : '#ef4444',
              fontWeight: '600',
            }}
          >
            {product.stock > 0
              ? `● In Stock (${product.stock} units available)`
              : `● Temporarily Out of Stock`}
          </p>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <div
        style={{
          marginTop: '50px',
          padding: '30px',
          background: '#18181b',
          borderRadius: '12px',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <h3 style={{ color: '#f97316', marginBottom: '20px' }}>Customer Reviews</h3>

        <form onSubmit={handleReviewSubmit} style={{ marginBottom: '30px', maxWidth: '520px' }}>
          <h4 style={{ color: '#fff', marginBottom: '10px' }}>Write a Review</h4>
          {reviewMessage && (
            <p style={{ color: '#10b981', marginBottom: '10px', fontSize: '0.9rem' }}>
              {reviewMessage}
            </p>
          )}
          <div style={{ marginBottom: '10px' }}>
            <label style={{ color: '#a1a1aa', display: 'block', marginBottom: '6px' }}>
              Rating
            </label>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              style={{
                width: '100%',
                padding: '10px',
                background: '#27272a',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: '6px',
              }}
            >
              <option value={5}>5 - Excellent</option>
              <option value={4}>4 - Very Good</option>
              <option value={3}>3 - Good</option>
              <option value={2}>2 - Fair</option>
              <option value={1}>1 - Poor</option>
            </select>
          </div>
          <div style={{ marginBottom: '12px' }}>
            <textarea
              rows={3}
              placeholder={user ? 'Share your experience with this product...' : 'Login to write a review'}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '10px',
                background: '#27272a',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: '6px',
              }}
            />
          </div>
          <button type="submit" className="btn" disabled={reviewLoading}>
            {reviewLoading ? 'Submitting...' : user ? 'Submit Review' : 'Login to Review'}
          </button>
        </form>

        {!product.reviews || product.reviews.length === 0 ? (
          <p style={{ color: '#a1a1aa' }}>No reviews yet. Be the first to review this product!</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {product.reviews.map((rev, idx) => (
              <div
                key={rev._id || rev.id || idx}
                style={{
                  padding: '15px',
                  background: 'rgba(255,255,255,0.03)',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <strong style={{ color: '#fff' }}>{rev.name}</strong>
                  <span style={{ color: '#fbbf24' }}>{'★'.repeat(rev.rating)}</span>
                </div>
                <p style={{ color: '#d4d4d8', margin: 0 }}>{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetail;
