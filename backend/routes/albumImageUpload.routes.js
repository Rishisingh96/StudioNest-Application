const express = require('express');
const { 
  uploadAlbumImagesMiddleware, 
  uploadAlbumImages, 
  deleteAlbumImage, 
  getAlbumImages 
} = require('../controllers/albumImageUpload.controller');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

// Upload album images (protected route)
router.post('/upload', protect, uploadAlbumImagesMiddleware, uploadAlbumImages);

// Get uploaded album images (protected route)
router.get('/', protect, getAlbumImages);

// Delete album image (protected route)
router.delete('/:filename', protect, deleteAlbumImage);

module.exports = router;
