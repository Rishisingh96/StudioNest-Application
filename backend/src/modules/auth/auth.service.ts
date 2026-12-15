import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role, User, VerificationChannel, VerificationPurpose } from '@prisma/client';
import { prisma } from '../../database/prisma';
import {
  RegisterDTO,
  RegisterResponseDTO,
  VerifyOtpDTO,
  ResendOtpDTO,
  LoginDTO,
  ForgotPasswordDTO,
  ResetPasswordDTO,
  AuthResponseDTO,
} from './auth.dto';
import { AppError, BadRequestError, ForbiddenError, UnauthorizedError } from '../../utils/appError';
import { env } from '../../config/env';
import { sendEmail } from '../../utils/email';
import { sendSms, normalizePhone, isValidPhone } from '../../utils/sms';
import { generateSecureOtp, hashVerificationCode, verifyCodeHash } from '../../utils/otp';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;

export const generateToken = (id: string): string => {
  return jwt.sign({ id }, env.JWT_SECRET, { expiresIn: '30d' });
};

export class UnverifiedAccountError extends ForbiddenError {
  public email: string;
  public phone: string | null;

  constructor(email: string, phone: string | null) {
    super('Please verify your email or phone OTP before logging in.');
    this.email = email;
    this.phone = phone;
  }
}

export class AuthService {
  private static isEmailConfigured(): boolean {
    return Boolean(
      env.GMAIL_USER &&
        env.GMAIL_PASS &&
        env.GMAIL_USER !== 'your_email@gmail.com' &&
        env.GMAIL_PASS !== 'your_email_password' &&
        env.GMAIL_PASS !== 'your_app_password'
    );
  }

  private static async issueOtp(
    userId: string,
    target: string,
    channel: VerificationChannel,
    purpose: VerificationPurpose,
    userName: string
  ): Promise<{ sent: boolean; devOtp?: string }> {
    // Enforce resend cooldown on active non-consumed OTPs
    const latest = await prisma.verificationCode.findFirst({
      where: {
        userId,
        channel,
        purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (latest && Date.now() - latest.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (Date.now() - latest.createdAt.getTime())) / 1000);
      throw new AppError(`Please wait ${waitSec}s before requesting another OTP.`, 429);
    }

    // Invalidate any prior unconsumed codes for same user/channel/purpose
    await prisma.verificationCode.updateMany({
      where: {
        userId,
        channel,
        purpose,
        consumedAt: null,
      },
      data: {
        consumedAt: new Date(),
      },
    });

    const otp = generateSecureOtp();
    const codeHash = hashVerificationCode(otp, target, purpose);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await prisma.verificationCode.create({
      data: {
        userId,
        channel,
        purpose,
        target,
        codeHash,
        attempts: 0,
        expiresAt,
      },
    });

    let sent = false;
    if (channel === VerificationChannel.EMAIL) {
      const subject =
        purpose === VerificationPurpose.PASSWORD_RESET
          ? 'StudioNest - Password Reset OTP'
          : 'StudioNest - Verify Your Account OTP';
      const heading =
        purpose === VerificationPurpose.PASSWORD_RESET
          ? 'Password Reset Request'
          : `Welcome to StudioNest, ${userName}!`;
      const message = `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
          <h2 style="color: #f97316;">${heading}</h2>
          <p>Your one-time verification code is:</p>
          <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 12px 18px; background: #18181b; color: #fff; display: inline-block; border-radius: 6px;">${otp}</div>
          <p style="margin-top: 16px; color: #555;">This OTP expires in <strong>10 minutes</strong> and can only be used once. Do not share it with anyone.</p>
        </div>
      `;
      sent = await sendEmail({ email: target, subject, message });
      if (!sent && env.NODE_ENV !== 'production') {
        console.log(`[AuthService:DEV] Email OTP for ${target} (${purpose}): ${otp}`);
      }
    } else {
      const smsMsg = `StudioNest verification code: ${otp}. Valid for 10 minutes. Do not share with anyone.`;
      sent = await sendSms({ phone: target, message: smsMsg, otp });
    }

    const exposeDevOtp =
      env.NODE_ENV !== 'production' &&
      ((channel === VerificationChannel.EMAIL && !this.isEmailConfigured()) ||
        (channel === VerificationChannel.PHONE && env.SMS_PROVIDER === 'console'));

    return {
      sent,
      ...(exposeDevOtp ? { devOtp: otp } : {}),
    };
  }

  static async register(dto: RegisterDTO): Promise<RegisterResponseDTO> {
    const { name, email, phone, password } = dto;
    if (!name || !email || !password) {
      throw new BadRequestError('Name, email, and password are required');
    }
    if (password.length < 6) {
      throw new BadRequestError('Password must be at least 6 characters long');
    }

    const normalizedEmail = email.toLowerCase().trim();
    const trimmedPhone = phone ? normalizePhone(phone) : null;

    if (trimmedPhone && !isValidPhone(trimmedPhone)) {
      throw new BadRequestError('Please enter a valid 10-digit mobile number or E.164 phone number');
    }

    const existingEmail = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingEmail) {
      throw new BadRequestError('An account with this email already exists');
    }

    if (trimmedPhone) {
      const existingPhone = await prisma.user.findUnique({
        where: { phone: trimmedPhone },
      });
      if (existingPhone) {
        throw new BadRequestError('An account with this phone number already exists');
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        phone: trimmedPhone,
        password: hashedPassword,
        role: Role.CUSTOMER,
        isEmailVerified: false,
        isPhoneVerified: false,
      },
    });

    const emailDispatch = await this.issueOtp(
      user.id,
      user.email,
      VerificationChannel.EMAIL,
      VerificationPurpose.REGISTER_VERIFY,
      user.name
    );

    let smsDispatch: { sent: boolean; devOtp?: string } = { sent: false };
    if (user.phone) {
      smsDispatch = await this.issueOtp(
        user.id,
        user.phone,
        VerificationChannel.PHONE,
        VerificationPurpose.PHONE_VERIFY,
        user.name
      );
    }

    const devPreviewOtp =
      emailDispatch.devOtp || smsDispatch.devOtp
        ? {
            ...(emailDispatch.devOtp ? { emailOtp: emailDispatch.devOtp } : {}),
            ...(smsDispatch.devOtp ? { phoneOtp: smsDispatch.devOtp } : {}),
          }
        : undefined;

    return {
      message: 'Registration successful! Please verify your one-time OTP before logging in.',
      requiresVerification: true,
      email: user.email,
      phone: user.phone,
      channels: {
        emailSent: emailDispatch.sent,
        smsSent: smsDispatch.sent,
      },
      ...(devPreviewOtp ? { devPreviewOtp } : {}),
    };
  }

  static async verifyOtp(dto: VerifyOtpDTO): Promise<{
    message: string;
    isEmailVerified: boolean;
    isPhoneVerified: boolean;
  }> {
    const rawIdentifier = String(dto.identifier || '').trim();
    const otp = String(dto.otp || '').trim();

    if (!rawIdentifier || !/^\d{6}$/.test(otp)) {
      throw new BadRequestError('Valid identifier and 6-digit OTP are required');
    }

    const isEmail = rawIdentifier.includes('@');
    const channel =
      dto.channel === 'PHONE'
        ? VerificationChannel.PHONE
        : dto.channel === 'EMAIL'
        ? VerificationChannel.EMAIL
        : isEmail
        ? VerificationChannel.EMAIL
        : VerificationChannel.PHONE;

    const target = isEmail ? rawIdentifier.toLowerCase() : normalizePhone(rawIdentifier);
    const purpose =
      channel === VerificationChannel.EMAIL
        ? VerificationPurpose.REGISTER_VERIFY
        : VerificationPurpose.PHONE_VERIFY;

    const user = await prisma.user.findUnique({
      where: isEmail ? { email: target } : { phone: target },
    });

    if (!user) {
      throw new BadRequestError('Invalid verification request');
    }

    const record = await prisma.verificationCode.findFirst({
      where: {
        userId: user.id,
        channel,
        purpose,
        target,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new BadRequestError('No active OTP found. Please request a new OTP.');
    }

    if (record.expiresAt.getTime() < Date.now()) {
      await prisma.verificationCode.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      });
      throw new BadRequestError('OTP has expired. Please request a new OTP.');
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      await prisma.verificationCode.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      });
      throw new BadRequestError('Maximum verification attempts exceeded. Please request a new OTP.');
    }

    const isValid = verifyCodeHash(otp, record.codeHash, target, purpose);
    if (!isValid) {
      const nextAttempts = record.attempts + 1;
      await prisma.verificationCode.update({
        where: { id: record.id },
        data: {
          attempts: nextAttempts,
          ...(nextAttempts >= MAX_OTP_ATTEMPTS ? { consumedAt: new Date() } : {}),
        },
      });
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
      throw new BadRequestError(
        remaining > 0
          ? `Invalid OTP. ${remaining} attempt(s) remaining.`
          : 'Invalid OTP. Maximum attempts exceeded — please request a new OTP.'
      );
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      await tx.verificationCode.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      });

      return tx.user.update({
        where: { id: user.id },
        data:
          channel === VerificationChannel.EMAIL
            ? { isEmailVerified: true }
            : { isPhoneVerified: true },
      });
    });

    return {
      message:
        channel === VerificationChannel.EMAIL
          ? 'Email verified successfully! You can now log in.'
          : 'Phone number verified successfully! You can now log in.',
      isEmailVerified: updatedUser.isEmailVerified,
      isPhoneVerified: updatedUser.isPhoneVerified,
    };
  }

  static async resendOtp(dto: ResendOtpDTO): Promise<{
    message: string;
    sent: boolean;
    devPreviewOtp?: string;
  }> {
    const rawIdentifier = String(dto.identifier || '').trim();
    if (!rawIdentifier) {
      throw new BadRequestError('Email or phone number is required');
    }

    const isEmail = rawIdentifier.includes('@');
    const channel =
      dto.channel === 'PHONE'
        ? VerificationChannel.PHONE
        : dto.channel === 'EMAIL'
        ? VerificationChannel.EMAIL
        : isEmail
        ? VerificationChannel.EMAIL
        : VerificationChannel.PHONE;

    const target = isEmail ? rawIdentifier.toLowerCase() : normalizePhone(rawIdentifier);
    const user = await prisma.user.findUnique({
      where: isEmail ? { email: target } : { phone: target },
    });

    if (!user) {
      throw new BadRequestError('Account not found for the provided email or phone');
    }

    const purpose =
      dto.purpose === 'PASSWORD_RESET'
        ? VerificationPurpose.PASSWORD_RESET
        : channel === VerificationChannel.EMAIL
        ? VerificationPurpose.REGISTER_VERIFY
        : VerificationPurpose.PHONE_VERIFY;

    const result = await this.issueOtp(user.id, target, channel, purpose, user.name);

    return {
      message: `A new OTP has been sent to your ${channel === VerificationChannel.EMAIL ? 'email' : 'phone'}.`,
      sent: result.sent,
      ...(result.devOtp ? { devPreviewOtp: result.devOtp } : {}),
    };
  }

  static async login(dto: LoginDTO): Promise<AuthResponseDTO> {
    const rawIdentifier = String(dto.identifier || dto.email || '').trim();
    const { password } = dto;

    if (!rawIdentifier || !password) {
      throw new BadRequestError('Email/phone and password are required');
    }

    const isEmail = rawIdentifier.includes('@');
    const lookupValue = isEmail ? rawIdentifier.toLowerCase() : normalizePhone(rawIdentifier);

    const user = await prisma.user.findUnique({
      where: isEmail ? { email: lookupValue } : { phone: lookupValue },
    });

    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Enforce one-time verification (Email OR Phone verified) before issuing JWT
    if (!user.isEmailVerified && !user.isPhoneVerified) {
      throw new UnverifiedAccountError(user.email, user.phone);
    }

    return {
      _id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
      role: user.role === Role.ADMIN ? 'admin' : 'user',
      token: generateToken(user.id),
    };
  }

  static async forgotPassword(dto: ForgotPasswordDTO): Promise<{
    message: string;
    devPreviewOtp?: string;
  }> {
    const rawIdentifier = String(dto.identifier || '').trim();
    if (!rawIdentifier) {
      throw new BadRequestError('Email or phone number is required');
    }

    const isEmail = rawIdentifier.includes('@');
    const target = isEmail ? rawIdentifier.toLowerCase() : normalizePhone(rawIdentifier);
    const channel = isEmail ? VerificationChannel.EMAIL : VerificationChannel.PHONE;

    const user = await prisma.user.findUnique({
      where: isEmail ? { email: target } : { phone: target },
    });

    if (!user) {
      return {
        message: 'If an account matches that email/phone, a password reset OTP has been dispatched.',
      };
    }

    const result = await this.issueOtp(
      user.id,
      target,
      channel,
      VerificationPurpose.PASSWORD_RESET,
      user.name
    );

    return {
      message: 'If an account matches that email/phone, a password reset OTP has been dispatched.',
      ...(result.devOtp ? { devPreviewOtp: result.devOtp } : {}),
    };
  }

  static async resetPassword(dto: ResetPasswordDTO): Promise<{ message: string }> {
    const rawIdentifier = String(dto.identifier || '').trim();
    const otp = String(dto.otp || '').trim();
    const newPassword = String(dto.newPassword || '');

    if (!rawIdentifier || !/^\d{6}$/.test(otp) || newPassword.length < 6) {
      throw new BadRequestError('Valid identifier, 6-digit OTP, and password (min 6 chars) are required');
    }

    const isEmail = rawIdentifier.includes('@');
    const target = isEmail ? rawIdentifier.toLowerCase() : normalizePhone(rawIdentifier);
    const channel = isEmail ? VerificationChannel.EMAIL : VerificationChannel.PHONE;

    const user = await prisma.user.findUnique({
      where: isEmail ? { email: target } : { phone: target },
    });

    if (!user) {
      throw new BadRequestError('Invalid password reset request');
    }

    const record = await prisma.verificationCode.findFirst({
      where: {
        userId: user.id,
        channel,
        purpose: VerificationPurpose.PASSWORD_RESET,
        target,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.expiresAt.getTime() < Date.now() || record.attempts >= MAX_OTP_ATTEMPTS) {
      throw new BadRequestError('Reset OTP is invalid or expired. Please request a new one.');
    }

    if (!verifyCodeHash(otp, record.codeHash, target, VerificationPurpose.PASSWORD_RESET)) {
      const nextAttempts = record.attempts + 1;
      await prisma.verificationCode.update({
        where: { id: record.id },
        data: {
          attempts: nextAttempts,
          ...(nextAttempts >= MAX_OTP_ATTEMPTS ? { consumedAt: new Date() } : {}),
        },
      });
      throw new BadRequestError('Invalid reset OTP');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await prisma.$transaction(async (tx) => {
      await tx.verificationCode.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      });
      await tx.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          ...(channel === VerificationChannel.EMAIL
            ? { isEmailVerified: true }
            : { isPhoneVerified: true }),
        },
      });
    });

    return {
      message: 'Password reset successful! You can now log in with your new password.',
    };
  }

  static async addAndRequestPhoneVerification(userId: string, rawPhone: string): Promise<{
    message: string;
    phone: string;
    sent: boolean;
    devPreviewOtp?: string;
  }> {
    if (!rawPhone || !isValidPhone(rawPhone)) {
      throw new BadRequestError('Valid phone number is required');
    }

    const phone = normalizePhone(rawPhone);
    const existing = await prisma.user.findFirst({
      where: {
        phone,
        NOT: { id: userId },
      },
    });
    if (existing) {
      throw new BadRequestError('This phone number is already linked to another account');
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { phone, isPhoneVerified: false },
    });

    const result = await this.issueOtp(
      user.id,
      phone,
      VerificationChannel.PHONE,
      VerificationPurpose.PHONE_VERIFY,
      user.name
    );

    return {
      message: 'Phone OTP sent successfully.',
      phone,
      sent: result.sent,
      ...(result.devOtp ? { devPreviewOtp: result.devOtp } : {}),
    };
  }

  static async getUsers(): Promise<Omit<User, 'password'>[]> {
    return prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isEmailVerified: true,
        isPhoneVerified: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
