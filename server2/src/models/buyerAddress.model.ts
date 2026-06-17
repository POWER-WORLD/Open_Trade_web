import mongoose, { Schema, InferSchemaType } from 'mongoose';

const buyerAddressSchema = new Schema(
  {
    address_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    buyer_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    label: {
      type: String,
      default: 'Home',
      trim: true,
      maxlength: 80
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180
    },
    phone: {
      type: String,
      default: null,
      trim: true,
      maxlength: 30
    },
    addressLine1: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255
    },
    addressLine2: {
      type: String,
      default: '',
      trim: true,
      maxlength: 255
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    postalCode: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20
    },
    country: {
      type: String,
      default: 'IN',
      trim: true,
      maxlength: 2
    },
    isDefault: {
      type: Boolean,
      default: false
    },
    latitude: {
      type: Schema.Types.Decimal128,
      default: null
    },
    longitude: {
      type: Schema.Types.Decimal128,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'buyer_addresses'
  }
);

buyerAddressSchema.index({ buyer_id: 1, isDefault: 1 });

export type BuyerAddress = InferSchemaType<typeof buyerAddressSchema>;
export type BuyerAddressDocument = mongoose.HydratedDocument<BuyerAddress>;

export const BuyerAddressModel =
  (mongoose.models.BuyerAddress as mongoose.Model<BuyerAddress>) ||
  mongoose.model<BuyerAddress>('BuyerAddress', buyerAddressSchema);
