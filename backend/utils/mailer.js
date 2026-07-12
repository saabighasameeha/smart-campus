const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return transporter;
}

async function sendMail({ to, subject, html }) {
  const recipients = Array.isArray(to) ? to.filter(Boolean) : [to].filter(Boolean);
  const t = getTransporter();
  if (!t || recipients.length === 0) {
    console.log(`[Email skipped - SMTP not configured] To: ${recipients.join(', ')} | Subject: ${subject}`);
    return { skipped: true };
  }
  try {
    await t.sendMail({
      from: `"Smart Campus" <${process.env.SMTP_USER}>`,
      to: recipients,
      subject,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error('Email send failed:', err.message);
    return { sent: false, error: err.message };
  }
}

module.exports = { sendMail };
