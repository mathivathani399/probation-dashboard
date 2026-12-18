import nodemailer from 'nodemailer';

interface EmailParams {
  to: string;
  subject: string;
  html: string;
  cc?: string[];
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendEmail = async (params: EmailParams): Promise<void> => {
  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.warn('Email not configured, skipping send');
      return;
    }

    await transporter.sendMail({
      from: `Bizom Probation System <${process.env.SMTP_USER}>`,
      to: params.to,
      cc: params.cc,
      subject: params.subject,
      html: params.html,
    });

    console.log(`Email sent to ${params.to}: ${params.subject}`);
  } catch (error) {
    console.error('Email send error:', error);
    throw error;
  }
};
