import { Router } from 'express';
import { AnalyticsController } from './analytics.controller';
import { protect, admin } from '../../middleware/auth.middleware';

const router = Router();

router.get('/', protect, admin, AnalyticsController.getAdminStats);

export default router;
