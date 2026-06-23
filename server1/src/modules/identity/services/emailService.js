import nodemailer from 'nodemailer';
import { emailConfig } from '../../../config/email.config.js';

export class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: emailConfig.smtp.host,
      port: emailConfig.smtp.port,
      secure: emailConfig.smtp.secure,
      auth: emailConfig.smtp.auth
    });
  }

  async sendVerificationEmail(to, otp, purpose = 'registration_email') {
    let subject = 'Verify Your Email Address - Open Trade';
    let title = 'Verify Your Email Address';
    let bodyText = 'Thank you for registering on Open Trade. Please use the following 6-digit One-Time Password (OTP) to complete your verification:';

    if (purpose === 'profile_email_change') {
      subject = 'Verify Your New Email Address - Open Trade';
      title = 'Verify Your New Email Address';
      bodyText = 'You requested to update your email address on Open Trade. Please use the following 6-digit One-Time Password (OTP) to verify and confirm this change:';
    } else if (purpose === 'forgot_password_email') {
      subject = 'Reset Your Password - Open Trade';
      title = 'Reset Your Password';
      bodyText = 'We received a request to reset your password on Open Trade. Please use the following 6-digit One-Time Password (OTP) to complete the reset process:';
    }

    const mailOptions = {
      from: emailConfig.smtp.from,
      to,
      subject,
      text: `${bodyText} ${otp}. It will expire in 10 minutes.`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #2563eb; text-align: center;">${title}</h2>
          <p>${bodyText}</p>
          <div style="font-size: 32px; font-weight: bold; text-align: center; letter-spacing: 4px; color: #1e3a8a; margin: 30px 0; background-color: #f3f4f6; padding: 15px; border-radius: 6px;">
            ${otp}
          </div>
          <p>This code is valid for <strong>10 minutes</strong>. If you did not request this code, please ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
          <p style="font-size: 12px; color: #6b7280; text-align: center;">Open Trade Marketplace</p>
        </div>
      `
    };

    if (!emailConfig.smtp.auth.user || !emailConfig.smtp.auth.pass) {
      console.warn('SMTP credentials not fully configured (SMTP_USER and SMTP_PASSWORD are required). Logging verification email details instead:');
      console.warn(`[EMAIL SENT] To: ${to} | OTP: ${otp}`);
      return;
    }

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Verification email sent successfully to ${to}`);
    } catch (error) {
      console.error('Error sending verification email via Nodemailer:', error);
      throw error;
    }
  }
}
