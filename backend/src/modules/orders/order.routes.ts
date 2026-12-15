import { Router } from 'express';
import { OrderController } from './order.controller';
import { protect, admin } from '../../middleware/auth.middleware';

const router = Router();

router
  .route('/')
  .post(protect, OrderController.addOrderItems)
  .get(protect, admin, OrderController.getOrders);

router.route('/myorders').get(protect, OrderController.getMyOrders);
router.route('/:id').get(protect, OrderController.getOrderById);
router.route('/:id/cancel').put(protect, OrderController.cancelOrder);
router.route('/:id/status').put(protect, admin, OrderController.updateOrderStatus);

export default router;
