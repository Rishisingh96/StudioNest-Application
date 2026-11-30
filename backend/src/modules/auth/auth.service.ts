import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role, User } from '@prisma/client';
import { prisma } from '../../database/prisma';
import { RegisterDTO, LoginDTO, AuthResponseDTO } from './auth.dto';
import { BadRequestError, UnauthorizedError } from '../../utils/appError';
import { env } from '../../config/env';
import { sendEmail } from '../../utils/email';

export const generateToken = (id: string): string => {
  return jwt.sign({ id }, env.JWT_SECRET, { expiresIn: '30d' });
};

export class AuthService {
  static async register(dto: RegisterDTO): Promise<AuthResponseDTO> {
    const { name, email, password } = dto;
    const normalizedEmail = email.toLowerCase().trim();

    const userExists = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (userExists) {
      throw new BadRequestError('User already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: Role.CUSTOMER,
      },
    });

    // Generate mock OTP and send welcome email
    const otp = Math.floor(100000 + Math.random() * 900000);
    const message = `
      <h2>Welcome to StudioNest, ${name}!</h2>
      <p>Thank you for registering on our platform.</p>
      <p>Your one-time verification/discount OTP is: <strong>${otp}</strong></p>
    `;

    try {
      await sendEmail({
        email: user.email,
        subject: 'Welcome to StudioNest - Your OTP',
        message,
      });
    } catch (mailError) {
      console.error('Failed to send welcome email:', mailError);
    }

    return {
      _id: user.id,
      name: user.name,
      email: user.email,
      role: user.role === Role.ADMIN ? 'admin' : 'user',
      token: generateToken(user.id),
    };
  }

  static async login(dto: LoginDTO): Promise<AuthResponseDTO> {
    const { email, password } = dto;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (user && user.password && (await bcrypt.compare(password, user.password))) {
      return {
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role === Role.ADMIN ? 'admin' : 'user',
        token: generateToken(user.id),
      };
    }

    throw new UnauthorizedError('Invalid email or password');
  }

  static async getUsers(): Promise<Omit<User, 'password'>[]> {
    return prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
