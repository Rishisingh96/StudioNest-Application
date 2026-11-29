const mongoose = require('mongoose');

const studioFileSchema = new mongoose.Schema(
  {
    originalName: { type: String, default: '' },
    filename: { type: String, default: '' },
    path: { type: String, default: '' },
    size: { type: Number, default: 0 },
    mimetype: { type: String, default: '' },
    pages: { type: Number, default: 0 },
    pdfUrl: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    publicId: { type: String, default: '' }
  },
  { _id: false }
);

const photoPrintItemSchema = new mongoose.Schema(
  {
    size: { type: String, default: '' },
    combo: { type: String, default: '' },
    quantity: { type: Number, default: 0 },
    price: { type: Number, default: 0 },
    fileName: { type: String, default: '' }
  },
  { _id: false }
);

const studioSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    serviceType: {
      type: String,
      required: true,
      enum: ['notes-printing', 'photocopy', 'lamination', 'photo-printing']
    },
    printType: {
      type: String,
      enum: ['bw', 'color']
    },
    totalPages: {
      type: Number,
      default: 0
    },
    quantity: {
      type: Number,
      default: 0
    },
    laminationType: {
      type: String,
      enum: ['glossy', 'matte']
    },
    totalPrice: {
      type: Number,
      required: true
    },
    files: {
      type: [studioFileSchema],
      default: []
    },
    photos: {
      type: [photoPrintItemSchema],
      default: []
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'cancelled'],
      default: 'pending'
    },
    orderDateTime: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

studioSchema.index({ userId: 1, createdAt: -1 });
studioSchema.index({ status: 1 });

module.exports = mongoose.model('Studio', studioSchema);
