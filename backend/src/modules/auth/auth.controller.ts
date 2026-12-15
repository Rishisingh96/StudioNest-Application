import { Request, Response, NextFunction } from 'express';
import { AuthService, UnverifiedAccountError } from './auth.service';
import {
  RegisterDTO,
  LoginDTO,
  VerifyOtpDTO,
  ResendOtpDTO,
  ForgotPasswordDTO,
  ResetPasswordDTO,
} from './auth.dto';
import { UnauthorizedError } from '../../utils/appError';

export class AuthController {
  static async registerUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: RegisterDTO = req.body;
      const result = await AuthService.register(dto);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async verifyOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: VerifyOtpDTO = req.body;
      const result = await AuthService.verifyOtp(dto);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async resendOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: ResendOtpDTO = req.body;
      const result = await AuthService.resendOtp(dto);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async loginUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: LoginDTO = req.body;
      const result = await AuthService.login(dto);
      res.status(200).json(result);
    } catch (error) {
      if (error instanceof UnverifiedAccountError) {
        res.status(403).json({
          message: error.message,
          requiresVerification: true,
          email: error.email,
          phone: error.phone,
          ...(error.devPreviewOtp ? { devPreviewOtp: error.devPreviewOtp } : {}),
          ...(error.otpExpiresInSeconds !== undefined
            ? { otpExpiresInSeconds: error.otpExpiresInSeconds }
            : {}),
          ...(error.otpExpiresAt ? { otpExpiresAt: error.otpExpiresAt } : {}),
        });
        return;
      }
      next(error);
    }
  }

  static async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: ForgotPasswordDTO = req.body;
      const result = await AuthService.forgotPassword(dto);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: ResetPasswordDTO = req.body;
      const result = await AuthService.resetPassword(dto);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async requestPhoneVerification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const result = await AuthService.addAndRequestPhoneVerification(req.user.id, req.body.phone);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async getUsers(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await AuthService.getUsers();
      res.status(200).json(users);
    } catch (error) {
      next(error);
    }
  }
}
