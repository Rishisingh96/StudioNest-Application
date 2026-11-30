import mongoose, { Document, Model, Schema } from 'mongoose';
import { UserRole, UserRoleType } from '../constants/roles';

export interface IUser {
  name: string;
  email: string;
  password?: string;
  role: UserRoleType;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {
  _id: mongoose.Types.ObjectId;
}

const userSchema = new Schema<IUserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: [UserRole.USER, UserRole.ADMIN], default: UserRole.USER },
  },
  { timestamps: true }
);

export const User: Model<IUserDocument> = mongoose.model<IUserDocument>('User', userSchema);
export default User;
