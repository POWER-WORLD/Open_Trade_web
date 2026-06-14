import { env } from '../../../config/env.js';

const OTP_EXPIRY_MINUTES = 10;

const generateOtp = () => `${Math.floor(100000 + Math.random() * 900000)}`;

export class OtpService {
  constructor({ otpCodeModel }) {
    this.otpCodeModel = otpCodeModel;
  }

  async issueOtp({ identifier, purpose, metadata = {} }) {
    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await this.otpCodeModel.deleteMany({ identifier, purpose, consumed: false });
    await this.otpCodeModel.create({ identifier, purpose, otp, metadata, expiresAt });

    const response = { expiresInMinutes: OTP_EXPIRY_MINUTES, code: otp };
    if (env.nodeEnv !== 'production') {
      response.otpPreview = otp;
    }

    return response;
  }

  async verifyOtpCode({ identifier, purpose, otp }) {
    const otpDoc = await this.otpCodeModel
      .findOne({ identifier, purpose, otp, consumed: false })
      .sort({ createdAt: -1 });

    if (!otpDoc) {
      return { valid: false, reason: 'Invalid OTP' };
    }

    if (otpDoc.expiresAt < new Date()) {
      return { valid: false, reason: 'OTP expired' };
    }

    otpDoc.consumed = true;
    await otpDoc.save();

    return { valid: true, metadata: otpDoc.metadata };
  }
}
