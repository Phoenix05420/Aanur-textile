import { connectMongoDB, isMongoConfigured } from '../db.js';
import { Otp } from '../models/Otp.js';
import { User } from '../models/User.js';

const memoryOtps = new Map(); // email -> otp record
const memoryUsers = new Map(); // email -> user record

// Clean expired in-memory OTPs every 2 minutes
setInterval(() => {
  const now = Date.now();
  for (const [email, entry] of memoryOtps.entries()) {
    if (now > new Date(entry.expiresAt).getTime()) {
      memoryOtps.delete(email);
    }
  }
}, 2 * 60 * 1000).unref();

async function ensureMongo() {
  if (!isMongoConfigured()) return false;
  try {
    const conn = await connectMongoDB();
    return Boolean(conn && conn.readyState === 1);
  } catch (err) {
    console.warn('[AuthRepo] MongoDB unavailable, using in-memory fallback:', err.message);
    return false;
  }
}

export const authRepository = {
  async saveOtp({ email, otpHash, name = '', phone = '', mode = 'login', expiresAt, lastSentAt = new Date() }) {
    const record = {
      email,
      otpHash,
      name,
      phone,
      mode,
      attempts: 0,
      lastSentAt,
      expiresAt,
    };

    if (await ensureMongo()) {
      try {
        await Otp.findOneAndUpdate(
          { email },
          { $set: record },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );
        memoryOtps.delete(email);
        return { stored: 'mongodb' };
      } catch (err) {
        console.warn('[AuthRepo] MongoDB saveOtp failed, falling back to memory:', err.message);
      }
    }

    memoryOtps.set(email, record);
    return { stored: 'memory' };
  },

  async getOtp(email) {
    if (await ensureMongo()) {
      try {
        const doc = await Otp.findOne({ email }).lean();
        if (doc) return doc;
      } catch (err) {
        console.warn('[AuthRepo] MongoDB getOtp failed, checking memory:', err.message);
      }
    }

    return memoryOtps.get(email) || null;
  },

  async incrementOtpAttempts(email) {
    if (await ensureMongo()) {
      try {
        const doc = await Otp.findOneAndUpdate(
          { email },
          { $inc: { attempts: 1 } },
          { returnDocument: 'after' }
        ).lean();
        if (doc) return doc.attempts;
      } catch (err) {
        console.warn('[AuthRepo] MongoDB incrementOtpAttempts failed:', err.message);
      }
    }

    const entry = memoryOtps.get(email);
    if (!entry) return 0;
    entry.attempts = (entry.attempts || 0) + 1;
    memoryOtps.set(email, entry);
    return entry.attempts;
  },

  async deleteOtp(email) {
    memoryOtps.delete(email);
    if (await ensureMongo()) {
      try {
        await Otp.deleteOne({ email });
      } catch (err) {
        console.warn('[AuthRepo] MongoDB deleteOtp failed:', err.message);
      }
    }
  },

  async getUserByEmail(email) {
    if (await ensureMongo()) {
      try {
        const doc = await User.findOne({ email }).lean();
        if (doc) {
          return {
            name: doc.name,
            email: doc.email,
            role: 'customer',
            isAdmin: false,
            phone: doc.phone || '',
            city: doc.city || 'Tiruppur',
            state: doc.state || 'Tamil Nadu',
            avatarBg: doc.avatarBg || '#b76b52',
            emailVerified: Boolean(doc.emailVerified),
          };
        }
      } catch (err) {
        console.warn('[AuthRepo] MongoDB getUserByEmail failed:', err.message);
      }
    }

    return memoryUsers.get(email) || null;
  },

  async upsertUser({ email, name = '', phone = '' }) {
    const cleanName = String(name || '').trim();
    const cleanPhone = String(phone || '').trim();
    const defaultName = cleanName || email.split('@')[0];

    if (await ensureMongo()) {
      try {
        const existing = await User.findOne({ email }).lean();
        const update = {
          lastLoginAt: new Date(),
          emailVerified: true,
        };
        if (cleanName) update.name = cleanName;
        if (cleanPhone) update.phone = cleanPhone;

        const doc = await User.findOneAndUpdate(
          { email },
          {
            $set: update,
            $setOnInsert: {
              email,
              ...(cleanName ? {} : { name: existing?.name || defaultName }),
              ...(cleanPhone ? {} : { phone: existing?.phone || '' }),
              city: 'Tiruppur',
              state: 'Tamil Nadu',
              role: 'customer',
              avatarBg: '#b76b52',
            },
          },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        ).lean();

        return {
          name: doc.name,
          email: doc.email,
          role: 'customer',
          isAdmin: false,
          phone: doc.phone || '',
          city: doc.city || 'Tiruppur',
          state: doc.state || 'Tamil Nadu',
          avatarBg: doc.avatarBg || '#b76b52',
          emailVerified: true,
        };
      } catch (err) {
        console.warn('[AuthRepo] MongoDB upsertUser failed, using memory:', err.message);
      }
    }

    const prev = memoryUsers.get(email);
    const user = {
      name: cleanName || prev?.name || defaultName,
      email,
      role: 'customer',
      isAdmin: false,
      phone: cleanPhone || prev?.phone || '',
      city: prev?.city || 'Tiruppur',
      state: prev?.state || 'Tamil Nadu',
      avatarBg: prev?.avatarBg || '#b76b52',
      emailVerified: true,
    };
    memoryUsers.set(email, user);
    return user;
  },
};

export default authRepository;
