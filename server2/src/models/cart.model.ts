import mongoose, { Schema, InferSchemaType } from 'mongoose';

const cartItemSchema = new Schema(
  {
    item_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    item_type: {
      type: String,
      enum: ['product', 'service'],
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1
    }
  },
  {
    _id: false
  }
);

const cartSchema = new Schema(
  {
    buyer_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    items: {
      type: [cartItemSchema],
      default: []
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'carts'
  }
);

export type Cart = InferSchemaType<typeof cartSchema>;
export type CartDocument = mongoose.HydratedDocument<Cart>;

export const CartModel =
  (mongoose.models.Cart as mongoose.Model<Cart>) ||
  mongoose.model<Cart>('Cart', cartSchema);
