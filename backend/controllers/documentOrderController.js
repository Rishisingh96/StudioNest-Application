const {
  createStudioOrder,
  getUserStudioOrders,
  getAllStudioOrders,
  getStudioOrderByIdForUser,
  updateStudioOrderStatus
} = require('../services/document/studioOrderService');

// Create document service order
const createDocumentOrder = async (req, res) => {
  try {
    const userId = req.user?._id;
    const order = await createStudioOrder(req.body, userId);

    res.status(201).json({
      message: 'Order placed successfully',
      order: {
        id: order._id,
        serviceType: order.serviceType,
        totalPrice: order.totalPrice,
        status: 'pending',
        createdAt: order.createdAt
      }
    });

  } catch (error) {
    console.error('Error creating document order:', error);
    res.status(error.statusCode || 500).json({ 
      message: error.statusCode ? error.message : 'Error placing order',
      error: error.message 
    });
  }
};

// Get all document orders for a user
const getDocumentOrders = async (req, res) => {
  try {
    const userId = req.user?._id;
    const orders = await getUserStudioOrders(userId);

    res.json(orders);
  } catch (error) {
    console.error('Error fetching document orders:', error);
    res.status(500).json({ 
      message: 'Error fetching orders',
      error: error.message 
    });
  }
};

// Get all document orders for admin
const getAllDocumentOrders = async (req, res) => {
  try {
    const orders = await getAllStudioOrders();

    res.json(orders);
  } catch (error) {
    console.error('Error fetching all document orders:', error);
    res.status(500).json({
      message: 'Error fetching document orders',
      error: error.message
    });
  }
};

// Get single document order
const getDocumentOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id;
    
    const order = await getStudioOrderByIdForUser(id, userId);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json(order);
  } catch (error) {
    console.error('Error fetching document order:', error);
    res.status(500).json({ 
      message: 'Error fetching order',
      error: error.message 
    });
  }
};

// Update order status
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const order = await updateStudioOrderStatus(id, status);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({
      message: 'Order status updated successfully',
      order
    });

  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ 
      message: 'Error updating order status',
      error: error.message 
    });
  }
};

module.exports = {
  createDocumentOrder,
  getDocumentOrders,
  getAllDocumentOrders,
  getDocumentOrder,
  updateOrderStatus
};
