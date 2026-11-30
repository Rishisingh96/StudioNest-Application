import { Router } from 'express';
import { AlbumImageController } from './albumImage.controller';
import { protect } from '../../middleware/auth.middleware';
import { uploadAlbumImagesMiddleware } from '../../middleware/upload.middleware';

const router = Router();

// Upload album images (protected)
router.post('/upload', protect, uploadAlbumImagesMiddleware, AlbumImageController.uploadAlbumImages);

// Get uploaded album images (protected)
router.get('/', protect, AlbumImageController.getAlbumImages);

// Delete album image (protected)
router.delete('/:filename', protect, AlbumImageController.deleteAlbumImage);

export default router;
