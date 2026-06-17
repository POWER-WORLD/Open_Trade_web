import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema(
  {
    inventory_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    shop_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    product_id: {
      type: String,
      default: null,
      index: true,
      trim: true
    },
    variant_id: {
      type: String,
      default: null,
      index: true,
      trim: true
    },
    available_stock: {
      type: Number,
      default: 0,
      min: 0
    },
    reserved_stock: {
      type: Number,
      default: 0,
      min: 0
    },
    reorder_level: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'inventory'
  }
);

inventorySchema.index({ shop_id: 1, product_id: 1 });
inventorySchema.index({ shop_id: 1, variant_id: 1 });

export const Inventory =
  mongoose.models.Inventory ||
  mongoose.model('Inventory', inventorySchema);
