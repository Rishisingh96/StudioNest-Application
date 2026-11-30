import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IReview {
  productId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IReviewDocument extends IReview, Document {
  _id: mongoose.Types.ObjectId;
}

const reviewSchema = new Schema<IReviewDocument>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
  },
  { timestamps: true }
);

export const Review: Model<IReviewDocument> = mongoose.model<IReviewDocument>('Review', reviewSchema);
export default Review;
