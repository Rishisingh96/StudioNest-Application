import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../../context/AuthContext';
import '../../../styles/studio.css';

const NotesPrinting = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [files, setFiles] = useState([]);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [printType, setPrintType] = useState('bw');
  const [totalPages, setTotalPages] = useState(0);
  const [totalPrice, setTotalPrice] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);

  const pricePerPage = {
    bw: 1,
    color: 3
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    console.log('Selected files:', selectedFiles);
    console.log('Number of files:', selectedFiles.length);
    setFiles(selectedFiles);
    calculatePages(selectedFiles);
  };

  const calculatePages = async (selectedFiles) => {
    if (selectedFiles.length === 0) {
      setTotalPages(0);
      setTotalPrice(0);
      return;
    }

    setUploading(true);
    const formData = new FormData();
    selectedFiles.forEach(file => {
      formData.append('files', file);
    });

    console.log('Sending FormData to backend...');
    console.log('FormData entries:', formData.getAll('files'));

    try {
      const response = await fetch('http://localhost:5000/api/upload/calculate-pages', {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      console.log('Backend response:', data);

      if (!response.ok) {
        throw new Error(data?.message || 'Failed to calculate pages');
      }

      console.log(`Total pages from backend: ${data.totalPages}`);
      setTotalPages(data.totalPages);
      setTotalPrice(data.totalPages * pricePerPage[printType]);
      setUploadedFiles(data.uploadedFiles || []);
    } catch (error) {
      console.error('Error calculating pages:', error);
      alert(error.message || 'Error processing files');
      setTotalPages(0);
      setTotalPrice(0);
      setUploadedFiles([]);
    } finally {
      setUploading(false);
    }
  };

  const handlePrintTypeChange = (type) => {
    setPrintType(type);
    setTotalPrice(totalPages * pricePerPage[type]);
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

    setUploading(true);
    const payload = {
      serviceType: 'notes-printing',
      printType,
      totalPages,
      totalPrice,
      files: uploadedFiles
    };

    try {
      const response = await fetch('http://localhost:5000/api/orders/document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify(payload)
      });
      const text = await response.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch (parseError) {
        data = { message: 'Server returned invalid response format' };
      }
      if (response.ok) {
        setOrderPlaced(true);
        setTimeout(() => {
          navigate('/studio/document');
        }, 2000);
      } else {
        alert(data.message || 'Order placement failed');
      }
    } catch (error) {
      console.error('Error placing order:', error);
      alert(error.message || 'Error placing order');
    } finally {
      setUploading(false);
    }
  };

  const removeFile = (index) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    calculatePages(newFiles);
  };

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button 
          className="back-button"
          onClick={() => navigate('/studio/document')}
        >
          ← Back to Document Services
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">📝</span>
          </div>
          <div>
            <h1 className="service-detail-title">Notes Printing</h1>
            <p className="service-detail-description">Upload your notes and assignments for professional printing</p>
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
                  const fileDetail = uploadedFiles.find(f => f.originalName === file.name);
                  return (
                    <div key={index} className="file-item">
                      <div className="file-info">
                        <span className="file-name">{file.name}</span>
                        <span className="file-size">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                        {fileDetail && (
                          <span className="file-pages">
                            {fileDetail.pages} page{fileDetail.pages !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <button 
                        className="remove-file-btn"
                        onClick={() => removeFile(index)}
                      >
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
                  onChange={(e) => handlePrintTypeChange(e.target.value)}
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
                  onChange={(e) => handlePrintTypeChange(e.target.value)}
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
            <button
              className="order-btn"
              onClick={handleOrderNow}
              disabled={uploading || files.length === 0 || totalPages === 0}
            >
              {uploading ? 'Processing...' : 'Order Now'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotesPrinting;
