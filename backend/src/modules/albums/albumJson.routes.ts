import { Router } from 'express';
import { AlbumOrderController } from './albumOrder.controller';
import { protect } from '../../middleware/auth.middleware';

const router = Router();

// Calculate price with JSON input (public)
router.post('/calculate-json', AlbumOrderController.calculatePriceWithJson);

// Create album order with JSON images (protected)
router.post('/create-json', protect, AlbumOrderController.createAlbumOrderWithJsonImages);

export default router;
