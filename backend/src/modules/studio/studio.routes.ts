import { Router } from 'express';
import { UploadController } from './upload.controller';
import { StudioController } from './studio.controller';
import { protect, admin } from '../../middleware/auth.middleware';
import { handleFileData } from '../../middleware/fileData.middleware';
import { uploadMultiple } from '../../middleware/upload.middleware';

const router = Router();

router.post('/calculate-pages', uploadMultiple, UploadController.calculatePages);
router.post('/', protect, handleFileData, StudioController.createDocumentOrder);
router.get('/', protect, StudioController.getDocumentOrders);
router.get('/admin', protect, admin, StudioController.getAllDocumentOrders);
router.get('/:id', protect, StudioController.getDocumentOrder);
router.put('/:id/cancel', protect, StudioController.cancelDocumentOrder);
router.put('/:id/status', protect, admin, StudioController.updateOrderStatus);

export default router;
