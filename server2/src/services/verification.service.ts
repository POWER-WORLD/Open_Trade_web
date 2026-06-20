import { otpService } from './otp.service';
import { emailService } from './email.service';
import { otpConfig } from '../config/otp.config';
import { logger } from '../config/logger';

export const verificationService = {
  /**
   * Generates, stores, and sends a verification OTP to the target email.
   */
  async sendVerificationOtp(
    email: string,
    purpose: 'signup' | 'login' | 'password_reset' | 'email_change',
    userId?: string
  ): Promise<void> {
    // 1. Generate & store OTP (checks cooldown & resend limits internally)
    const { code, expiresAt } = await otpService.generateAndStoreOtp(email, purpose, userId);

    // 2. Map purpose to descriptive text
    let purposeText = 'signup';
    let subject = 'Verify your email - openedtrade';
    if (purpose === 'password_reset') {
      purposeText = 'password reset';
      subject = 'Reset your password - openedtrade';
    } else if (purpose === 'login') {
      purposeText = 'secure login';
      subject = 'Your login verification code - openedtrade';
    } else if (purpose === 'email_change') {
      purposeText = 'email address update';
      subject = 'Verify your new email - openedtrade';
    }

    // 3. Generate HTML email content
    const html = getEmailHtmlTemplate(code, otpConfig.expiresMinutes, purposeText);
    const text = `Your verification code is: ${code}. This code is valid for ${otpConfig.expiresMinutes} minutes. Never share this code with anyone.`;

    // 4. Send email through EmailService (handles retries and caching internally)
    await emailService.sendEmail({
      to: email,
      subject,
      html,
      text,
    });

    logger.info(`Verification OTP sent successfully to ${email} for purpose: ${purpose}`);
  },

  /**
   * Verifies the user-supplied OTP.
   */
  async verifyOtpCode(
    email: string,
    purpose: 'signup' | 'login' | 'password_reset' | 'email_change',
    code: string
  ): Promise<boolean> {
    return otpService.verifyOtp(email, purpose, code);
  },

  /**
   * Checks if an email was verified for the given purpose.
   */
  async isEmailVerified(
    email: string,
    purpose: 'signup' | 'login' | 'password_reset' | 'email_change'
  ): Promise<boolean> {
    return otpService.isEmailVerified(email, purpose);
  },

  /**
   * Consumes/clears the verified records.
   */
  async consumeVerifiedOtp(
    email: string,
    purpose: 'signup' | 'login' | 'password_reset' | 'email_change'
  ): Promise<void> {
    return otpService.consumeVerifiedOtp(email, purpose);
  },
};

/**
 * Premium, responsive HTML template generator for OTP emails.
 */
function getEmailHtmlTemplate(otpCode: string, expiresMinutes: number, purposeText: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email</title>
  <style>
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background-color: #f8fafc;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #f8fafc;
      padding: 40px 0;
    }
    .container {
      max-width: 580px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 16px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
      overflow: hidden;
    }
    .header {
      background-color: #1e293b;
      padding: 32px;
      text-align: center;
    }
    .logo {
      font-size: 28px;
      font-weight: 800;
      color: #eab308;
      text-decoration: none;
      letter-spacing: -0.02em;
    }
    .content {
      padding: 40px 32px;
    }
    h2 {
      font-size: 20px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 0;
      margin-bottom: 16px;
    }
    p {
      font-size: 15px;
      line-height: 1.6;
      color: #475569;
      margin-top: 0;
      margin-bottom: 24px;
    }
    .otp-container {
      background-color: #f1f5f9;
      border-radius: 12px;
      padding: 24px;
      text-align: center;
      margin-bottom: 28px;
    }
    .otp-code {
      font-family: "Courier New", Courier, monospace;
      font-size: 36px;
      font-weight: 800;
      letter-spacing: 6px;
      color: #eab308;
      background-color: #1e293b;
      display: inline-block;
      padding: 12px 24px;
      border-radius: 8px;
      margin: 0;
    }
    .expiry {
      font-size: 13px;
      color: #64748b;
      margin-top: 12px;
      margin-bottom: 0;
      font-weight: 500;
    }
    .divider {
      height: 1px;
      background-color: #e2e8f0;
      margin: 32px 0;
    }
    .warning {
      font-size: 13px;
      line-height: 1.5;
      color: #b91c1c;
      background-color: #fef2f2;
      border-left: 4px solid #ef4444;
      padding: 12px 16px;
      border-radius: 4px;
      margin-bottom: 24px;
    }
    .footer {
      background-color: #f8fafc;
      padding: 24px 32px;
      text-align: center;
      border-top: 1px solid #e2e8f0;
    }
    .footer-text {
      font-size: 12px;
      color: #94a3b8;
      margin: 0;
      line-height: 1.5;
    }
    .footer-links {
      margin-top: 12px;
    }
    .footer-link {
      font-size: 12px;
      color: #eab308;
      text-decoration: none;
      font-weight: 600;
      margin: 0 8px;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <a href="https://openedtrade.com" class="logo">openedtrade</a>
      </div>
      <div class="content">
        <h2>Verify Your Action</h2>
        <p>Hello,</p>
        <p>We received a request to perform a <strong>${purposeText}</strong> action on your account. Please use the verification code below to authorize this request:</p>
        <div class="otp-container">
          <div class="otp-code">${otpCode}</div>
          <p class="expiry">Valid for ${expiresMinutes} minutes • One-time use only</p>
        </div>
        <div class="warning">
          <strong>Security Warning:</strong> Never share this code with anyone. Our support staff will never ask for your verification code or password.
        </div>
        <p>If you did not request this verification, please ignore this email. Your account remains secure.</p>
        <div class="divider"></div>
        <p style="font-size: 13px; margin-bottom: 0;">Need help? Contact our support team at <a href="mailto:support@openedtrade.com" style="color: #eab308; text-decoration: none; font-weight: 600;">support@openedtrade.com</a></p>
      </div>
      <div class="footer">
        <p class="footer-text">© 2026 openedtrade. All rights reserved.</p>
        <p class="footer-text" style="margin-top: 4px;">You received this email because a verification request was made from this address.</p>
        <div class="footer-links">
          <a href="#" class="footer-link">Privacy Policy</a>
          <a href="#" class="footer-link">Terms of Service</a>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}
