import { Router } from 'express';
import { AlbumController } from './album.controller';
import { protect, admin } from '../../middleware/auth.middleware';

const router = Router();

// Public routes
router.get('/', AlbumController.getAlbums);
router.get('/:id', AlbumController.getAlbumById);
router.post('/calculate', AlbumController.calculatePrice);

// Admin routes
router.post('/', protect, admin, AlbumController.createAlbum);
router.put('/:id', protect, admin, AlbumController.updateAlbum);
router.delete('/:id', protect, admin, AlbumController.deleteAlbum);

export default router;
