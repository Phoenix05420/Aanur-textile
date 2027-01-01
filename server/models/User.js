import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, default: '', trim: true },
  city: { type: String, default: 'Tiruppur', trim: true },
  state: { type: String, default: 'Tamil Nadu', trim: true },
  role: { type: String, enum: ['customer'], default: 'customer' },
  avatarBg: { type: String, default: '#b76b52' },
  emailVerified: { type: Boolean, default: true },
  lastLoginAt: { type: Date, default: Date.now },
}, { timestamps: true });

export const User = mongoose.models.User || mongoose.model('User', UserSchema);
export default User;
