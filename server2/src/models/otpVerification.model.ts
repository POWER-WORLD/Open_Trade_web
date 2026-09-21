import mongoose, { Schema, InferSchemaType } from 'mongoose';

const otpVerificationSchema = new Schema(
  {
    buyer_email: {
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
      enum: ['signup', 'login', 'forgot_password', 'email_verification'],
      index: true,
    },
    attempts: {
      type: Number,
      required: true,
      default: 0,
    },
    expires_at: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
    is_verified: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'otp_verifications',
  },
);

otpVerificationSchema.index({ buyer_email: 1, purpose: 1, is_verified: 1 });

export type OtpVerification = InferSchemaType<typeof otpVerificationSchema>;
export type OtpVerificationDocument = mongoose.HydratedDocument<OtpVerification>;

export const OtpVerificationModel =
  (mongoose.models.OtpVerification as mongoose.Model<OtpVerification>) ||
  mongoose.model<OtpVerification>('OtpVerification', otpVerificationSchema);
