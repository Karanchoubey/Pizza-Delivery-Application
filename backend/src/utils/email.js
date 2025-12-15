const nodemailer = require('nodemailer');

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  } else {
    transporter = nodemailer.createTransport({
      jsonTransport: true
    });
    console.warn('SMTP not configured; emails will be logged to console');
  }

  return transporter;
};

const sendEmail = async ({ to, subject, text, html }) => {
  const mailer = getTransporter();
  const from = process.env.EMAIL_FROM || 'no-reply@pizzashop.local';
  const info = await mailer.sendMail({ from, to, subject, text, html });
  if (process.env.SMTP_HOST === undefined) {
    console.log('Email payload', info.message);
  }
  return info;
};

module.exports = { sendEmail };




