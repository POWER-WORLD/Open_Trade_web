import { OtpPurpose } from './email.types';

interface EmailTemplateResult {
  subject: string;
  html: string;
  text: string;
}

/**
 * Returns a custom subject, HTML template, and fallback text based on purpose and OTP details.
 */
export function getOtpTemplate(otp: string, purpose: OtpPurpose, expiresMinutes: number): EmailTemplateResult {
  let purposeText = '';
  let subject = '';

  switch (purpose) {
    case 'signup':
      purposeText = 'complete your signup registration';
      subject = 'Verify your email - OpenTrade';
      break;
    case 'login':
      purposeText = 'log in to your account';
      subject = 'Your login verification code - OpenTrade';
      break;
    case 'forgot_password':
      purposeText = 'reset your account password';
      subject = 'Reset your password - OpenTrade';
      break;
    case 'email_verification':
      purposeText = 'verify and update your email address';
      subject = 'Verify your email address - OpenTrade';
      break;
    default:
      purposeText = 'verify your action';
      subject = 'Verification Code - OpenTrade';
  }

  const text = `Your verification code is: ${otp}. This code is valid for ${expiresMinutes} minutes. Never share this code with anyone.`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body {
      font-family: 'Outfit', 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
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
      background-color: #0f172a;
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
      background-color: #0f172a;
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
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <a href="https://openedtrade.com" class="logo">opentrade</a>
      </div>
      <div class="content">
        <h2>Verify Your Email Address</h2>
        <p>Hello,</p>
        <p>We received a request to <strong>${purposeText}</strong>. Please use the verification code below to authorize this action:</p>
        <div class="otp-container">
          <div class="otp-code">${otp}</div>
          <p class="expiry">Valid for ${expiresMinutes} minutes • One-time use only</p>
        </div>
        <div class="warning">
          <strong>Security Warning:</strong> Never share this code with anyone. OpenTrade support staff will never ask for your verification code or password.
        </div>
        <p>If you did not request this verification, please ignore this email. Your account remains secure.</p>
        <div class="divider"></div>
        <p style="font-size: 13px; margin-bottom: 0;">Need help? Contact our support team at <a href="mailto:support@openedtrade.com" style="color: #eab308; text-decoration: none; font-weight: 600;">support@openedtrade.com</a></p>
      </div>
      <div class="footer">
        <p class="footer-text">© 2026 OpenTrade. All rights reserved.</p>
        <p class="footer-text" style="margin-top: 4px;">You received this email because a verification request was made from this address.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;

  return { subject, html, text };
}
