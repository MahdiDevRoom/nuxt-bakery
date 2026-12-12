
import nodemailer from 'nodemailer';
import env from '../configs/env.js';

// --- Transporter ----------------------------------------
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: env.GOOGLE_EMAIL,
    pass: env.GOOGLE_APP_PASSWORD,
  },
});

// --- Send Email -----------------------------------------
export const sendEmail = async ({ to, subject, text, html }) => {
  return await transporter.sendMail({
    from: env.GOOGLE_EMAIL,
    to,
    subject,
    text,
    html,
  });
};

export default transporter;