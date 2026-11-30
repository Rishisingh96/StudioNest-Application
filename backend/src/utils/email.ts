import nodemailer from 'nodemailer';

export interface EmailOptions {
  email: string;
  subject: string;
  message: string;
}

export const sendEmail = async ({ email, subject, message }: EmailOptions): Promise<boolean> => {
  try {
    if (!process.env.GMAIL_USER || !process.env.GMAIL_PASS) {
      console.warn('[EmailService] GMAIL_USER or GMAIL_PASS not configured. Skipping email dispatch.');
      return false;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS,
      },
    });

    const mailOptions = {
      from: `"StudioNest Support" <${process.env.GMAIL_USER}>`,
      to: email,
      subject,
      html: message,
    };

    await transporter.sendMail(mailOptions);
    console.log(`[EmailService] Email successfully sent to ${email}`);
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[EmailService] Failed to send email to ${email}: ${errorMessage}`);
    return false;
  }
};
