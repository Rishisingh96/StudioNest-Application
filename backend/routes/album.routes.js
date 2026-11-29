const express = require('express');
const { calculatePrice, getAlbums, createAlbum, getAlbumById, updateAlbum, deleteAlbum } = require('../controllers/album.controller');
const { protect, admin } = require('../middleware/authMiddleware');
const router = express.Router();

// Public routes
router.get('/', getAlbums);
router.get('/:id', getAlbumById);
router.post('/calculate', calculatePrice);

// Admin routes
router.post('/', protect, admin, createAlbum);
router.put('/:id', protect, admin, updateAlbum);
router.delete('/:id', protect, admin, deleteAlbum);

module.exports = router;
