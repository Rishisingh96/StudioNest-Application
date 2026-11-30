import React from 'react';
import { useNavigate } from 'react-router-dom';
import { servicesData, SubService } from '../../data/servicesData';
import '../../styles/studio.css';

const EventPrintingService: React.FC = () => {
  const navigate = useNavigate();
  const eventService = servicesData.find((service) => service.id === 'event-printing');

  const handleSubServiceClick = (subService: SubService) => {
    const routes: Record<string, string> = {
      'invitation-cards': '/studio/event-printing/invitation-cards',
      'banners-posters': '/studio/event-printing/banners-posters',
      'event-materials': '/studio/event-printing/event-materials',
    };

    const target = routes[subService.id];
    if (target) {
      navigate(target);
    }
  };

  if (!eventService) return null;

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button className="back-button" onClick={() => navigate('/studio')}>
          ← Back to Studio
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">{eventService.icon}</span>
          </div>
          <div>
            <h1 className="service-detail-title">{eventService.title}</h1>
            <p className="service-detail-description">{eventService.description}</p>
          </div>
        </div>
      </div>

      <div className="subservices-grid">
        {eventService.subServices.map((subService) => (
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

export default EventPrintingService;
