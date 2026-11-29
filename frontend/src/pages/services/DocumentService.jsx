import React from 'react';
import { useNavigate } from 'react-router-dom';
import { servicesData } from '../../data/servicesData';
import '../../styles/studio.css';

const DocumentService = () => {
  const navigate = useNavigate();
  const documentService = servicesData.find(service => service.id === 'document');

  const handleSubServiceClick = (subService) => {
    const routes = {
      'notes-printing': '/studio/document/notes-printing',
      'photocopy': '/studio/document/photocopy',
      'photo-printing': '/studio/document/photo-printing'
    };
    
    const route = routes[subService.id];
    if (route) {
      navigate(route);
    }
    console.log(`Clicked on ${subService.title}`);
  };

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button 
          className="back-button"
          onClick={() => navigate('/studio')}
        >
          ← Back to Studio
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">{documentService.icon}</span>
          </div>
          <div>
            <h1 className="service-detail-title">{documentService.title}</h1>
            <p className="service-detail-description">{documentService.description}</p>
          </div>
        </div>
      </div>

      <div className="subservices-grid">
        {documentService.subServices.map((subService) => (
          <div 
            key={subService.id}
            className="subservice-card"
            onClick={() => handleSubServiceClick(subService)}
          >
            <div className="subservice-icon">
              <span className="icon-emoji">{subService.icon}</span>
            </div>
            <div className="subservice-content">
              <h3 className="subservice-title">{subService.title}</h3>
              <p className="subservice-description">{subService.description}</p>
              <div className="subservice-features">
                {subService.features.map((feature, index) => (
                  <span key={index} className="feature-tag">
                    {feature}
                  </span>
                ))}
              </div>
              <button 
                className="subservice-action-btn"
                onClick={(e) => {
                  e.stopPropagation(); // Prevent parent div click
                  handleSubServiceClick(subService);
                }}
              >
                Get Started →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DocumentService;
