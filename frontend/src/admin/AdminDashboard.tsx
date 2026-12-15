import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AdminStats } from '../types/domain.types';

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }

    const fetchStats = async () => {
      try {
        const res = await fetch('/api/analytics', {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        const data = await res.json();
        if (res.ok) {
          setStats(data);
        } else {
          if (res.status === 401) navigate('/login');
          setStats({ totalOrders: 0, totalProducts: 0, totalUsers: 0, totalRevenue: 0 });
        }
      } catch (error) {
        console.error('Error fetching analytics stats:', error);
      }
    };
    fetchStats();
  }, [user, navigate]);

  const cardStyle: React.CSSProperties = {
    padding: '22px',
    background: '#18181b',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '12px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: '8px',
  };

  const numberStyle: React.CSSProperties = {
    fontSize: '2.1rem',
    fontWeight: '700',
    color: '#f97316',
  };

  const totalRev = Math.max(1, stats?.totalRevenue || 0);
  const shopPct = Math.round(((stats?.shopRevenue || 0) / totalRev) * 100);
  const studioPct = Math.round(((stats?.studioRevenue || 0) / totalRev) * 100);
  const albumPct = Math.max(0, 100 - shopPct - studioPct);

  return (
    <div style={{ padding: '24px', maxWidth: '1240px', margin: '0 auto', color: '#fafafa' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '26px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img
            src="/StudioNestLogo.png"
            alt="Logo"
            style={{
              height: '44px',
              width: '44px',
              borderRadius: '10px',
              objectFit: 'cover',
              filter: 'drop-shadow(0 0px 10px rgba(249, 115, 22, 0.35))',
            }}
          />
          <div>
            <h2 style={{ margin: 0, color: '#fff' }}>StudioNest Executive Admin Dashboard</h2>
            <p style={{ color: '#a1a1aa', margin: '4px 0 0', fontSize: '0.95rem' }}>
              Welcome back, <span style={{ color: '#f97316', fontWeight: 600 }}>{user?.name}</span> — Real-time PostgreSQL Store & Studio Insights
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => navigate('/admin/add-product')}>
            + Add Product
          </button>
          <button className="btn" onClick={() => navigate('/admin/products')} style={{ background: '#27272a' }}>
            📦 Products
          </button>
          <button className="btn" onClick={() => navigate('/admin/orders')} style={{ background: '#27272a' }}>
            🚚 All Orders
          </button>
          <button className="btn" onClick={() => navigate('/admin/users')} style={{ background: '#27272a' }}>
            👥 Customers
          </button>
        </div>
      </div>

      {!stats ? (
        <div style={{ textAlign: 'center', margin: '60px 0', color: '#f97316' }}>
          Loading live metrics from PostgreSQL...
        </div>
      ) : (
        <>
          {/* 6 KPI Summary Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '18px',
              marginBottom: '28px',
            }}
          >
            <div style={cardStyle}>
              <span style={{ color: '#a1a1aa', fontSize: '0.88rem' }}>Total Revenue (All Channels)</span>
              <div style={numberStyle}>₹{stats.totalRevenue.toFixed(2)}</div>
              <span style={{ color: '#10b981', fontSize: '0.8rem' }}>
                Shop ₹{(stats.shopRevenue || 0).toFixed(0)} · Studio ₹{(stats.studioRevenue || 0).toFixed(0)} · Albums ₹{(stats.albumRevenue || 0).toFixed(0)}
              </span>
            </div>

            <div style={cardStyle}>
              <span style={{ color: '#a1a1aa', fontSize: '0.88rem' }}>Total Orders</span>
              <div style={numberStyle}>{stats.totalOrders}</div>
              <span style={{ color: '#a1a1aa', fontSize: '0.8rem' }}>
                {stats.totalShopOrders || 0} Shop · {stats.totalStudioOrders || 0} Studio · {stats.totalAlbumOrders || 0} Albums
              </span>
            </div>

            <div style={cardStyle}>
              <span style={{ color: '#a1a1aa', fontSize: '0.88rem' }}>Pending / Active Fulfillment</span>
              <div style={{ ...numberStyle, color: '#fbbf24' }}>
                {(stats.statusCounts?.pending || 0) + (stats.statusCounts?.processing || 0)}
              </div>
              <span style={{ color: '#a1a1aa', fontSize: '0.8rem' }}>
                {stats.statusCounts?.pending || 0} Pending · {stats.statusCounts?.processing || 0} Processing
              </span>
            </div>

            <div style={cardStyle}>
              <span style={{ color: '#a1a1aa', fontSize: '0.88rem' }}>Registered Customers</span>
              <div style={numberStyle}>{stats.totalUsers}</div>
              <span style={{ color: '#10b981', fontSize: '0.8rem' }}>
                ✓ {stats.verifiedUsers || 0} Verified Accounts
              </span>
            </div>

            <div style={cardStyle}>
              <span style={{ color: '#a1a1aa', fontSize: '0.88rem' }}>Catalog Products</span>
              <div style={numberStyle}>{stats.totalProducts}</div>
              <span style={{ color: (stats.lowStockCount || 0) > 0 ? '#ef4444' : '#10b981', fontSize: '0.8rem' }}>
                {(stats.lowStockCount || 0) > 0 ? `⚠ ${stats.lowStockCount} Low Stock Items` : '✓ All Inventory Healthy'}
              </span>
            </div>
          </div>

          {/* Revenue Split & Order Status Analytics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '28px' }}>
            <div style={cardStyle}>
              <h3 style={{ margin: '0 0 12px', color: '#f97316', fontSize: '1.1rem' }}>Revenue Stream Split</h3>
              <div style={{ height: '14px', borderRadius: '8px', overflow: 'hidden', display: 'flex', background: '#27272a', marginBottom: '12px' }}>
                <div style={{ width: `${shopPct}%`, background: '#f97316' }} title={`Shop ${shopPct}%`} />
                <div style={{ width: `${studioPct}%`, background: '#3b82f6' }} title={`Studio ${studioPct}%`} />
                <div style={{ width: `${albumPct}%`, background: '#a855f7' }} title={`Albums ${albumPct}%`} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: '#d4d4d8', flexWrap: 'wrap', gap: '8px' }}>
                <span>🟠 Shop: ₹{(stats.shopRevenue || 0).toFixed(2)} ({shopPct}%)</span>
                <span>🔵 Studio: ₹{(stats.studioRevenue || 0).toFixed(2)} ({studioPct}%)</span>
                <span>🟣 Albums: ₹{(stats.albumRevenue || 0).toFixed(2)} ({albumPct}%)</span>
              </div>
            </div>

            <div style={cardStyle}>
              <h3 style={{ margin: '0 0 12px', color: '#f97316', fontSize: '1.1rem' }}>Fulfillment Status Breakdown</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', textAlign: 'center' }}>
                {[
                  { label: 'Pending', count: stats.statusCounts?.pending || 0, color: '#f59e0b' },
                  { label: 'Processing', count: stats.statusCounts?.processing || 0, color: '#3b82f6' },
                  { label: 'Shipped', count: stats.statusCounts?.shipped || 0, color: '#60a5fa' },
                  { label: 'Delivered', count: stats.statusCounts?.delivered || 0, color: '#10b981' },
                  { label: 'Completed', count: stats.statusCounts?.completed || 0, color: '#34d399' },
                  { label: 'Cancelled', count: stats.statusCounts?.cancelled || 0, color: '#ef4444' },
                ].map((s) => (
                  <div key={s.label} style={{ background: '#09090b', padding: '10px', borderRadius: '8px', border: '1px solid #27272a' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: s.color }}>{s.count}</div>
                    <div style={{ fontSize: '0.78rem', color: '#a1a1aa' }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Unified Orders + Low Stock Inventory */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
            <div style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h3 style={{ margin: 0, color: '#f97316', fontSize: '1.1rem' }}>Recent Orders (All Channels)</h3>
                <Link to="/admin/orders" style={{ color: '#f97316', fontSize: '0.85rem' }}>View All →</Link>
              </div>
              {!stats.recentOrders || stats.recentOrders.length === 0 ? (
                <p style={{ color: '#a1a1aa' }}>No orders placed yet.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #27272a', color: '#a1a1aa', textAlign: 'left' }}>
                        <th style={{ padding: '8px 6px' }}>Channel</th>
                        <th style={{ padding: '8px 6px' }}>Customer</th>
                        <th style={{ padding: '8px 6px' }}>Amount</th>
                        <th style={{ padding: '8px 6px' }}>Status</th>
                        <th style={{ padding: '8px 6px' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentOrders.map((ord) => (
                        <tr key={`${ord.type}-${ord.id}`} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '8px 6px', textTransform: 'uppercase', fontSize: '0.75rem', color: '#f97316' }}>{ord.type}</td>
                          <td style={{ padding: '8px 6px' }}>{ord.customerName}</td>
                          <td style={{ padding: '8px 6px', color: '#10b981' }}>₹{ord.totalAmount.toFixed(2)}</td>
                          <td style={{ padding: '8px 6px', textTransform: 'capitalize' }}>{ord.status}</td>
                          <td style={{ padding: '8px 6px' }}>
                            <Link to={`/invoice/${ord.type}/${ord.id}`} style={{ color: '#60a5fa' }}>Invoice</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h3 style={{ margin: 0, color: '#f97316', fontSize: '1.1rem' }}>Low Stock Inventory Alerts (≤ 5)</h3>
                <Link to="/admin/products" style={{ color: '#f97316', fontSize: '0.85rem' }}>Manage Stock →</Link>
              </div>
              {!stats.lowStockProducts || stats.lowStockProducts.length === 0 ? (
                <p style={{ color: '#10b981' }}>✓ All products have sufficient stock!</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #27272a', color: '#a1a1aa', textAlign: 'left' }}>
                        <th style={{ padding: '8px 6px' }}>Product</th>
                        <th style={{ padding: '8px 6px' }}>Stock</th>
                        <th style={{ padding: '8px 6px' }}>Price</th>
                        <th style={{ padding: '8px 6px' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.lowStockProducts.map((p) => (
                        <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '8px 6px' }}>{p.name}</td>
                          <td style={{ padding: '8px 6px', color: p.stock === 0 ? '#ef4444' : '#fbbf24', fontWeight: 'bold' }}>
                            {p.stock}
                          </td>
                          <td style={{ padding: '8px 6px' }}>₹{p.price.toFixed(2)}</td>
                          <td style={{ padding: '8px 6px' }}>
                            <Link to={`/admin/edit-product/${p.id}`} style={{ color: '#f97316' }}>Restock</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
