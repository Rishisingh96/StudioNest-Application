import { Router } from 'express';
import { AlbumOrderController } from './albumOrder.controller';
import { protect, admin } from '../../middleware/auth.middleware';

const router = Router();

// Protected user routes
router.post('/', protect, AlbumOrderController.createAlbumOrder);
router.get('/', protect, AlbumOrderController.getAlbumOrders);
router.get('/:id', protect, AlbumOrderController.getAlbumOrderById);
router.put('/:id', protect, AlbumOrderController.updateAlbumOrder);
router.delete('/:id', protect, AlbumOrderController.deleteAlbumOrder);

// Admin routes
router.get('/admin/all', protect, admin, AlbumOrderController.getAllAlbumOrders);

export default router;
