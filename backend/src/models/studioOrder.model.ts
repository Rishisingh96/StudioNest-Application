import mongoose, { Document, Model, Schema } from 'mongoose';
import { StudioOrderStatus, StudioOrderStatusType } from '../constants/orderStatus';

export interface IStudioFile {
  originalName: string;
  filename: string;
  path: string;
  size: number;
  mimetype: string;
  pages: number;
  pdfUrl?: string;
  imageUrl?: string;
  publicId?: string;
}

export interface IPhotoPrintItem {
  size: string;
  combo?: string;
  quantity: number;
  price: number;
  fileName?: string;
}

export type IFileItem = IStudioFile;
export type IPhotoItem = IPhotoPrintItem;

export interface IStudioOrder {
  userId: mongoose.Types.ObjectId;
  serviceType: 'notes-printing' | 'photocopy' | 'lamination' | 'photo-printing';
  printType?: 'bw' | 'color';
  totalPages: number;
  quantity: number;
  laminationType?: 'glossy' | 'matte';
  totalPrice: number;
  files: IStudioFile[];
  photos: IPhotoPrintItem[];
  status: StudioOrderStatusType;
  orderDateTime: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IStudioOrderDocument extends IStudioOrder, Document {
  _id: mongoose.Types.ObjectId;
}

const studioFileSchema = new Schema<IStudioFile>(
  {
    originalName: { type: String, default: '' },
    filename: { type: String, default: '' },
    path: { type: String, default: '' },
    size: { type: Number, default: 0 },
    mimetype: { type: String, default: '' },
    pages: { type: Number, default: 0 },
    pdfUrl: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

const photoPrintItemSchema = new Schema<IPhotoPrintItem>(
  {
    size: { type: String, default: '' },
    combo: { type: String, default: '' },
    quantity: { type: Number, default: 0 },
    price: { type: Number, default: 0 },
    fileName: { type: String, default: '' },
  },
  { _id: false }
);

const studioSchema = new Schema<IStudioOrderDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    serviceType: {
      type: String,
      required: true,
      enum: ['notes-printing', 'photocopy', 'lamination', 'photo-printing'],
    },
    printType: { type: String, enum: ['bw', 'color'] },
    totalPages: { type: Number, default: 0, min: 0 },
    quantity: { type: Number, default: 0, min: 0 },
    laminationType: { type: String, enum: ['glossy', 'matte'] },
    totalPrice: { type: Number, required: true, min: 0 },
    files: { type: [studioFileSchema], default: [] },
    photos: { type: [photoPrintItemSchema], default: [] },
    status: {
      type: String,
      enum: [
        StudioOrderStatus.PENDING,
        StudioOrderStatus.PROCESSING,
        StudioOrderStatus.COMPLETED,
        StudioOrderStatus.CANCELLED,
      ],
      default: StudioOrderStatus.PENDING,
      index: true,
    },
    orderDateTime: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'studios' }
);

studioSchema.index({ userId: 1, createdAt: -1 });

export const Studio: Model<IStudioOrderDocument> = mongoose.model<IStudioOrderDocument>('Studio', studioSchema);
export const StudioOrder = Studio;
export default Studio;
