import { Router } from 'express';
import { AuthController } from './auth.controller';
import { protect, admin } from '../../middleware/auth.middleware';

const router = Router();

router.post('/register', AuthController.registerUser);
router.post('/login', AuthController.loginUser);
router.get('/users', protect, admin, AuthController.getUsers);

export default router;
