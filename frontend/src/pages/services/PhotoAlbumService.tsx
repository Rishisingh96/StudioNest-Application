import React from 'react';
import { useNavigate } from 'react-router-dom';
import { servicesData, SubService } from '../../data/servicesData';
import '../../styles/studio.css';

const PhotoAlbumService: React.FC = () => {
  const navigate = useNavigate();
  const photoService = servicesData.find((service) => service.id === 'photo-album');

  const handleSubServiceClick = (subService: SubService) => {
    const routes: Record<string, string> = {
      'album-creation': '/studio/photo-album/album-creation',
      'photo-printing': '/studio/document/photo-printing',
      'digital-restoration': '/studio/photo-album/digital-restoration',
    };

    const targetRoute = routes[subService.id] || '/studio/photo-album/album-creation';
    if (targetRoute) {
      navigate(targetRoute);
    }
  };

  if (!photoService) return null;

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button className="back-button" onClick={() => navigate('/studio')}>
          ← Back to Studio
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">{photoService.icon}</span>
          </div>
          <div>
            <h1 className="service-detail-title">{photoService.title}</h1>
            <p className="service-detail-description">{photoService.description}</p>
          </div>
        </div>
      </div>

      <div className="subservices-grid">
        {photoService.subServices.map((subService) => (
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
                  e.stopPropagation();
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

export default PhotoAlbumService;
