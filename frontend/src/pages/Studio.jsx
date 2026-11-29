import React from 'react';
import { useNavigate } from 'react-router-dom';
import { servicesData } from '../data/servicesData';
import '../styles/studio.css';

const Studio = () => {
  const navigate = useNavigate();

  const handleServiceClick = (route) => {
    navigate(route);
  };

  return (
    <div className="studio-container">
      <div className="studio-header">
        <h1 className="studio-title">Service Studio</h1>
        <p className="studio-subtitle">Choose from our wide range of professional services</p>
      </div>
      
      {/* Service Cards Grid */}
      <div className="services-grid">
        {servicesData.map((service) => (
          <div 
            key={service.id}
            className="service-card"
            onClick={() => handleServiceClick(service.route)}
            style={{ '--service-color': service.color }}
          >
            {service.image ? (
              <div className="service-image">
                <img 
                  src={service.image} 
                  alt={service.title}
                  onError={(e) => {
                    console.log(`Failed to load service image: ${service.image}`);
                    e.target.style.display = 'none';
                    e.target.parentElement.querySelector('.icon-emoji').style.display = 'block';
                  }}
                  onLoad={() => {
                    console.log(`Successfully loaded service image: ${service.image}`);
                  }}
                />
                <span className="icon-emoji" style={{ display: 'none' }}>{service.icon}</span>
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
