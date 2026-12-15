import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { addToCart } from '../redux/cartSlice';
import { StudioOrder } from '../types/domain.types';
import '../styles/studio.css';

export interface CustomStudioOption {
  label: string;
  unitPrice: number;
}

interface CustomStudioOrderFormProps {
  serviceType: StudioOrder['serviceType'];
  backPath: string;
  backLabel: string;
  icon: string;
  title: string;
  description: string;
  variantLabel: string;
  variants: CustomStudioOption[];
  minQuantity?: number;
  notesPlaceholder?: string;
}

const CustomStudioOrderForm: React.FC<CustomStudioOrderFormProps> = ({
  serviceType,
  backPath,
  backLabel,
  icon,
  title,
  description,
  variantLabel,
  variants,
  minQuantity = 1,
  notesPlaceholder = 'Specify dimensions, text, colors, or special instructions...',
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const [selectedVariant, setSelectedVariant] = useState<CustomStudioOption>(variants[0]);
  const [quantity, setQuantity] = useState<number>(minQuantity);
  const [notes, setNotes] = useState<string>('');
  const [files, setFiles] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [addedToCart, setAddedToCart] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const safeQty = Math.max(minQuantity, quantity);
  const totalPrice = selectedVariant.unitPrice * safeQty;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    setFiles(selected);
    setUploadedFiles([]);
    if (selected.length === 0) return;

    const formData = new FormData();
    selected.forEach((f) => formData.append('files', f));
    try {
      setSubmitting(true);
      const res = await fetch('/api/upload/calculate-pages', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.uploadedFiles)) {
        setUploadedFiles(data.uploadedFiles);
      }
    } catch (err) {
      console.warn('Reference upload warning:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const buildStudioPayload = () => ({
    serviceType,
    quantity: safeQty,
    totalPrice,
    files: uploadedFiles,
    specifications: {
      variant: selectedVariant.label,
      unitPrice: selectedVariant.unitPrice,
      notes: notes.trim() || 'Standard Studio Specification',
    },
  });

  const handleAddToCart = () => {
    dispatch(
      addToCart({
        productId: `studio-${serviceType}-${Date.now()}`,
        itemType: 'studio',
        name: `${title} (${selectedVariant.label})`,
        price: totalPrice,
        qty: 1,
        imageUrl: '/StudioNestLogo.png',
        detailsText: `Qty: ${safeQty} · ${selectedVariant.label}`,
        studioPayload: buildStudioPayload(),
      })
    );
    setAddedToCart(true);
    toast.success(`${title} added to your Cart!`, {
      description: `Qty: ${safeQty} — ₹${totalPrice.toFixed(2)}`,
      action: {
        label: 'View Cart',
        onClick: () => navigate('/cart'),
      },
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login to place this studio order');
      navigate('/login');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders/document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify(buildStudioPayload()),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const orderId = data.order?.id || data.order?._id || data._id;
        toast.success(`${title} order placed successfully!`);
        if (orderId) {
          navigate(`/order/studio/${orderId}`);
        } else {
          navigate('/profile');
        }
      } else {
        const msg = data.message || 'Failed to place custom studio order';
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error('Custom studio order error:', err);
      setError('Network error placing order');
      toast.error('Network error placing order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button className="back-button" onClick={() => navigate(backPath)}>
          ← {backLabel}
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">{icon}</span>
          </div>
          <div>
            <h1 className="service-detail-title">{title}</h1>
            <p className="service-detail-description">{description}</p>
          </div>
        </div>
      </div>

      <div className="notes-printing-container" style={{ maxWidth: '720px', margin: '0 auto' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {error && <p style={{ color: '#ef4444' }}>{error}</p>}

          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: '#e4e4e7' }}>
              {variantLabel}
            </label>
            <select
              value={selectedVariant.label}
              onChange={(e) => {
                const found = variants.find((v) => v.label === e.target.value);
                if (found) setSelectedVariant(found);
              }}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                background: '#18181b',
                color: '#fff',
                border: '1px solid #3f3f46',
              }}
            >
              {variants.map((v) => (
                <option key={v.label} value={v.label}>
                  {v.label} — ₹{v.unitPrice}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: '#e4e4e7' }}>
              Quantity (Min: {minQuantity})
            </label>
            <input
              type="number"
              min={minQuantity}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(minQuantity, parseInt(e.target.value, 10) || minQuantity))}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                background: '#18181b',
                color: '#fff',
                border: '1px solid #3f3f46',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: '#e4e4e7' }}>
              Upload Reference Artwork / Photo (Optional: JPG, PNG, PDF)
            </label>
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={handleFileChange}
              style={{ color: '#a1a1aa' }}
            />
            {files.length > 0 && (
              <p style={{ color: '#10b981', fontSize: '0.85rem', marginTop: '6px' }}>
                {files.length} file(s) attached ({uploadedFiles.length} uploaded)
              </p>
            )}
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: '#e4e4e7' }}>
              Design Specifications & Notes
            </label>
            <textarea
              rows={3}
              placeholder={notesPlaceholder}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                background: '#18181b',
                color: '#fff',
                border: '1px solid #3f3f46',
              }}
            />
          </div>

          {addedToCart && (
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid #10b981',
                color: '#6ee7b7',
                padding: '12px 16px',
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <span>✓ {title} added to your Cart (₹{totalPrice.toFixed(2)})</span>
              <button
                type="button"
                className="btn"
                style={{ padding: '6px 14px', fontSize: '0.85rem' }}
                onClick={() => navigate('/cart')}
              >
                Go to Cart →
              </button>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '15px',
              background: 'rgba(249, 115, 22, 0.1)',
              borderRadius: '8px',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <span style={{ color: '#fff', fontWeight: 'bold', fontSize: '1.1rem' }}>
              Estimated Total: ₹{totalPrice.toFixed(2)}
            </span>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                onClick={handleAddToCart}
                style={{ background: '#3f3f46' }}
                disabled={submitting}
              >
                🛒 Add to Cart
              </button>
              <button type="submit" className="btn" disabled={submitting}>
                {submitting ? 'Placing Order...' : '⚡ Order Now'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomStudioOrderForm;
