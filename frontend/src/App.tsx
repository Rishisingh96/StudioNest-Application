import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { ProtectedRoute, AdminRoute } from './components/RouteGuards';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyAccount from './pages/VerifyAccount';
import ForgotPassword from './pages/ForgotPassword';
import Profile from './pages/Profile';
import OrderSuccess from './pages/OrderSuccess';
import OrderDetailPage from './pages/OrderDetailPage';
import TaxInvoicePage from './pages/TaxInvoicePage';
import About from './pages/About';
import Disclaimer from './pages/Disclaimer';
import ReturnPolicy from './pages/ReturnPolicy';
import AdminDashboard from './admin/AdminDashboard';
import AddProduct from './admin/AddProduct';
import AdminProducts from './admin/AdminProducts';
import EditProduct from './admin/EditProduct';
import AdminOrders from './admin/AdminOrders';
import AdminUsers from './admin/AdminUsers';
import Studio from './pages/Studio';
import DocumentService from './pages/services/DocumentService';
import PhotoAlbumService from './pages/services/PhotoAlbumService';
import EventPrintingService from './pages/services/EventPrintingService';
import GiftPrintingService from './pages/services/GiftPrintingService';
import NotesPrinting from './pages/studio/document/NotesPrinting';
import Photocopy from './pages/studio/document/Photocopy';
import PhotoPrinting from './pages/studio/document/PhotoPrinting';
import AlbumCreation from './pages/studio/Photo and Album Service/AlbumCreation';
import DigitalRestoration from './pages/studio/Photo and Album Service/DigitalRestoration';
import BannerPoster from './pages/studio/Custom Design and Event Printing/BannerPoster';
import EventMaterials from './pages/studio/Custom Design and Event Printing/EventMaterials';
import InvitationCard from './pages/studio/Custom Design and Event Printing/InvitationCard';
import CustomMugs from './pages/studio/Custom Gift Printing/CustomMugs';
import TShirtPrinting from './pages/studio/Custom Gift Printing/TShirtPrinting';

const App: React.FC = () => {
  return (
    <Router>
      <Toaster position="top-right" richColors closeButton theme="dark" />
      <Navbar />
      <div className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <Checkout />
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-account" element={<VerifyAccount />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ordersuccess"
            element={
              <ProtectedRoute>
                <OrderSuccess />
              </ProtectedRoute>
            }
          />
          <Route
            path="/order/:type/:id"
            element={
              <ProtectedRoute>
                <OrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/invoice/:type/:id"
            element={
              <ProtectedRoute>
                <TaxInvoicePage />
              </ProtectedRoute>
            }
          />
          <Route path="/about" element={<About />} />
          <Route path="/disclaimer" element={<Disclaimer />} />
          <Route path="/return" element={<ReturnPolicy />} />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/add-product"
            element={
              <AdminRoute>
                <AddProduct />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/products"
            element={
              <AdminRoute>
                <AdminProducts />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/edit-product/:id"
            element={
              <AdminRoute>
                <EditProduct />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <AdminRoute>
                <AdminOrders />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <AdminRoute>
                <AdminUsers />
              </AdminRoute>
            }
          />
          <Route path="/studio" element={<Studio />} />
          <Route path="/studio/document" element={<DocumentService />} />
          <Route path="/studio/document/notes-printing" element={<NotesPrinting />} />
          <Route path="/studio/document/photocopy" element={<Photocopy />} />
          <Route path="/studio/document/photo-printing" element={<PhotoPrinting />} />
          <Route path="/studio/photo-album" element={<PhotoAlbumService />} />
          <Route path="/studio/photo-album/album-creation" element={<AlbumCreation />} />
          <Route path="/studio/photo-album/digital-restoration" element={<DigitalRestoration />} />
          <Route path="/studio/event-printing" element={<EventPrintingService />} />
          <Route path="/studio/event-printing/banners-posters" element={<BannerPoster />} />
          <Route path="/studio/event-printing/event-materials" element={<EventMaterials />} />
          <Route path="/studio/event-printing/invitation-cards" element={<InvitationCard />} />
          <Route path="/studio/gift-printing" element={<GiftPrintingService />} />
          <Route path="/studio/gift-printing/custom-mugs" element={<CustomMugs />} />
          <Route path="/studio/gift-printing/tshirt-printing" element={<TShirtPrinting />} />
        </Routes>
      </div>
      <Footer />
    </Router>
  );
};

export default App;
