import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role, VerificationChannel, VerificationPurpose } from '@prisma/client';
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

const OTP_TTL_MS = 2 * 60 * 1000; // 2 minutes
const OTP_TTL_SECONDS = 120;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;

export const generateToken = (id: string): string => {
  return jwt.sign({ id }, env.JWT_SECRET, { expiresIn: '30d' });
};

export class UnverifiedAccountError extends ForbiddenError {
  public email: string;
  public phone: string | null;
  public devPreviewOtp?: { phoneOtp?: string };
  public otpExpiresInSeconds?: number;
  public otpExpiresAt?: string;

  constructor(
    email: string,
    phone: string | null,
    devPreviewOtp?: { phoneOtp?: string },
    otpExpiresInSeconds?: number,
    otpExpiresAt?: string
  ) {
    super('Please verify your mobile number OTP before logging in.');
    this.email = email;
    this.phone = phone;
    this.devPreviewOtp = devPreviewOtp;
    this.otpExpiresInSeconds = otpExpiresInSeconds;
    this.otpExpiresAt = otpExpiresAt;
  }
}

export class AuthService {
  // Dev-only in-memory preview cache so unverified login redirects can display the active OTP without storing plaintext in DB
  private static devOtpCache = new Map<string, { otp: string; expiresAt: number }>();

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
    userName: string,
    skipCooldown = false
  ): Promise<{ sent: boolean; devOtp?: string; expiresAt: Date }> {
    const latest = await prisma.verificationCode.findFirst({
      where: {
        userId,
        channel,
        purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!skipCooldown && latest && Date.now() - latest.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (Date.now() - latest.createdAt.getTime())) / 1000);
      throw new AppError(`Please wait ${waitSec}s before requesting another OTP.`, 429);
    }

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
      const message = `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
          <h2 style="color: #f97316;">StudioNest - Password Reset OTP</h2>
          <p>Hello ${userName}, your one-time password reset code is:</p>
          <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 12px 18px; background: #18181b; color: #fff; display: inline-block; border-radius: 6px;">${otp}</div>
          <p style="margin-top: 16px; color: #555;">This OTP expires in <strong>2 minutes</strong> and can only be used once.</p>
        </div>
      `;
      sent = await sendEmail({
        email: target,
        subject: 'StudioNest - Password Reset OTP',
        message,
      });
    } else {
      const smsMsg = `StudioNest verification OTP: ${otp}. Valid for 2 minutes. Do not share it with anyone.`;
      sent = await sendSms({ phone: target, message: smsMsg, otp });
    }

    const exposeDevOtp =
      env.NODE_ENV !== 'production' &&
      ((channel === VerificationChannel.EMAIL && !this.isEmailConfigured()) ||
        (channel === VerificationChannel.PHONE && env.SMS_PROVIDER === 'console'));

    if (exposeDevOtp) {
      this.devOtpCache.set(`${userId}:${channel}:${purpose}`, {
        otp,
        expiresAt: expiresAt.getTime(),
      });
    }

    return {
      sent,
      ...(exposeDevOtp ? { devOtp: otp } : {}),
      expiresAt,
    };
  }

  static async register(dto: RegisterDTO): Promise<RegisterResponseDTO> {
    const { name, email, phone, password, confirmPassword } = dto;
    if (!name || !email || !phone || !password) {
      throw new BadRequestError('Name, email, mobile number, and password are required');
    }
    if (password.length < 6) {
      throw new BadRequestError('Password must be at least 6 characters long');
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      throw new BadRequestError('Password and Confirm Password do not match');
    }

    const normalizedEmail = email.toLowerCase().trim();
    const trimmedPhone = normalizePhone(phone);

    if (!isValidPhone(trimmedPhone)) {
      throw new BadRequestError('Please enter a valid 10-digit mobile number or E.164 phone number');
    }

    const existingEmail = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingEmail) {
      throw new BadRequestError('An account with this email already exists');
    }

    const existingPhone = await prisma.user.findUnique({
      where: { phone: trimmedPhone },
    });
    if (existingPhone) {
      throw new BadRequestError('An account with this mobile number already exists');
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

    // Flipkart-style Phone OTP verification (no email verification needed)
    const smsDispatch = await this.issueOtp(
      user.id,
      trimmedPhone,
      VerificationChannel.PHONE,
      VerificationPurpose.PHONE_VERIFY,
      user.name
    );

    return {
      message: 'Account created! Enter the 6-digit OTP sent to your mobile number to verify.',
      requiresVerification: true,
      email: user.email,
      phone: user.phone,
      channels: {
        emailSent: false,
        smsSent: smsDispatch.sent,
      },
      ...(smsDispatch.devOtp ? { devPreviewOtp: { phoneOtp: smsDispatch.devOtp } } : {}),
      otpExpiresInSeconds: OTP_TTL_SECONDS,
      otpExpiresAt: smsDispatch.expiresAt.toISOString(),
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
      throw new BadRequestError('Valid mobile number and 6-digit OTP are required');
    }

    const isEmail = dto.channel === 'EMAIL' || (dto.channel !== 'PHONE' && rawIdentifier.includes('@'));
    const channel = isEmail ? VerificationChannel.EMAIL : VerificationChannel.PHONE;
    const target = isEmail ? rawIdentifier.toLowerCase() : normalizePhone(rawIdentifier);
    const purpose = isEmail ? VerificationPurpose.REGISTER_VERIFY : VerificationPurpose.PHONE_VERIFY;

    const user = await prisma.user.findUnique({
      where: isEmail ? { email: target } : { phone: target },
    });

    if (!user) {
      throw new BadRequestError('Account not found for the provided mobile number');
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
        data: isEmail ? { isEmailVerified: true } : { isPhoneVerified: true },
      });
    });

    return {
      message: 'Mobile number verified successfully! You can now log in.',
      isEmailVerified: updatedUser.isEmailVerified,
      isPhoneVerified: updatedUser.isPhoneVerified,
    };
  }

  static async resendOtp(dto: ResendOtpDTO): Promise<{
    message: string;
    sent: boolean;
    devPreviewOtp?: string;
    otpExpiresInSeconds: number;
    otpExpiresAt: string;
  }> {
    const rawIdentifier = String(dto.identifier || '').trim();
    if (!rawIdentifier) {
      throw new BadRequestError('Mobile number is required');
    }

    const isEmail = dto.channel === 'EMAIL' || (dto.channel !== 'PHONE' && rawIdentifier.includes('@'));
    const channel = isEmail ? VerificationChannel.EMAIL : VerificationChannel.PHONE;
    const target = isEmail ? rawIdentifier.toLowerCase() : normalizePhone(rawIdentifier);

    const user = await prisma.user.findUnique({
      where: isEmail ? { email: target } : { phone: target },
    });

    if (!user) {
      throw new BadRequestError('Account not found for the provided mobile number');
    }

    const purpose =
      dto.purpose === 'PASSWORD_RESET'
        ? VerificationPurpose.PASSWORD_RESET
        : isEmail
        ? VerificationPurpose.REGISTER_VERIFY
        : VerificationPurpose.PHONE_VERIFY;

    const result = await this.issueOtp(user.id, target, channel, purpose, user.name);

    return {
      message: `A new 6-digit OTP has been sent to ${target}.`,
      sent: result.sent,
      ...(result.devOtp ? { devPreviewOtp: result.devOtp } : {}),
      otpExpiresInSeconds: OTP_TTL_SECONDS,
      otpExpiresAt: result.expiresAt.toISOString(),
    };
  }

  static async login(dto: LoginDTO): Promise<AuthResponseDTO> {
    const rawIdentifier = String(dto.identifier || dto.email || '').trim();
    const { password } = dto;

    if (!rawIdentifier || !password) {
      throw new BadRequestError('Mobile number/email and password are required');
    }

    const isEmail = rawIdentifier.includes('@');
    const lookupValue = isEmail ? rawIdentifier.toLowerCase() : normalizePhone(rawIdentifier);

    const user = await prisma.user.findUnique({
      where: isEmail ? { email: lookupValue } : { phone: lookupValue },
    });

    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Flipkart-style check: require verified mobile OTP (admins seeded verified are allowed)
    if (!user.isPhoneVerified && user.role !== Role.ADMIN) {
      let devPreviewOtp: { phoneOtp?: string } | undefined;
      let otpExpiresInSeconds: number | undefined;
      let otpExpiresAt: string | undefined;

      if (env.NODE_ENV !== 'production' && env.SMS_PROVIDER === 'console' && user.phone) {
        const cacheKey = `${user.id}:${VerificationChannel.PHONE}:${VerificationPurpose.PHONE_VERIFY}`;
        const cached = this.devOtpCache.get(cacheKey);
        const activeRecord = await prisma.verificationCode.findFirst({
          where: {
            userId: user.id,
            channel: VerificationChannel.PHONE,
            purpose: VerificationPurpose.PHONE_VERIFY,
            consumedAt: null,
            expiresAt: { gt: new Date() },
          },
          orderBy: { createdAt: 'desc' },
        });

        if (
          cached &&
          cached.expiresAt > Date.now() &&
          activeRecord &&
          verifyCodeHash(cached.otp, activeRecord.codeHash, user.phone, VerificationPurpose.PHONE_VERIFY)
        ) {
          devPreviewOtp = { phoneOtp: cached.otp };
          otpExpiresInSeconds = Math.max(1, Math.floor((activeRecord.expiresAt.getTime() - Date.now()) / 1000));
          otpExpiresAt = activeRecord.expiresAt.toISOString();
        } else {
          const issued = await this.issueOtp(
            user.id,
            user.phone,
            VerificationChannel.PHONE,
            VerificationPurpose.PHONE_VERIFY,
            user.name,
            true
          );
          if (issued.devOtp) {
            devPreviewOtp = { phoneOtp: issued.devOtp };
          }
          otpExpiresInSeconds = OTP_TTL_SECONDS;
          otpExpiresAt = issued.expiresAt.toISOString();
        }
      }

      throw new UnverifiedAccountError(
        user.email,
        user.phone,
        devPreviewOtp,
        otpExpiresInSeconds,
        otpExpiresAt
      );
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
    otpExpiresInSeconds?: number;
    otpExpiresAt?: string;
  }> {
    const rawIdentifier = String(dto.identifier || '').trim();
    if (!rawIdentifier) {
      throw new BadRequestError('Mobile number or email is required');
    }

    const isEmail = rawIdentifier.includes('@');
    const target = isEmail ? rawIdentifier.toLowerCase() : normalizePhone(rawIdentifier);
    const channel = isEmail ? VerificationChannel.EMAIL : VerificationChannel.PHONE;

    const user = await prisma.user.findUnique({
      where: isEmail ? { email: target } : { phone: target },
    });

    if (!user) {
      return {
        message: 'If an account matches that mobile/email, a password reset OTP has been dispatched.',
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
      message: 'If an account matches that mobile/email, a password reset OTP has been dispatched.',
      ...(result.devOtp ? { devPreviewOtp: result.devOtp } : {}),
      otpExpiresInSeconds: OTP_TTL_SECONDS,
      otpExpiresAt: result.expiresAt.toISOString(),
    };
  }

  static async resetPassword(dto: ResetPasswordDTO): Promise<{ message: string }> {
    const rawIdentifier = String(dto.identifier || '').trim();
    const otp = String(dto.otp || '').trim();
    const newPassword = String(dto.newPassword || '');

    if (!rawIdentifier || !/^\d{6}$/.test(otp) || newPassword.length < 6) {
      throw new BadRequestError('Valid mobile/email, 6-digit OTP, and password (min 6 chars) are required');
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
          ...(channel === VerificationChannel.PHONE
            ? { isPhoneVerified: true }
            : { isEmailVerified: true }),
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

  static async getUsers() {
    const users = await prisma.user.findMany({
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

    return users.map((u) => ({
      ...u,
      _id: u.id,
      role: u.role === Role.ADMIN ? 'admin' : 'user',
    }));
  }
}
