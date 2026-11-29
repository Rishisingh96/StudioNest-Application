const AlbumOrder = require('../models/AlbumOrder');
const Album = require('../models/Album');
const { calculateSheetsAndPrice } = require('../utils/calculateAlbum');

// Create album order
const createAlbumOrder = async (req, res) => {
  try {
    const { albumId, images } = req.body;
    
    if (!albumId || !images || images.length === 0) {
      return res.status(400).json({ 
        message: 'Album ID and images are required',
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

    const totalImages = images.length;
    
    // Calculate sheets and price
    const calculation = calculateSheetsAndPrice({
      totalImages,
      imagesPerSheet: album.imagesPerSheet,
      pricePerSheet: album.pricePerSheet
    });

    // Create album order
    const albumOrder = await AlbumOrder.create({
      albumId,
      images,
      totalImages,
      sheets: calculation.sheets,
      pricePerSheet: calculation.pricePerSheet,
      totalPrice: calculation.totalPrice
    });

    // Populate album details
    const populatedOrder = await AlbumOrder.findById(albumOrder._id).populate('albumId');

    res.status(201).json({
      message: 'Album order created successfully',
      success: true,
      data: populatedOrder
    });

  } catch (error) {
    console.error('Error creating album order:', error);
    res.status(500).json({ 
      message: 'Error creating album order',
      success: false,
      error: error.message 
    });
  }
};

// Get all album orders for a user
const getAlbumOrders = async (req, res) => {
  try {
    const orders = await AlbumOrder.find({ userId: req.user._id })
      .populate('albumId')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: orders
    });
  } catch (error) {
    console.error('Error getting album orders:', error);
    res.status(500).json({ 
      message: 'Error getting album orders',
      success: false 
    });
  }
};

// Get single album order
const getAlbumOrderById = async (req, res) => {
  try {
    const order = await AlbumOrder.findById(req.params.id).populate('albumId');
    
    if (!order) {
      return res.status(404).json({ 
        message: 'Album order not found',
        success: false 
      });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Error getting album order:', error);
    res.status(500).json({ 
      message: 'Error getting album order',
      success: false 
    });
  }
};

// Update album order
const updateAlbumOrder = async (req, res) => {
  try {
    const { images } = req.body;
    const orderId = req.params.id;

    const order = await AlbumOrder.findById(orderId).populate('albumId');
    if (!order) {
      return res.status(404).json({ 
        message: 'Album order not found',
        success: false 
      });
    }

    // Recalculate if images changed
    let updateData = req.body;
    if (images && images.length !== order.totalImages) {
      const totalImages = images.length;
      const calculation = calculateSheetsAndPrice({
        totalImages,
        imagesPerSheet: order.albumId.imagesPerSheet,
        pricePerSheet: order.albumId.pricePerSheet
      });

      updateData = {
        ...updateData,
        totalImages,
        sheets: calculation.sheets,
        pricePerSheet: calculation.pricePerSheet,
        totalPrice: calculation.totalPrice
      };
    }

    const updatedOrder = await AlbumOrder.findByIdAndUpdate(
      orderId, 
      updateData, 
      { new: true }
    ).populate('albumId');

    res.json({
      message: 'Album order updated successfully',
      success: true,
      data: updatedOrder
    });

  } catch (error) {
    console.error('Error updating album order:', error);
    res.status(500).json({ 
      message: 'Error updating album order',
      success: false 
    });
  }
};

// Delete album order
const deleteAlbumOrder = async (req, res) => {
  try {
    const order = await AlbumOrder.findByIdAndDelete(req.params.id);
    
    if (!order) {
      return res.status(404).json({ 
        message: 'Album order not found',
        success: false 
      });
    }

    res.json({
      message: 'Album order deleted successfully',
      success: true
    });

  } catch (error) {
    console.error('Error deleting album order:', error);
    res.status(500).json({ 
      message: 'Error deleting album order',
      success: false 
    });
  }
};

// Get all album orders (admin only)
const getAllAlbumOrders = async (req, res) => {
  try {
    const orders = await AlbumOrder.find({})
      .populate('albumId')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: orders
    });
  } catch (error) {
    console.error('Error getting all album orders:', error);
    res.status(500).json({ 
      message: 'Error getting all album orders',
      success: false 
    });
  }
};

module.exports = {
  createAlbumOrder,
  getAlbumOrders,
  getAlbumOrderById,
  updateAlbumOrder,
  deleteAlbumOrder,
  getAllAlbumOrders
};
