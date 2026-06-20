import mongoose, { Schema, InferSchemaType } from 'mongoose';

const otpVerificationSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    purpose: {
      type: String,
      required: true,
      enum: ['signup', 'login', 'forgot_password', 'email_verification'],
      index: true,
    },
    attempts: {
      type: Number,
      required: true,
      default: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // TTL index to automatically remove expired codes
    },
    isVerified: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'otp_verifications',
  }
);

// Compound index to optimize looking up active OTPs for verification
otpVerificationSchema.index({ email: 1, purpose: 1, isVerified: 1 });

export type OtpVerification = InferSchemaType<typeof otpVerificationSchema>;
export type OtpVerificationDocument = mongoose.HydratedDocument<OtpVerification>;

export const OtpVerificationModel =
  (mongoose.models.OtpVerification as mongoose.Model<OtpVerification>) ||
  mongoose.model<OtpVerification>('OtpVerification', otpVerificationSchema);
