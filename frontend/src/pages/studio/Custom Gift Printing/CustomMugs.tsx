import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../../../styles/studio.css';

const CustomMugs: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button className="back-button" onClick={() => navigate('/studio/gift-printing')}>
          ← Back to Gift Printing
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">☕</span>
          </div>
          <div>
            <h1 className="service-detail-title">Custom Ceramic Mug Printing</h1>
            <p className="service-detail-description">
              Personalized coffee mugs with your favourite photos, quotes, and company logos.
            </p>
          </div>
        </div>
      </div>
      <div className="notes-printing-container" style={{ textAlign: 'center', padding: '50px 20px' }}>
        <h3 style={{ marginBottom: '15px' }}>Magic Mugs, White Ceramic & Travel Flasks</h3>
        <p style={{ color: '#a1a1aa', maxWidth: '500px', margin: '0 auto 25px auto' }}>
          Permanent sublimation printing guaranteed microwave and dishwasher safe. Custom gift box included!
        </p>
        <button onClick={() => navigate('/studio')} className="btn">
          Explore Other Services
        </button>
      </div>
    </div>
  );
};

export default CustomMugs;
