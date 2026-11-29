const mongoose = require('mongoose');

const documentOrderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  serviceType: {
    type: String,
    required: true,
    enum: ['notes-printing', 'photocopy', 'lamination']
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
  files: [{
    originalName: String,
    filename: String,
    path: String,
    size: Number,
    mimetype: String
  }],
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'cancelled'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
documentOrderSchema.index({ userId: 1, createdAt: -1 });
documentOrderSchema.index({ status: 1 });

module.exports = mongoose.model('DocumentOrder', documentOrderSchema);
