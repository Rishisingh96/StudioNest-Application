const express = require('express');
const {
  createAlbumOrder,
  getAlbumOrders,
  getAlbumOrderById,
  updateAlbumOrder,
  deleteAlbumOrder,
  getAllAlbumOrders
} = require('../controllers/albumOrder.controller');
const { protect, admin } = require('../middleware/authMiddleware');
const router = express.Router();

// Protected routes
router.post('/', protect, createAlbumOrder);
router.get('/', protect, getAlbumOrders);
router.get('/:id', protect, getAlbumOrderById);
router.put('/:id', protect, updateAlbumOrder);
router.delete('/:id', protect, deleteAlbumOrder);

// Admin routes
router.get('/admin/all', protect, admin, getAllAlbumOrders);

module.exports = router;
