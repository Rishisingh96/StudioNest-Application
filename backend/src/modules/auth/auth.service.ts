import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, IUserDocument } from '../../models/user.model';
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

    const userExists = await User.findOne({ email });
    if (userExists) {
      throw new BadRequestError('User already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    if (!user) {
      throw new BadRequestError('Invalid user data');
    }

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
      // Log email failure without breaking successful registration
      console.error('Failed to send welcome email:', mailError);
    }

    return {
      _id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id.toString()),
    };
  }

  static async login(dto: LoginDTO): Promise<AuthResponseDTO> {
    const { email, password } = dto;
    const user = await User.findOne({ email });

    if (user && user.password && (await bcrypt.compare(password, user.password))) {
      return {
        _id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id.toString()),
      };
    }

    throw new UnauthorizedError('Invalid email or password');
  }

  static async getUsers(): Promise<IUserDocument[]> {
    return User.find({}).select('-password');
  }
}
