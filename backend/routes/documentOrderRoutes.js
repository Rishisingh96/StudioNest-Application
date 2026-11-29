const express = require('express');
const router = express.Router();
const { uploadMultiple } = require('../middleware/upload');
const { calculatePages } = require('../controllers/uploadController');
const { 
  createDocumentOrder, 
  getDocumentOrders, 
  getAllDocumentOrders,
  getDocumentOrder, 
  updateOrderStatus 
} = require('../controllers/documentOrderController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const { handleFileData } = require('../middleware/fileDataMiddleware');

// Upload files and calculate pages (no auth required for file processing)
router.post('/calculate-pages', uploadMultiple, calculatePages);

// Create document order (protected route)
router.post('/', protect, handleFileData, createDocumentOrder);

// Get all document orders for user (protected route)
router.get('/', protect, getDocumentOrders);

// Get all document orders for admin (protected route)
router.get('/admin', protect, admin, getAllDocumentOrders);

// Get single document order (protected route)
router.get('/:id', protect, getDocumentOrder);

// Update order status (admin only)
router.put('/:id/status', protect, admin, updateOrderStatus);

module.exports = router;
