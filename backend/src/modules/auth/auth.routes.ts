import { Router } from 'express';
import { AuthController } from './auth.controller';
import { protect, admin } from '../../middleware/auth.middleware';
import { authLimiter, otpLimiter } from '../../middleware/rateLimit.middleware';

const router = Router();

router.post('/register', authLimiter, AuthController.registerUser);
router.post('/verify-otp', otpLimiter, AuthController.verifyOtp);
router.post('/resend-otp', otpLimiter, AuthController.resendOtp);
router.post('/login', authLimiter, AuthController.loginUser);
router.post('/forgot-password', otpLimiter, AuthController.forgotPassword);
router.post('/reset-password', otpLimiter, AuthController.resetPassword);
router.post('/verify-phone/request', protect, otpLimiter, AuthController.requestPhoneVerification);
router.get('/users', protect, admin, AuthController.getUsers);

export default router;
