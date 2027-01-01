import express from 'express';
import crypto from 'crypto';
import {
  generateAuthToken,
  verifyAuthToken,
  getConfiguredAdminPassword,
  verifyAdminPassword,
} from '../middleware/auth.js';
import { sendOtpEmail } from '../email.js';
import { authRepository } from '../repositories/authRepository.js';

export const authRouter = express.Router();

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_COOLDOWN_MS = 60 * 1000; // 60 seconds between resends
const OTP_MAX_ATTEMPTS = 5;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_SECRET = process.env.SESSION_SECRET || 'aanur-textile-secure-secret-key-2026';

const otpRateLimit = new Map(); // key -> [timestamps]

function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

function hashOtp(email, otp) {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${email}:${String(otp).trim()}`)
    .digest('hex');
}

function checkRateLimit(key, maxRequests = 5, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const timestamps = (otpRateLimit.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    return false;
  }
  timestamps.push(now);
  otpRateLimit.set(key, timestamps);
  return true;
}

// Periodic cleanup for stale IP/email rate-limit trackers
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamps] of otpRateLimit.entries()) {
    const fresh = timestamps.filter((t) => now - t < 15 * 60 * 1000);
    if (fresh.length === 0) otpRateLimit.delete(key);
    else otpRateLimit.set(key, fresh);
  }
}, 2 * 60 * 1000).unref();

/**
 * Send 6-Digit OTP strictly to the user's entered Gmail / email via Gmail SMTP
 */
authRouter.post('/api/auth/send-otp', async (req, res) => {
  const { email, name, phone, mode } = req.body || {};
  const cleanEmail = normalizeEmail(email);
  const cleanMode = mode === 'signup' ? 'signup' : 'login';

  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid Gmail / email address.' });
  }

  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').replace(/[^\d+]/g, '').slice(0, 15);

  if (cleanMode === 'signup' && !cleanName) {
    return res.status(400).json({ success: false, error: 'Please enter your full name to create an account.' });
  }

  // Enforce server-side 60s resend cooldown per email (persisted in MongoDB)
  const existing = await authRepository.getOtp(cleanEmail);
  if (existing?.lastSentAt) {
    const elapsedMs = Date.now() - new Date(existing.lastSentAt).getTime();
    if (elapsedMs < OTP_COOLDOWN_MS) {
      const retryAfter = Math.ceil((OTP_COOLDOWN_MS - elapsedMs) / 1000);
      return res.status(429).json({
        success: false,
        retryAfter,
        error: `Please wait ${retryAfter}s before requesting a new verification code.`,
      });
    }
  }

  const clientIp = req.ip || req.headers['x-forwarded-for'] || 'client';
  if (!checkRateLimit(`ip:${clientIp}`, 12) || !checkRateLimit(`email:${cleanEmail}`, 5)) {
    return res.status(429).json({
      success: false,
      error: 'Too many verification code requests. Please wait a few minutes before trying again.',
    });
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashOtp(cleanEmail, otp);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  const { stored } = await authRepository.saveOtp({
    email: cleanEmail,
    otpHash,
    name: cleanName,
    phone: cleanPhone,
    mode: cleanMode,
    lastSentAt: now,
    expiresAt,
  });

  console.log(`[Gmail OTP] 🔑 Dispatching ${cleanMode} OTP to: ${cleanEmail} (store: ${stored})`);

  let result = { success: false };
  try {
    result = await sendOtpEmail({ email: cleanEmail, otp });
  } catch (err) {
    console.error('[Gmail OTP Error]:', err.message);
    result = { success: false, error: err.message };
  }

  const deliveredTo = result?.deliveredTo ? normalizeEmail(result.deliveredTo) : cleanEmail;
  if (!result?.success || deliveredTo !== cleanEmail) {
    await authRepository.deleteOtp(cleanEmail);
    const rawError = result?.error || result?.reason || '';
    return res.status(502).json({
      success: false,
      email: cleanEmail,
      emailSent: false,
      error: `Could not send OTP to ${cleanEmail}. ${rawError || 'Please verify GMAIL_USER and GMAIL_APP_PASSWORD configuration and try again.'}`,
    });
  }

  return res.json({
    success: true,
    message: `Verification OTP sent to ${cleanEmail}`,
    email: cleanEmail,
    emailSent: true,
    retryAfter: Math.ceil(OTP_COOLDOWN_MS / 1000),
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
  });
});

/**
 * Verify 6-Digit OTP, persist user in MongoDB, and issue signed session token
 */
authRouter.post('/api/auth/verify-otp', async (req, res) => {
  const { email, otp, name, phone } = req.body || {};
  const cleanEmail = normalizeEmail(email);
  const cleanOtp = String(otp || '').trim();

  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid Gmail / email address.' });
  }
  if (!/^\d{6}$/.test(cleanOtp)) {
    return res.status(400).json({ success: false, error: 'Please enter the 6-digit numeric verification code.' });
  }

  const entry = await authRepository.getOtp(cleanEmail);
  if (!entry) {
    return res.status(400).json({
      success: false,
      error: 'No active OTP found for this email. Please request a new code.',
    });
  }

  if (Date.now() > new Date(entry.expiresAt).getTime()) {
    await authRepository.deleteOtp(cleanEmail);
    return res.status(400).json({
      success: false,
      error: 'Verification code expired (valid for 10 minutes). Please request a new code.',
    });
  }

  if ((entry.attempts || 0) >= OTP_MAX_ATTEMPTS) {
    await authRepository.deleteOtp(cleanEmail);
    return res.status(429).json({
      success: false,
      error: 'Too many incorrect attempts. For security, this code was invalidated. Please request a new code.',
    });
  }

  const expectedBuffer = Buffer.from(String(entry.otpHash), 'hex');
  const candidateBuffer = Buffer.from(hashOtp(cleanEmail, cleanOtp), 'hex');
  const isMatch =
    expectedBuffer.length === candidateBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, candidateBuffer);

  if (!isMatch) {
    const attempts = await authRepository.incrementOtpAttempts(cleanEmail);
    const remaining = Math.max(0, OTP_MAX_ATTEMPTS - attempts);
    if (remaining === 0) {
      await authRepository.deleteOtp(cleanEmail);
      return res.status(429).json({
        success: false,
        error: 'Too many incorrect attempts. For security, this code was invalidated. Please request a new code.',
      });
    }
    return res.status(400).json({
      success: false,
      error: `Invalid 6-digit verification code. (${remaining} attempts remaining before lockout)`,
    });
  }

  // One-time use: immediately remove verified OTP
  await authRepository.deleteOtp(cleanEmail);

  const user = await authRepository.upsertUser({
    email: cleanEmail,
    name: name || entry.name || '',
    phone: phone || entry.phone || '',
  });

  const token = generateAuthToken(user);

  return res.json({
    success: true,
    message: 'Verification successful. Welcome to Aanur Textile!',
    user,
    token,
    isAdmin: false,
    redirect: '/profile',
  });
});

/**
 * Admin Password Login (no OTP required; guarded by ADMIN_PASSWORD env var)
 */
authRouter.post('/api/auth/admin-login', (req, res) => {
  const clientIp = req.ip || req.headers['x-forwarded-for'] || 'client';
  if (!checkRateLimit(`admin-login:${clientIp}`, 8, 10 * 60 * 1000)) {
    return res.status(429).json({
      success: false,
      error: 'Too many password attempts. Please wait a few minutes and try again.',
    });
  }

  if (!getConfiguredAdminPassword()) {
    return res.status(503).json({
      success: false,
      error: 'ADMIN_PASSWORD is not configured on the server. Add ADMIN_PASSWORD in your environment variables and redeploy.',
    });
  }

  const { password } = req.body || {};
  if (!verifyAdminPassword(String(password || ''))) {
    return res.status(401).json({
      success: false,
      error: 'Incorrect admin password.',
    });
  }

  const adminUser = {
    name: 'Aanur Admin',
    email: process.env.STORE_ADMIN_EMAIL || 'admin@aanurtextile.com',
    role: 'admin',
    isAdmin: true,
  };
  const token = generateAuthToken(adminUser, 24 * 60 * 60 * 1000); // 24h admin session

  return res.json({
    success: true,
    token,
    user: adminUser,
  });
});

/**
 * Verify Current Session / Token & return latest persisted profile
 */
authRouter.get('/api/auth/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const tokenUser = verifyAuthToken(token);
  if (!tokenUser) {
    return res.status(401).json({ success: false, error: 'Not authenticated or token expired.' });
  }

  const persisted = await authRepository.getUserByEmail(normalizeEmail(tokenUser.email));
  return res.json({
    success: true,
    user: persisted || tokenUser,
  });
});

export default authRouter;
