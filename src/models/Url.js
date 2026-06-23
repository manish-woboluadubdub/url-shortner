import mongoose from 'mongoose';

const UrlSchema = new mongoose.Schema({
  originalUrl: {
    type: String,
    required: [true, 'Please provide the original URL'],
    trim: true,
  },
  shortCode: {
    type: String,
    required: [true, 'Please provide a short code'],
    unique: true,
    index: true,
    trim: true,
  },
  title: {
    type: String,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  clicks: {
    type: Number,
    default: 0,
  },
  qrCode: {
    type: String, // Base64 PNG data URL
  }
});

export default mongoose.models.Url || mongoose.model('Url', UrlSchema);
