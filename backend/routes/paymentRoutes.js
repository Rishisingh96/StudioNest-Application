const express = require('express');
const { createOrder, verifyPayment, completePayment } = require('../controllers/paymentController');

const router = express.Router();

router.post('/order', createOrder);
router.post('/verify', verifyPayment);
router.post('/complete/:orderId', completePayment);

module.exports = router;
