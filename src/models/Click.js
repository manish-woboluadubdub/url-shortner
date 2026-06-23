import mongoose from 'mongoose';

const ClickSchema = new mongoose.Schema({
  shortCode: {
    type: String,
    required: true,
    index: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  browser: {
    type: String,
    default: 'Unknown',
  },
  device: {
    type: String,
    default: 'Desktop',
  },
  referrer: {
    type: String,
    default: 'Direct',
  },
  ip: {
    type: String,
  }
});

export default mongoose.models.Click || mongoose.model('Click', ClickSchema);
