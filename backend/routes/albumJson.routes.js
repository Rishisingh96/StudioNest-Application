const express = require('express');
const { 
  createAlbumOrderWithJsonImages, 
  calculatePriceWithJson 
} = require('../controllers/albumJsonUpload.controller');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

// Calculate price with JSON input (public)
router.post('/calculate-json', calculatePriceWithJson);

// Create album order with JSON images (protected)
router.post('/create-json', protect, createAlbumOrderWithJsonImages);

module.exports = router;
