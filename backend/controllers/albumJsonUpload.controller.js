const AlbumOrder = require('../models/AlbumOrder');
const Album = require('../models/Album');
const { calculateSheetsAndPrice } = require('../utils/calculateAlbum');

// Create album order with JSON images (no file upload required)
const createAlbumOrderWithJsonImages = async (req, res) => {
  try {
    const { albumId, images, totalImages } = req.body;
    
    if (!albumId || !images || images.length === 0) {
      return res.status(400).json({ 
        message: 'Album ID and images array are required',
        success: false 
      });
    }

    // Get album details
    const album = await Album.findById(albumId);
    if (!album) {
      return res.status(404).json({ 
        message: 'Album not found',
        success: false 
      });
    }

    const imageCount = totalImages || images.length;
    
    // Calculate sheets and price
    const calculation = calculateSheetsAndPrice({
      totalImages: imageCount,
      imagesPerSheet: album.imagesPerSheet,
      pricePerSheet: album.pricePerSheet
    });

    // Create album order
    const albumOrder = await AlbumOrder.create({
      albumId,
      images: images, // Store image URLs/paths directly
      totalImages: imageCount,
      sheets: calculation.sheets,
      pricePerSheet: calculation.pricePerSheet,
      totalPrice: calculation.totalPrice
    });

    // Populate album details
    const populatedOrder = await AlbumOrder.findById(albumOrder._id).populate('albumId');

    res.status(201).json({
      message: 'Album order created successfully with JSON images',
      success: true,
      data: populatedOrder
    });

  } catch (error) {
    console.error('Error creating album order with JSON images:', error);
    res.status(500).json({ 
      message: 'Error creating album order',
      success: false,
      error: error.message 
    });
  }
};

// Calculate price with JSON input
const calculatePriceWithJson = async (req, res) => {
  try {
    const { albumId, totalImages, images } = req.body;
    
    if (!albumId) {
      return res.status(400).json({ 
        message: 'Album ID is required',
        success: false 
      });
    }

    const imageCount = totalImages || (images ? images.length : 0);

    const album = await Album.findById(albumId);
    if (!album) {
      return res.status(404).json({ 
        message: 'Album not found',
        success: false 
      });
    }

    const calculation = calculateSheetsAndPrice({
      totalImages: imageCount,
      imagesPerSheet: album.imagesPerSheet,
      pricePerSheet: album.pricePerSheet
    });

    res.json({
      success: true,
      data: {
        albumName: album.name,
        albumType: album.type,
        totalImages: imageCount,
        imagesPerSheet: album.imagesPerSheet,
        sheets: calculation.sheets,
        pricePerSheet: calculation.pricePerSheet,
        totalPrice: calculation.totalPrice,
        isRecommended: album.isRecommended
      }
    });

  } catch (error) {
    console.error('Error calculating price with JSON:', error);
    res.status(500).json({ 
      message: 'Error calculating price',
      success: false,
      error: error.message 
    });
  }
};

module.exports = {
  createAlbumOrderWithJsonImages,
  calculatePriceWithJson
};
