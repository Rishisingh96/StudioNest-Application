import { Router } from 'express';
import { PaymentController } from './payment.controller';
import { protect } from '../../middleware/auth.middleware';

const router = Router();

router.get('/health', PaymentController.checkHealth);
router.post('/order', protect, PaymentController.createOrder);
router.post('/verify', protect, PaymentController.verifyPayment);

export default router;
