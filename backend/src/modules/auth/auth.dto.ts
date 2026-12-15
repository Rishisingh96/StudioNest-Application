import { UserRoleType } from '../../constants/roles';

export interface RegisterDTO {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword?: string;
}

export interface RegisterResponseDTO {
  message: string;
  requiresVerification: boolean;
  email: string;
  phone?: string | null;
  channels: {
    emailSent: boolean;
    smsSent: boolean;
  };
  devPreviewOtp?: {
    emailOtp?: string;
    phoneOtp?: string;
  };
  otpExpiresInSeconds?: number;
  otpExpiresAt?: string;
}

export interface VerifyOtpDTO {
  identifier: string;
  otp: string;
  channel?: 'EMAIL' | 'PHONE';
}

export interface ResendOtpDTO {
  identifier: string;
  channel?: 'EMAIL' | 'PHONE';
  purpose?: 'REGISTER_VERIFY' | 'PHONE_VERIFY' | 'PASSWORD_RESET';
}

export interface LoginDTO {
  email?: string;
  identifier?: string;
  password: string;
}

export interface ForgotPasswordDTO {
  identifier: string;
  channel?: 'EMAIL' | 'PHONE';
}

export interface ResetPasswordDTO {
  identifier: string;
  otp: string;
  newPassword: string;
  channel?: 'EMAIL' | 'PHONE';
}

export interface AuthResponseDTO {
  _id: string;
  name: string;
  email: string;
  phone?: string | null;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  role: UserRoleType;
  token: string;
}
