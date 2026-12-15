import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../../context/AuthContext';
import { useAppDispatch } from '../../../hooks/useAppDispatch';
import { addToCart } from '../../../redux/cartSlice';
import '../../../styles/studio.css';

interface ProcessedFile {
  originalName: string;
  pages: number;
  size: number;
  mimetype: string;
}

const NotesPrinting: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const [files, setFiles] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<ProcessedFile[]>([]);
  const [printType, setPrintType] = useState<'bw' | 'color'>('bw');
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalPrice, setTotalPrice] = useState<number>(0);
  const [uploading, setUploading] = useState<boolean>(false);
  const [orderPlaced, setOrderPlaced] = useState<boolean>(false);
  const [addedToCart, setAddedToCart] = useState<boolean>(false);

  const pricePerPage = {
    bw: 1,
    color: 3,
  };

  const calculatePages = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) {
      setTotalPages(0);
      setTotalPrice(0);
      return;
    }

    setUploading(true);
    const formData = new FormData();
    selectedFiles.forEach((file) => {
      formData.append('files', file);
    });

    try {
      const response = await fetch('/api/upload/calculate-pages', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || 'Failed to calculate pages');
      }

      setTotalPages(data.totalPages || 0);
      setTotalPrice((data.totalPages || 0) * pricePerPage[printType]);
      setUploadedFiles(data.uploadedFiles || []);
    } catch (error: any) {
      console.error('Error calculating pages:', error);
      toast.error(error.message || 'Error processing files');
      setTotalPages(0);
      setTotalPrice(0);
      setUploadedFiles([]);
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
    setFiles(selectedFiles);
    calculatePages(selectedFiles);
  };

  const handlePrintTypeChange = (type: 'bw' | 'color') => {
    setPrintType(type);
    setTotalPrice(totalPages * pricePerPage[type]);
  };

  const handleOrderNow = async () => {
    if (!user) {
      toast.error('Please login to place an order');
      navigate('/login');
      return;
    }

    if (files.length === 0) {
      toast.warning('Please upload files first');
      return;
    }

    setUploading(true);
    const payload = {
      serviceType: 'notes-printing',
      printType,
      totalPages,
      totalPrice,
      files: uploadedFiles,
    };

    try {
      const response = await fetch('/api/orders/document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const orderId = data.order?.id || data.order?._id || data._id;
        setOrderPlaced(true);
        toast.success('Notes Printing order placed successfully!');
        setTimeout(() => {
          navigate(orderId ? `/order/studio/${orderId}` : '/profile');
        }, 1200);
      } else {
        toast.error(data.message || 'Order placement failed');
      }
    } catch (error: any) {
      console.error('Error placing order:', error);
      toast.error(error.message || 'Error placing order');
    } finally {
      setUploading(false);
    }
  };

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    calculatePages(newFiles);
  };

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button className="back-button" onClick={() => navigate('/studio/document')}>
          ← Back to Document Services
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">📝</span>
          </div>
          <div>
            <h1 className="service-detail-title">Notes Printing</h1>
            <p className="service-detail-description">
              Upload your notes and assignments for professional printing
            </p>
          </div>
        </div>
      </div>

      {orderPlaced ? (
        <div className="success-message">
          <h2>🎉 Order Placed Successfully!</h2>
          <p>Redirecting to Document Services...</p>
        </div>
      ) : (
        <div className="notes-printing-container">
          <div className="upload-section">
            <h3>Upload Files</h3>
            <div className="file-upload-area">
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                disabled={uploading}
                id="file-upload"
              />
              <label htmlFor="file-upload" className="upload-label">
                <span className="upload-icon">📁</span>
                <span>Click to upload or drag and drop</span>
                <span className="upload-hint">PDF, JPG, PNG (Max 10MB per file)</span>
              </label>
            </div>

            {files.length > 0 && (
              <div className="uploaded-files">
                <h4>Uploaded Files ({files.length})</h4>
                {files.map((file, index) => {
                  const fileDetail = uploadedFiles.find((f) => f.originalName === file.name);
                  return (
                    <div key={index} className="file-item">
                      <div className="file-info">
                        <span className="file-name">{file.name}</span>
                        <span className="file-size">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </span>
                        {fileDetail && (
                          <span className="file-pages">
                            {fileDetail.pages} page{fileDetail.pages !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <button className="remove-file-btn" onClick={() => removeFile(index)}>
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="options-section">
            <h3>Print Options</h3>
            <div className="print-type-options">
              <label className="radio-option">
                <input
                  type="radio"
                  value="bw"
                  checked={printType === 'bw'}
                  onChange={() => handlePrintTypeChange('bw')}
                />
                <span className="radio-custom"></span>
                <div className="option-details">
                  <strong>Black & White</strong>
                  <span>₹1 per page</span>
                </div>
              </label>
              <label className="radio-option">
                <input
                  type="radio"
                  value="color"
                  checked={printType === 'color'}
                  onChange={() => handlePrintTypeChange('color')}
                />
                <span className="radio-custom"></span>
                <div className="option-details">
                  <strong>Color Printing</strong>
                  <span>₹3 per page</span>
                </div>
              </label>
            </div>
          </div>

          <div className="price-section">
            <div className="price-display">
              <div className="price-item">
                <span>Total Pages:</span>
                <strong>{totalPages}</strong>
              </div>
              <div className="price-item total">
                <span>Total Price:</span>
                <strong>₹{totalPrice}</strong>
              </div>
            </div>
            {addedToCart && (
              <div
                style={{
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid #10b981',
                  color: '#6ee7b7',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  marginBottom: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <span>✓ Notes Printing added to your Cart ({totalPages} pages · ₹{totalPrice})</span>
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
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                style={{ background: '#3f3f46', flex: 1 }}
                onClick={() => {
                  dispatch(
                    addToCart({
                      productId: `studio-notes-${Date.now()}`,
                      itemType: 'studio',
                      name: `Notes Printing (${printType.toUpperCase()})`,
                      price: totalPrice,
                      qty: 1,
                      imageUrl: '/StudioNestLogo.png',
                      detailsText: `${totalPages} page(s) · ${printType === 'bw' ? 'B&W' : 'Color'} · ${files.length} file(s)`,
                      studioPayload: {
                        serviceType: 'notes-printing',
                        printType,
                        totalPages,
                        totalPrice,
                        files: uploadedFiles,
                      },
                    })
                  );
                  setAddedToCart(true);
                  toast.success('Notes Printing added to Cart!', {
                    description: `${totalPages} pages (${printType === 'bw' ? 'B&W' : 'Color'}) — ₹${totalPrice}`,
                    action: {
                      label: 'View Cart',
                      onClick: () => navigate('/cart'),
                    },
                  });
                }}
                disabled={uploading || files.length === 0 || totalPages === 0}
              >
                🛒 Add to Cart
              </button>
              <button
                className="order-btn"
                style={{ flex: 1 }}
                onClick={handleOrderNow}
                disabled={uploading || files.length === 0 || totalPages === 0}
              >
                {uploading ? 'Processing...' : '⚡ Order Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotesPrinting;
