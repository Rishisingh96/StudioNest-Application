import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IAlbumOrder {
  userId?: mongoose.Types.ObjectId;
  albumId: mongoose.Types.ObjectId;
  images: string[];
  totalImages: number;
  sheets: number;
  pricePerSheet: number;
  totalPrice: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAlbumOrderDocument extends IAlbumOrder, Document {
  _id: mongoose.Types.ObjectId;
}

const albumOrderSchema = new Schema<IAlbumOrderDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    albumId: { type: Schema.Types.ObjectId, ref: 'Album', required: true },
    images: { type: [String], default: [] },
    totalImages: { type: Number, required: true, min: 0 },
    sheets: { type: Number, required: true, min: 0 },
    pricePerSheet: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

albumOrderSchema.index({ userId: 1, createdAt: -1 });

export const AlbumOrder: Model<IAlbumOrderDocument> = mongoose.model<IAlbumOrderDocument>(
  'AlbumOrder',
  albumOrderSchema
);
export default AlbumOrder;
