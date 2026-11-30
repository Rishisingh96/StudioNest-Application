import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Product } from '../types/domain.types';

const AdminProducts: React.FC = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error fetching admin products:', error);
      }
    };
    fetchProducts();
  }, []);

  const handleDelete = async (id: string) => {
    if (!user) return;
    if (window.confirm('Are you strictly sure you want to delete this product?')) {
      try {
        const res = await fetch(`/api/products/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${user.token}` },
        });
        if (res.ok) {
          setProducts((prev) => prev.filter((p) => p._id !== id));
        }
      } catch (error) {
        console.error('Error deleting product:', error);
      }
    }
  };

  const containerStyle: React.CSSProperties = {
    maxWidth: '1200px',
    margin: '40px auto',
    padding: '30px',
    background: '#18181b',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.05)',
    color: '#fafafa',
  };
  const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse' };
  const rowStyle: React.CSSProperties = { borderBottom: '1px solid rgba(255,255,255,0.1)' };
  const thStyle: React.CSSProperties = {
    padding: '15px',
    textAlign: 'left',
    color: '#a1a1aa',
    fontSize: '0.9rem',
  };
  const tdStyle: React.CSSProperties = { padding: '15px', textAlign: 'left' };
  const editBtn: React.CSSProperties = {
    background: '#3b82f6',
    color: '#fff',
    padding: '6px 12px',
    borderRadius: '4px',
    marginRight: '10px',
    textDecoration: 'none',
  };
  const deleteBtn: React.CSSProperties = {
    background: '#ef4444',
    color: '#fff',
    padding: '6px 12px',
    borderRadius: '4px',
    border: 'none',
    cursor: 'pointer',
  };

  return (
    <div style={containerStyle}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
        }}
      >
        <h2 style={{ color: '#f97316' }}>Manage Products</h2>
        <Link to="/admin/add-product" className="btn">
          + Add Product
        </Link>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={tableStyle}>
          <thead>
            <tr style={rowStyle}>
              <th style={thStyle}>ID</th>
              <th style={thStyle}>NAME</th>
              <th style={thStyle}>PRICE</th>
              <th style={thStyle}>CATEGORY</th>
              <th style={thStyle}>STOCK</th>
              <th style={thStyle}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product._id} style={rowStyle}>
                <td style={tdStyle}>{product._id.substring(0, 8)}...</td>
                <td style={tdStyle}>{product.name}</td>
                <td style={tdStyle}>₹{product.price.toFixed(2)}</td>
                <td style={tdStyle}>{product.category}</td>
                <td style={tdStyle}>{product.stock}</td>
                <td style={tdStyle}>
                  <Link to={`/admin/edit-product/${product._id}`} style={editBtn}>
                    Edit
                  </Link>
                  <button onClick={() => handleDelete(product._id)} style={deleteBtn}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminProducts;
