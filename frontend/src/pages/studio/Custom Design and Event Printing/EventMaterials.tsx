import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../../../styles/studio.css';

const EventMaterials: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button className="back-button" onClick={() => navigate('/studio/event-printing')}>
          ← Back to Event Printing
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">🎉</span>
          </div>
          <div>
            <h1 className="service-detail-title">Event Materials & Collateral</h1>
            <p className="service-detail-description">
              Programs, event badges, table tents, certificates, and presentation kits.
            </p>
          </div>
        </div>
      </div>
      <div className="notes-printing-container" style={{ textAlign: 'center', padding: '50px 20px' }}>
        <h3 style={{ marginBottom: '15px' }}>Bulk Event Printing Available</h3>
        <p style={{ color: '#a1a1aa', maxWidth: '500px', margin: '0 auto 25px auto' }}>
          We provide end-to-end event branding bundles. Contact our team to request custom templates and sample proofs.
        </p>
        <button onClick={() => navigate('/studio')} className="btn">
          Explore Other Services
        </button>
      </div>
    </div>
  );
};

export default EventMaterials;
