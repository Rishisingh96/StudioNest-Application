import React from 'react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  return (
    <footer
      style={{
        background: '#09090b',
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        padding: '40px 20px',
        marginTop: 'auto',
      }}
    >
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '20px',
        }}
      >
        <div>
          <h3 style={{ color: '#f97316', marginBottom: '10px' }}>StudioNest</h3>
          <p style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>
            Multi-Service Studio - Printing, Photo Albums, Documents & More.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '20px' }}>
          <Link to="/studio" style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>
            Studio Services
          </Link>
          <Link to="/shop" style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>
            Shop
          </Link>
          <Link to="/about" style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>
            About Us
          </Link>
          <Link to="/return" style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>
            Return Policy
          </Link>
          <Link to="/disclaimer" style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>
            Disclaimer
          </Link>
        </div>

        <div style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>
          &copy; {new Date().getFullYear()} StudioNest. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
