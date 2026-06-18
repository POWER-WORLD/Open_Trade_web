import mongoose from 'mongoose';

const otpCodeSchema = new mongoose.Schema(
  {
    identifier: {
      type: String,
      required: true,
      index: true
    },
    purpose: {
      type: String,
      enum: ['registration_email', 'registration_phone', 'profile_email_change', 'profile_phone_change', 'forgot_password_email'],
      required: true,
      index: true
    },
    otp: {
      type: String,
      required: true
    },
    metadata: {
      type: Object,
      default: {}
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }
    },
    consumed: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    collection: 'otp_codes'
  }
);

export const OtpCode = mongoose.model('OtpCode', otpCodeSchema);
