import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../../../styles/studio.css';

const TShirtPrinting: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button className="back-button" onClick={() => navigate('/studio/gift-printing')}>
          ← Back to Gift Printing
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">👕</span>
          </div>
          <div>
            <h1 className="service-detail-title">Custom T-Shirt & Apparel Printing</h1>
            <p className="service-detail-description">
              Direct-to-garment (DTG), vinyl, and screen printing on 100% bio-wash cotton tees.
            </p>
          </div>
        </div>
      </div>
      <div className="notes-printing-container" style={{ textAlign: 'center', padding: '50px 20px' }}>
        <h3 style={{ marginBottom: '15px' }}>Custom Tees for Teams & Gifts</h3>
        <p style={{ color: '#a1a1aa', maxWidth: '500px', margin: '0 auto 25px auto' }}>
          Available in sizes XS to 3XL across 12 vibrant colors. Upload your artwork or collaborate with our in-house designer.
        </p>
        <button onClick={() => navigate('/studio')} className="btn">
          Explore Other Services
        </button>
      </div>
    </div>
  );
};

export default TShirtPrinting;
