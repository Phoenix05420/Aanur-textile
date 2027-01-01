import mongoose from 'mongoose';

const OtpSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  otpHash: { type: String, required: true },
  name: { type: String, default: '', trim: true },
  phone: { type: String, default: '', trim: true },
  mode: { type: String, enum: ['login', 'signup'], default: 'login' },
  attempts: { type: Number, default: 0 },
  lastSentAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
}, { timestamps: true });

export const Otp = mongoose.models.Otp || mongoose.model('Otp', OtpSchema);
export default Otp;
