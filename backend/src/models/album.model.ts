import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IAlbum {
  name: string;
  type?: string;
  albumType?: string;
  description?: string;
  imagesPerSheet: number;
  pricePerSheet: number;
  isRecommended: boolean;
  folderId?: number;
  previewImages?: string[];
  sampleImages?: string[];
  images?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IAlbumDocument extends IAlbum, Document {
  _id: mongoose.Types.ObjectId;
}

const albumSchema = new Schema<IAlbumDocument>(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, trim: true },
    albumType: { type: String, trim: true },
    description: { type: String, default: '' },
    imagesPerSheet: { type: Number, required: true, min: 1 },
    pricePerSheet: { type: Number, required: true, min: 0 },
    isRecommended: { type: Boolean, default: false },
    folderId: { type: Number },
    previewImages: { type: [String], default: [] },
    sampleImages: { type: [String], default: [] },
    images: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const Album: Model<IAlbumDocument> = mongoose.model<IAlbumDocument>('Album', albumSchema);
export default Album;
