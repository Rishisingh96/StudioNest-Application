const crypto = require('crypto');

// Generate a simple QR code URL (dummy)
const generateQRCode = (amount, orderId) => {
  // This is a dummy QR code URL - in real implementation, you'd use a QR code library
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=UPI://pay?pa=admin@rishi.com&pn=StudioNest&am=${amount}&cu=INR&tn=${orderId}`;
};

const createOrder = async (req, res) => {
  try {
    const { amount } = req.body;
    
    // Generate a unique order ID
    const orderId = 'ORDER_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    // Create QR code URL
    const qrCodeUrl = generateQRCode(amount, orderId);
    
    // Dummy order response
    const order = {
      id: orderId,
      amount: amount,
      currency: "INR",
      qr_code_url: qrCodeUrl,
      status: "pending",
      created_at: new Date().toISOString()
    };
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    
    // Simulate payment verification - always success for dummy
    // In real implementation, you'd verify with payment gateway
    
    const paymentId = 'PAY_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    return res.status(200).json({ 
      message: "Payment verified successfully",
      payment_id: paymentId,
      order_id: orderId,
      status: "success",
      amount: req.body.amount || 0,
      paid_at: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Simulate payment completion after QR scan
const completePayment = async (req, res) => {
  try {
    const { orderId } = req.params;
    
    // Simulate payment completion
    const paymentId = 'PAY_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    return res.status(200).json({
      message: "Payment completed successfully",
      payment_id: paymentId,
      order_id: orderId,
      status: "completed",
      paid_at: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createOrder, verifyPayment, completePayment };
