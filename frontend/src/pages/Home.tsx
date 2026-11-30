import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import Chatbot from '../components/Chatbot';
import { Product } from '../types/domain.types';
import '../styles/product.css';

const Home: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        if (res.ok) {
          const data: Product[] = await res.json();
          setProducts(data.slice(0, 4));
        }
      } catch (error) {
        console.error('Error fetching featured products:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  return (
    <div className="home-container">
      <div className="hero-banner">
        <h1>Welcome to StudioNest</h1>
        <p>
          Your one-stop studio for printing, photo albums, documents, event
          prints & custom gifts.
        </p>
        <div className="hero-actions">
          <Link to="/studio" className="btn">
            Explore Studio Services
          </Link>
          <Link to="/shop" className="btn btn-secondary">
            Shop Products
          </Link>
        </div>
      </div>
      <h2>Featured Products</h2>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
      <Chatbot />
    </div>
  );
};

export default Home;
