import mongoose, { Schema, InferSchemaType } from 'mongoose';

const emailVerificationOtpSchema = new Schema(
  {
    user_id: {
      type: String,
      default: null,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    otp_hash: {
      type: String,
      required: true,
    },
    purpose: {
      type: String,
      required: true,
      enum: ['signup', 'login', 'password_reset', 'email_change'],
      index: true,
    },
    attempt_count: {
      type: Number,
      required: true,
      default: 0,
    },
    resend_count: {
      type: Number,
      required: true,
      default: 0,
    },
    expires_at: {
      type: Date,
      required: true,
      index: { expires: 0 }, // TTL index to automatically remove expired codes
    },
    is_used: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'email_verification_otps',
  }
);

// Compound index to optimize looking up active OTPs for verification
emailVerificationOtpSchema.index({ email: 1, purpose: 1, is_used: 1 });

export type EmailVerificationOtp = InferSchemaType<typeof emailVerificationOtpSchema>;
export type EmailVerificationOtpDocument = mongoose.HydratedDocument<EmailVerificationOtp>;

export const EmailVerificationOtpModel =
  (mongoose.models.EmailVerificationOtp as mongoose.Model<EmailVerificationOtp>) ||
  mongoose.model<EmailVerificationOtp>('EmailVerificationOtp', emailVerificationOtpSchema);
