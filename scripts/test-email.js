import { sendOrderEmail, isGmailConfigured, verifyGmailSmtp } from '../server/email.js';
import dotenv from 'dotenv';

dotenv.config();

console.log('\n📧 Testing Gmail SMTP Email Service for Aanur Textile...\n');

if (!isGmailConfigured()) {
  console.log('⚠️  GMAIL_USER or GMAIL_APP_PASSWORD is not configured in .env');
  console.log('Generate a 16-character Google App Password in your Google Account security settings.');
  console.log('Then add to .env:');
  console.log('GMAIL_USER=your-email@gmail.com');
  console.log('GMAIL_APP_PASSWORD=your-16-char-app-password\n');
  process.exit(1);
}

const sampleOrder = {
  orderRef: `AT-${Math.floor(100000 + Math.random() * 900000)}`,
  firstName: 'Aanur',
  lastName: 'Customer',
  email: process.env.STORE_ADMIN_EMAIL || 'customer@example.com',
  phone: '+91 4257 245000',
  street: '1/367 Merkuthottam, Palayakottai',
  city: 'Nathakadaiyur',
  postalCode: '638108',
  total: 1248,
  paymentMethod: 'Cash on Delivery',
  items: [
    { name: 'Geometric Check Bedsheet', size: 'Queen', quantity: 1, price: 599 },
    { name: 'Red Check Bedsheet', size: 'King', quantity: 1, price: 649 },
  ],
};

async function run() {
  const check = await verifyGmailSmtp();
  if (!check.ok) {
    console.log('\n❌ Gmail SMTP login check failed:', check.error);
    process.exit(1);
  }
  console.log(`✓ Gmail SMTP verified for ${check.user}`);

  const result = await sendOrderEmail(sampleOrder);
  if (result.success) {
    console.log('\n🎉 Test email sent successfully to your Gmail!');
    console.log(`• Order Reference: #${sampleOrder.orderRef}`);
    console.log(`• Email ID:        ${result.id}`);
    console.log(`• Delivery Window: 7 to 14 days\n`);
  } else {
    console.log('\n❌ Failed to send email:', result.error || result.reason);
  }
}

run();
