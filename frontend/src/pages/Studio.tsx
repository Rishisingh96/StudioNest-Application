import React from 'react';
import { useNavigate } from 'react-router-dom';
import { servicesData } from '../data/servicesData';
import '../styles/studio.css';

const Studio: React.FC = () => {
  const navigate = useNavigate();

  const handleServiceClick = (route: string) => {
    navigate(route);
  };

  return (
    <div className="studio-container">
      <div className="studio-header">
        <h1 className="studio-title">Service Studio</h1>
        <p className="studio-subtitle">
          Choose from our wide range of professional services
        </p>
      </div>

      {/* Service Cards Grid */}
      <div className="services-grid">
        {servicesData.map((service) => (
          <div
            key={service.id}
            className="service-card"
            onClick={() => handleServiceClick(service.route)}
            style={{ '--service-color': service.color } as React.CSSProperties}
          >
            {service.image ? (
              <div className="service-image">
                <img
                  src={service.image}
                  alt={service.title}
                  onError={(e) => {
                    const target = e.currentTarget;
                    target.style.display = 'none';
                    const parent = target.parentElement;
                    const emoji = parent?.querySelector('.icon-emoji') as HTMLElement;
                    if (emoji) emoji.style.display = 'block';
                  }}
                />
                <span className="icon-emoji" style={{ display: 'none' }}>
                  {service.icon}
                </span>
              </div>
            ) : (
              <div className="service-icon">
                <span className="icon-emoji">{service.icon}</span>
              </div>
            )}
            <div className="service-content">
              <h3 className="service-title">{service.title}</h3>
              <p className="service-description">{service.description}</p>
              <div className="service-arrow">
                <span>→</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Studio;
