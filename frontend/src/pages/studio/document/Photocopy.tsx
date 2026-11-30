import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import '../../../styles/studio.css';

interface NormalizedFile {
  originalName: string;
  pages: number;
  size?: number;
  mimetype?: string;
}

const Photocopy: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [files, setFiles] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<NormalizedFile[]>([]);
  const [quantity, setQuantity] = useState<number>(1);
  const [printType, setPrintType] = useState<'bw' | 'color'>('bw');
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalPrice, setTotalPrice] = useState<number>(0);
  const [orderPlaced, setOrderPlaced] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);

  const pricePerPage = {
    bw: 1,
    color: 3,
  };

  const normalizeUploadedFiles = (
    rawUploadedFiles: any[] = [],
    selectedFiles: File[] = []
  ): NormalizedFile[] => {
    const normalized = rawUploadedFiles.map((item) => {
      const pages = Number(item?.pages ?? item?.pageCount ?? item?.totalPages ?? 0);
      return {
        ...item,
        originalName: item?.originalName || '',
        pages: Number.isFinite(pages) && pages > 0 ? pages : 0,
      };
    });

    if (normalized.length === selectedFiles.length) {
      return normalized.map((item, index) => ({
        ...item,
        originalName: item.originalName || selectedFiles[index]?.name || `file-${index + 1}`,
      }));
    }

    return normalized;
  };

  const recalculateTotal = (pages: number, qty: number, type: 'bw' | 'color') => {
    const safePages = Math.max(0, Number(pages) || 0);
    const safeQty = Math.max(1, Number(qty) || 1);
    setTotalPrice(safePages * safeQty * pricePerPage[type]);
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const qty = Math.max(1, parseInt(e.target.value, 10) || 1);
    setQuantity(qty);
    recalculateTotal(totalPages, qty, printType);
  };

  const calculatePages = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) {
      setTotalPages(0);
      setTotalPrice(0);
      setUploadedFiles([]);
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

      const normalizedFiles = normalizeUploadedFiles(data.uploadedFiles || [], selectedFiles);
      const derivedTotalPages = normalizedFiles.reduce((sum, file) => sum + file.pages, 0);
      const apiTotalPages = Number(data.totalPages);
      const nextTotalPages =
        Number.isFinite(apiTotalPages) && apiTotalPages > 0 ? apiTotalPages : derivedTotalPages;

      setTotalPages(nextTotalPages);
      setUploadedFiles(normalizedFiles);
      recalculateTotal(nextTotalPages, quantity, printType);
    } catch (error: any) {
      console.error('Error calculating pages:', error);
      alert(error.message || 'Error processing files');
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

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    calculatePages(newFiles);
  };

  const handlePrintTypeChange = (type: 'bw' | 'color') => {
    setPrintType(type);
    recalculateTotal(totalPages, quantity, type);
  };

  const handleOrderNow = async () => {
    if (!user) {
      alert('Please login to place an order');
      navigate('/login');
      return;
    }

    if (files.length === 0) {
      alert('Please upload files first');
      return;
    }

    if (quantity < 1 || totalPages < 1) {
      alert('Please provide valid quantity and files');
      return;
    }

    setUploading(true);
    const payload = {
      serviceType: 'photocopy',
      printType,
      quantity,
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
        setOrderPlaced(true);
        setTimeout(() => {
          navigate('/studio/document');
        }, 2000);
      } else {
        alert(data.message || 'Order placement failed');
      }
    } catch (error: any) {
      console.error('Error placing order:', error);
      alert(error.message || 'Error placing order');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button className="back-button" onClick={() => navigate('/studio/document')}>
          ← Back to Document Services
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">📋</span>
          </div>
          <div>
            <h1 className="service-detail-title">Photocopy</h1>
            <p className="service-detail-description">Upload your High-quality Photo</p>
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
                  const fileDetail =
                    uploadedFiles[index] ||
                    uploadedFiles.find((f) => f.originalName === file.name);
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

            <div className="print-type-options">
              <h4>Print Type</h4>
              <label className="input-label" style={{ marginBottom: '16px' }}>
                <span>Quantity (copies)</span>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={handleQuantityChange}
                  className="quantity-input"
                  disabled={uploading}
                />
              </label>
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
                  <span>₹1 per copy</span>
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
                  <span>₹3 per copy</span>
                </div>
              </label>
            </div>
          </div>

          <div className="price-section">
            <div className="price-display">
              <div className="price-item">
                <span>Quantity:</span>
                <strong>{quantity}</strong>
              </div>
              <div className="price-item">
                <span>Total Pages:</span>
                <strong>{totalPages}</strong>
              </div>
              <div className="price-item">
                <span>Price per Page:</span>
                <strong>₹{pricePerPage[printType]}</strong>
              </div>
              <div className="price-item total">
                <span>Total Price:</span>
                <strong>₹{totalPrice}</strong>
              </div>
            </div>
            <button
              className="order-btn"
              onClick={handleOrderNow}
              disabled={uploading || quantity < 1 || files.length === 0 || totalPages < 1}
            >
              {uploading ? 'Processing...' : 'Order Now'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Photocopy;
