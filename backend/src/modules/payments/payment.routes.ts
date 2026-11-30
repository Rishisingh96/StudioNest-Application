import { Router } from 'express';
import { PaymentController } from './payment.controller';

const router = Router();

router.post('/order', PaymentController.createOrder);
router.post('/verify', PaymentController.verifyPayment);
router.post('/complete/:orderId', PaymentController.completePayment);

export default router;
