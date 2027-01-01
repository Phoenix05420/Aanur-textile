import express from 'express';
import { enquiryRepository } from '../repositories/enquiryRepository.js';
import { sendEnquiryAdminEmail } from '../email.js';

export const enquiriesRouter = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

enquiriesRouter.post('/api/enquiries', async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const topic = String(body.topic || 'General Enquiry').trim() || 'General Enquiry';
    const message = String(body.message || '').trim();

    if (!name || !email || !EMAIL_REGEX.test(email) || !message) {
      return res.status(400).json({
        success: false,
        error: 'Please enter your name, a valid email address, and your message.',
      });
    }

    const payload = { name, email, phone, topic, message };
    const savedResult = await enquiryRepository.create(payload);

    let adminEmailSent = false;
    let emailError = null;
    try {
      const emailRes = await sendEnquiryAdminEmail(payload);
      adminEmailSent = Boolean(emailRes.success);
      if (!emailRes.success) {
        emailError = emailRes.error || emailRes.reason || 'Failed to send admin notification email.';
      }
    } catch (mailErr) {
      emailError = mailErr.message;
      console.error('[Enquiry Admin Email Exception]:', mailErr.message);
    }

    if (!savedResult.savedToMongo && !adminEmailSent) {
      return res.status(502).json({
        success: false,
        savedToMongo: false,
        adminEmailSent: false,
        error: emailError || 'Could not deliver your enquiry right now. Please call or email us directly.',
      });
    }

    return res.status(201).json({
      success: true,
      id: savedResult.id || null,
      savedToMongo: Boolean(savedResult.savedToMongo),
      adminEmailSent,
      ...(emailError ? { emailWarning: emailError } : {}),
    });
  } catch (err) {
    console.error('Enquiries route error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default enquiriesRouter;
