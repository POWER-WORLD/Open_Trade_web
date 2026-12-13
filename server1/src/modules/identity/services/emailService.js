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

      return;
    }

    try {
      await this.transporter.sendMail(mailOptions);

    } catch (error) {

      throw error;
    }
  }

  async sendWorkforceOnboardingEmail({
    to,
    fullName,
    employeeId,
    temporaryPassword,
    role,
    shopName,
    isReissue = false,
  }) {
    if (!to || !temporaryPassword || !employeeId) {
      return { dispatched: false, reason: 'missing_recipient_or_credentials' };
    }

    if (!emailConfig.smtp.auth.user || !emailConfig.smtp.auth.pass) {
      return { dispatched: false, reason: 'smtp_not_configured' };
    }

    const roleLabel = role === 'service-executor' ? 'Service Executor' : 'Delivery Agent';
    const portalUrl = process.env.DELIVERY_FRONTEND_URL || 'http://localhost:3003';
    const subject = isReissue
      ? `Your New Single-Use Temporary Password (${employeeId}) - OpenTrade`
      : `Welcome to OpenTrade Workforce (${employeeId}) - Account Approved`;

    const bodyText = [
      `Hello ${fullName || roleLabel},`,
      '',
      isReissue
        ? `Your temporary password for ${shopName || 'OpenTrade'} has been re-issued.`
        : `Your ${roleLabel} application for ${shopName || 'OpenTrade'} has been approved!`,
      `Employee ID: ${employeeId}`,
      `Single-Use Temporary Password: ${temporaryPassword}`,
      '',
      `Sign in at: ${portalUrl}/login`,
      'Note: This temporary password can only be used ONCE to sign in. You will be required to set a permanent password immediately after signing in.',
    ].join('\n');

    const mailOptions = {
      from: emailConfig.smtp.from,
      to,
      subject,
      text: bodyText,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="color: #0f172a;">${isReissue ? 'Temporary Password Re-issued' : 'Workforce Account Approved'}</h2>
          <p>Hello <strong>${fullName || roleLabel}</strong>,</p>
          <p>${
            isReissue
              ? `A new single-use temporary password has been generated for your ${roleLabel} account${shopName ? ` with <strong>${shopName}</strong>` : ''}.`
              : `Your ${roleLabel} application${shopName ? ` for <strong>${shopName}</strong>` : ''} has been verified and activated.`
          }</p>
          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Employee ID:</strong> <code>${employeeId}</code></p>
            <p style="margin: 4px 0;"><strong>Single-Use Temporary Password:</strong> <code>${temporaryPassword}</code></p>
          </div>
          <p style="color: #b45309; font-size: 13px;"><strong>Security Notice:</strong> This temporary password works only once. After signing in at <a href="${portalUrl}/login">${portalUrl}/login</a>, you must set a permanent password immediately.</p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      return { dispatched: true };
    } catch (error) {
      console.warn('[EmailService] Failed to send workforce onboarding email:', error?.message || error);
      return { dispatched: false, reason: error?.message || 'smtp_send_failed' };
    }
  }
}
