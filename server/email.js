import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { store } from '../shared/catalog.js';

dotenv.config();

const adminEmail = process.env.STORE_ADMIN_EMAIL;

const gmailUser = (process.env.GMAIL_USER || '').trim().replace(/^["']|["']$/g, '');
const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').trim().replace(/^["']|["']$/g, '');

export function isGmailConfigured() {
  return Boolean(
    gmailUser &&
    gmailPass &&
    gmailUser.includes('@') &&
    gmailPass.trim().length >= 8 &&
    !gmailPass.includes('your-16-char-app-password')
  );
}

export function isEmailConfigured() {
  return isGmailConfigured();
}

/**
 * Escape HTML entities to prevent Stored HTML / Phishing Injection in email clients
 */
export function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let cachedGmailTransporter = null;
function getGmailTransporter() {
  if (!isGmailConfigured()) return null;
  if (!cachedGmailTransporter) {
    cachedGmailTransporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: gmailUser.trim(),
        pass: gmailPass.replace(/\s+/g, '').trim(),
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return cachedGmailTransporter;
}

export async function verifyGmailSmtp() {
  if (!isGmailConfigured()) {
    return { ok: false, error: 'GMAIL_USER or GMAIL_APP_PASSWORD is not configured.' };
  }
  try {
    const transporter = getGmailTransporter();
    await transporter.verify();
    return { ok: true, user: gmailUser.trim() };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/**
 * Gmail SMTP email dispatcher (Nodemailer) -> Delivers directly to the exact recipient(s).
 */
async function sendSafeEmail({ to, subject, html, text, replyTo }) {
  const recipients = Array.isArray(to) ? to.filter(Boolean) : [to].filter(Boolean);
  if (recipients.length === 0) {
    return { success: false, reason: 'No recipients provided' };
  }

  if (!isGmailConfigured()) {
    console.log('[Gmail SMTP] ⚠️ GMAIL_USER or GMAIL_APP_PASSWORD is not configured in .env.');
    return {
      success: false,
      error: 'Gmail SMTP is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD.',
      reason: 'Gmail SMTP not configured',
      provider: 'gmail',
    };
  }

  try {
    const transporter = getGmailTransporter();
    const senderAddress = `"Aanur Textile" <${gmailUser.trim()}>`;

    const info = await transporter.sendMail({
      from: senderAddress,
      to: recipients.join(', '),
      ...(replyTo ? { replyTo } : {}),
      subject,
      ...(text ? { text } : {}),
      html,
    });

    console.log(`[Gmail SMTP] ✅ Email delivered to ${recipients.join(', ')}! MessageID: ${info.messageId}`);
    return { success: true, id: info.messageId, deliveredTo: recipients[0], provider: 'gmail' };
  } catch (err) {
    console.error('[Gmail SMTP Exception]:', err.message);
    return { success: false, error: err.message, provider: 'gmail' };
  }
}

/**
 * 1. Send Login / Registration 6-Digit OTP Email
 */
export async function sendOtpEmail({ email, otp }) {
  const recipient = String(email || '').trim().toLowerCase();
  if (!recipient || !recipient.includes('@')) {
    return { success: false, error: 'Valid recipient email is required.' };
  }

  console.log(`\n[OTP Email] 📨 Sending 6-digit login OTP strictly to: ${recipient}`);

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Your Aanur Textile Login OTP</title>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f7f5ef; margin: 0; padding: 24px; color: #292721;">
      <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #eee5da;">
        
        <!-- Header -->
        <div style="background-color: #292721; padding: 28px 24px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0; font-size: 24px; font-weight: 600; letter-spacing: 0.5px;">Aanur Textile</h1>
          <p style="margin: 4px 0 0; font-size: 12px; color: #c4baa9; letter-spacing: 1px; text-transform: uppercase;">Factory Direct · Nathakadaiyur</p>
        </div>

        <!-- Body -->
        <div style="padding: 32px 28px; text-align: center;">
          <h2 style="margin: 0 0 8px; font-size: 20px; color: #292721;">Your Sign-In Verification Code</h2>
          <p style="margin: 0 0 24px; font-size: 14.5px; color: #666; line-height: 1.5;">
            Use the 6-digit verification code below to access your Aanur Textile account:
          </p>

          <!-- OTP Code Box -->
          <div style="background-color: #fbf9f5; border: 2px dashed #b76b52; border-radius: 10px; padding: 18px 24px; margin: 0 auto 24px; display: inline-block;">
            <span style="font-family: monospace; font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #b76b52;">${otp}</span>
          </div>

          <p style="margin: 0 0 16px; font-size: 13px; color: #888;">
            ⏰ <strong>Valid for 10 minutes.</strong> Do not share this code with anyone.
          </p>

          <div style="margin-top: 24px; padding-top: 18px; border-top: 1px solid #eee5da; font-size: 12px; color: #999; line-height: 1.5; text-align: left;">
            If you did not request this verification code, you can safely ignore this email. No changes will be made to your account.
          </div>
        </div>

        <!-- Footer -->
        <div style="background-color: #faf7f2; padding: 14px; text-align: center; font-size: 11.5px; color: #aaa;">
          © 2026 Aanur Textile, Nathakadaiyur, Tamil Nadu · Pure Cotton & Handcrafted Weaves
        </div>
      </div>
    </body>
    </html>
  `;

  const plainText = [
    'Aanur Textile — Verification Code',
    '',
    `Your 6-digit verification code is: ${otp}`,
    '',
    'Valid for 10 minutes. Do not share this code with anyone.',
    'If you did not request this code, you can safely ignore this email.',
  ].join('\n');

  return sendSafeEmail({
    to: [recipient],
    subject: `${otp} is your Aanur Textile verification code`,
    text: plainText,
    html: htmlContent,
  });
}

/**
 * 2. Send Customer Order Confirmation Email with "Confirm Order" Button
 */
export async function sendOrderCustomerEmail(order, confirmUrl) {
  if (!order.email) return { success: false, reason: 'No customer email' };

  const safeOrderRef = escapeHtml(order.orderRef);
  const safeFirstName = escapeHtml(order.firstName || 'Artisan Customer');
  const safeLastName = escapeHtml(order.lastName || '');
  const safeEmail = escapeHtml(order.email);
  const safePhone = escapeHtml(order.phone || 'Provided at checkout');
  const safeStreet = escapeHtml(order.street);
  const safeCity = escapeHtml(order.city);
  const safePostalCode = escapeHtml(order.postalCode);
  const safePaymentMethod = escapeHtml(order.paymentMethod || 'Cash on Delivery (COD)');
  const safeCoupon = escapeHtml(order.couponCode || 'BESTOFFER');

  const itemsHtml = (order.items || []).map((item) => {
    const colorLabel = item.color ? ` · Color: ${escapeHtml(item.color)}` : '';
    return `
    <tr style="border-bottom: 1px solid #eaeaea;">
      <td style="padding: 12px 8px; font-weight: 500; color: #222;">
        ${escapeHtml(item.name)}
        <div style="font-size: 12px; color: #777;">Size: ${escapeHtml(item.size || 'Standard')}${colorLabel} · Qty: ${Number(item.quantity || 1)}</div>
      </td>
      <td style="padding: 12px 8px; text-align: center; color: #555;">${Number(item.quantity || 1)}</td>
      <td style="padding: 12px 8px; text-align: right; font-weight: 600; color: #222;">₹${(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString('en-IN')}</td>
    </tr>
  `;
  }).join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Thank you for your order #${safeOrderRef}</title>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f7f5ef; margin: 0; padding: 24px; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06); border: 1px solid #eee5da;">
        
        <!-- Header -->
        <div style="background-color: #292721; padding: 32px 24px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0; font-size: 26px; font-weight: 600; letter-spacing: 0.5px;">Aanur Textile</h1>
          <p style="margin: 6px 0 0; font-size: 13px; color: #c4baa9; letter-spacing: 1px; text-transform: uppercase;">Comfort, Considered · Nathakadaiyur</p>
        </div>

        <!-- Body -->
        <div style="padding: 32px 28px;">
          <h2 style="margin: 0 0 12px; font-size: 22px; color: #1a1a1a;">Thank you for your order, ${safeFirstName}!</h2>
          <p style="margin: 0 0 20px; font-size: 15px; color: #555; line-height: 1.5;">
            We've received your order and are preparing your pure cotton bedsheets for factory-direct dispatch from our workshop in Nathakadaiyur, Tamil Nadu.
          </p>

          <!-- Primary Call-to-Action: Confirm Order Button -->
          ${confirmUrl ? `
          <div style="background: linear-gradient(135deg, #fbf7f4 0%, #f4ede4 100%); border: 1.5px solid #d4c5b3; border-radius: 10px; padding: 22px; text-align: center; margin-bottom: 26px;">
            <div style="font-size: 15px; font-weight: 600; color: #292721; margin-bottom: 12px;">Final Step: Please Confirm Your Order</div>
            <a href="${encodeURI(confirmUrl)}" style="background-color: #2c4226; color: #ffffff; padding: 13px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; display: inline-block; box-shadow: 0 3px 10px rgba(44,66,38,0.25);">
              ✓ Confirm Order Now
            </a>
            <div style="font-size: 12.5px; color: #777; margin-top: 12px; line-height: 1.4;">
              ⚡ <strong>Automatic Verification:</strong> In case you don’t see this email, our workshop automation will automatically verify and schedule your order for weaving after <strong>30 minutes</strong>.
            </div>
          </div>
          ` : ''}

          <!-- Delivery Highlight Card -->
          <div style="background-color: #f4f6f1; border-left: 4px solid #4a6741; padding: 16px; border-radius: 6px; margin-bottom: 24px;">
            <div style="font-weight: 700; font-size: 15px; color: #2c4226;">Estimated Doorstep Delivery: 7 to 14 days</div>
            <div style="font-size: 13px; color: #555; margin-top: 4px;">Free factory-direct delivery across Tamil Nadu. Carefully inspected before dispatch.</div>
          </div>

          <!-- Order Summary Details -->
          <div style="background-color: #fafafa; border: 1px solid #eaeaea; border-radius: 8px; padding: 18px; margin-bottom: 24px;">
            <div style="font-size: 13px; color: #888; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">Order Details</div>
            <div style="font-size: 16px; font-weight: 600; color: #111; margin-bottom: 12px;">Reference: #${safeOrderRef}</div>
            
            <div style="font-size: 14px; color: #444; line-height: 1.6;">
              <strong>Customer:</strong> ${safeFirstName} ${safeLastName}<br>
              <strong>Email:</strong> ${safeEmail}<br>
              <strong>Phone:</strong> ${safePhone}<br>
              <strong>Shipping Address:</strong> ${safeStreet}, ${safeCity} - ${safePostalCode}<br>
              <strong>Payment Method:</strong> ${safePaymentMethod}
            </div>
          </div>

          <!-- Items Table -->
          <h3 style="margin: 0 0 12px; font-size: 16px; color: #222;">Items Ordered</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            <thead>
              <tr style="border-bottom: 2px solid #eaeaea; text-align: left; font-size: 12px; color: #888; text-transform: uppercase;">
                <th style="padding: 8px;">Product</th>
                <th style="padding: 8px; text-align: center;">Qty</th>
                <th style="padding: 8px; text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
            <tfoot>
              ${order.discount ? `
              <tr>
                <td colspan="2" style="padding: 8px; text-align: right; color: #b76b52; font-weight: 600;">Coupon (${safeCoupon}):</td>
                <td style="padding: 8px; text-align: right; color: #b76b52; font-weight: 600;">-₹${Number(order.discount).toLocaleString('en-IN')}</td>
              </tr>
              ` : ''}
              <tr>
                <td colspan="2" style="padding: 12px 8px; text-align: right; font-weight: 600; color: #555;">Delivery:</td>
                <td style="padding: 12px 8px; text-align: right; color: #2c4226; font-weight: 600;">Free (7-14 days)</td>
              </tr>
              <tr style="border-top: 2px solid #222;">
                <td colspan="2" style="padding: 12px 8px; text-align: right; font-size: 16px; font-weight: 700; color: #111;">Total:</td>
                <td style="padding: 12px 8px; text-align: right; font-size: 18px; font-weight: 700; color: #111;">₹${Number(order.total || 0).toLocaleString('en-IN')}</td>
              </tr>
            </tfoot>
          </table>

          <!-- Support Notice -->
          <div style="margin-top: 28px; padding-top: 20px; border-top: 1px solid #eaeaea; font-size: 13px; color: #666; line-height: 1.6;">
            <strong>Need assistance with your order?</strong><br>
            Aanur Textile Workshop · ${escapeHtml(store.address)}
          </div>
        </div>

        <!-- Footer -->
        <div style="background-color: #f7f5ef; padding: 16px; text-align: center; font-size: 12px; color: #999;">
          © 2026 Aanur Textile, Nathakadaiyur · Handcrafted doorstep delivery in 7 to 14 days
        </div>
      </div>
    </body>
    </html>
  `;

  return sendSafeEmail({
    to: order.email,
    subject: `Thank you for your order #${safeOrderRef} — Aanur Textile`,
    html: htmlContent,
  });
}

/**
 * 3. Send Server-Side Order Notification & Status Updates to Owner (STORE_ADMIN_EMAIL)
 */
export async function sendOrderOwnerEmail(order, updateType = 'new') {
  if (!adminEmail) return { success: false, reason: 'No admin email configured' };

  const safeOrderRef = escapeHtml(order.orderRef);
  const safeFirstName = escapeHtml(order.firstName || '');
  const safeLastName = escapeHtml(order.lastName || '');
  const safeEmail = escapeHtml(order.email || 'N/A');
  const safePhone = escapeHtml(order.phone || 'N/A');
  const safeStreet = escapeHtml(order.street || '');
  const safeCity = escapeHtml(order.city || '');
  const safePostalCode = escapeHtml(order.postalCode || '');
  const safePaymentMethod = escapeHtml(order.paymentMethod || 'Cash on Delivery');

  let subject = `🔔 New Order Received: #${safeOrderRef} - ₹${Number(order.total || 0).toLocaleString('en-IN')}`;
  let statusBanner = 'Awaiting Customer Confirmation (or 30m Auto-Verification)';
  let bannerColor = '#b76b52';

  if (updateType === 'customer_confirmed') {
    subject = `✅ Order Confirmed by Customer: #${safeOrderRef} (Priority Weaving)`;
    statusBanner = '✓ Verified by Customer (Click Confirmed)';
    bannerColor = '#2c4226';
  } else if (updateType === 'auto_verified') {
    subject = `⏰ Order Auto-Verified (30m): #${safeOrderRef} (Scheduled for Dispatch)`;
    statusBanner = '✓ Auto-Verified after 30 minutes (Scheduled for Loom Dispatch)';
    bannerColor = '#2c4226';
  }

  const itemsList = (order.items || []).map((i) => {
    const colorLabel = i.color ? `, Color: ${escapeHtml(i.color)}` : '';
    return `
    <li><strong>${escapeHtml(i.name)}</strong> (Size: ${escapeHtml(i.size || 'Standard')}${colorLabel}, Qty: ${Number(i.quantity || 1)}) — ₹${(Number(i.price || 0) * Number(i.quantity || 1)).toLocaleString('en-IN')}</li>
  `;
  }).join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, sans-serif; background: #fdfbf7; padding: 24px; color: #292721;">
      <div style="max-width: 600px; margin: 0 auto; background: #fff; border-radius: 10px; padding: 28px; border: 1px solid #eee5da;">
        
        <div style="font-size: 12px; font-weight: 700; color: #b76b52; letter-spacing: 1px; text-transform: uppercase;">
          Aanur Textile Workshop Order System
        </div>
        <h2 style="margin: 8px 0 16px; color: #111;">${escapeHtml(subject)}</h2>

        <div style="background-color: ${bannerColor}; color: #fff; padding: 10px 16px; border-radius: 6px; font-weight: 600; font-size: 14px; margin-bottom: 20px;">
          ${escapeHtml(statusBanner)}
        </div>

        <div style="background: #faf7f2; border: 1px solid #e6ded3; border-radius: 8px; padding: 16px; margin-bottom: 20px; font-size: 14px; line-height: 1.6;">
          <strong>Order Reference:</strong> #${safeOrderRef}<br>
          <strong>Customer Name:</strong> ${safeFirstName} ${safeLastName}<br>
          <strong>Email:</strong> ${safeEmail}<br>
          <strong>Phone:</strong> ${safePhone}<br>
          <strong>Delivery Address:</strong> ${safeStreet}, ${safeCity} - ${safePostalCode}<br>
          <strong>Payment:</strong> ${safePaymentMethod}<br>
          <strong>Total Amount:</strong> ₹${Number(order.total || 0).toLocaleString('en-IN')}
        </div>

        <h3 style="font-size: 15px; margin: 0 0 10px;">Ordered Items:</h3>
        <ul style="padding-left: 20px; line-height: 1.6; font-size: 14px; color: #444;">
          ${itemsList}
        </ul>

        <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #eee; font-size: 12px; color: #888;">
          Aanur Textile Automated Workshop Dispatch · Nathakadaiyur, Tamil Nadu
        </div>
      </div>
    </body>
    </html>
  `;

  return sendSafeEmail({
    to: adminEmail,
    subject,
    html: htmlContent,
  });
}

/**
 * 4. Send Contact Page Enquiry Notification to Admin (STORE_ADMIN_EMAIL / store.email)
 */
export async function sendEnquiryAdminEmail(enquiry) {
  const targetAdmin = (adminEmail || store.email || '').trim().replace(/^["']|["']$/g, '');
  if (!targetAdmin || !targetAdmin.includes('@')) {
    return { success: false, reason: 'No admin email configured' };
  }

  const safeName = escapeHtml(enquiry.name || 'Website Visitor');
  const safeEmail = escapeHtml(enquiry.email || 'Not provided');
  const safePhone = escapeHtml(enquiry.phone || 'Not provided');
  const safeTopic = escapeHtml(enquiry.topic || 'General Enquiry');
  const safeMessage = escapeHtml(enquiry.message || '').replace(/\r?\n/g, '<br>');

  const subject = `📩 New Contact Enquiry (${enquiry.topic || 'General'}): ${enquiry.name || 'Customer'}`;
  const plainText = [
    'Aanur Textile — New Contact Page Enquiry',
    '',
    `Name: ${enquiry.name || 'Website Visitor'}`,
    `Email: ${enquiry.email || 'Not provided'}`,
    `Phone: ${enquiry.phone || 'Not provided'}`,
    `Topic: ${enquiry.topic || 'General Enquiry'}`,
    '',
    'Message:',
    enquiry.message || '',
  ].join('\n');

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #f7f5ef; padding: 24px; color: #292721;">
      <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #eee5da;">
        <div style="background-color: #292721; padding: 22px 24px; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px; font-weight: 600;">New Contact Enquiry</h2>
          <p style="margin: 4px 0 0; font-size: 12px; color: #c4baa9; letter-spacing: 1px; text-transform: uppercase;">Aanur Textile Contact Page</p>
        </div>
        <div style="padding: 24px;">
          <div style="background: #faf7f2; border: 1px solid #e6ded3; border-radius: 8px; padding: 16px; margin-bottom: 18px; font-size: 14px; line-height: 1.7;">
            <strong>Name:</strong> ${safeName}<br>
            <strong>Email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a><br>
            <strong>Phone:</strong> ${safePhone}<br>
            <strong>Topic:</strong> ${safeTopic}
          </div>
          <h3 style="margin: 0 0 8px; font-size: 15px; color: #292721;">Message</h3>
          <div style="background: #fffefa; border-left: 3px solid #9d5a43; padding: 12px 16px; font-size: 14px; line-height: 1.6; color: #333;">
            ${safeMessage}
          </div>
          <p style="margin: 18px 0 0; font-size: 12.5px; color: #777;">
            Tip: Click <strong>Reply</strong> in Gmail to respond directly to ${safeEmail}.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendSafeEmail({
    to: [targetAdmin],
    subject,
    text: plainText,
    html: htmlContent,
    replyTo: enquiry.email || undefined,
  });
}

/**
 * Backward compatible entry point for placing an order
 */
export async function sendOrderEmail(order, confirmUrl = '') {
  // 1. Send customer email
  const customerResult = await sendOrderCustomerEmail(order, confirmUrl);

  // 2. Send owner notification email
  const ownerResult = await sendOrderOwnerEmail(order, 'new');

  return {
    success: customerResult.success || ownerResult.success,
    customerId: customerResult.id,
    ownerId: ownerResult.id,
  };
}
