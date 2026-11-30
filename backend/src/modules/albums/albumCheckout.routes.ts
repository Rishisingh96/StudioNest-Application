import { Router } from 'express';
import { AlbumController } from './album.controller';

const router = Router();

// Endpoint mounted at /api/order for calculating album price/sheets
router.post('/', AlbumController.createAlbumOrderCalculation);

export default router;
