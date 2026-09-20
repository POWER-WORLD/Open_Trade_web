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
    inventory_quantity: {
      type: Number,
      default: 0,
      min: 0
    },
    inventory_available_quantity: {
      type: Number,
      default: 0,
      min: 0
    },
    inventory_reserved_quantity: {
      type: Number,
      default: 0,
      min: 0
    },
    inventory_reorder_level: {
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

inventorySchema.pre('save', function () {
  this.inventory_quantity = (this.inventory_available_quantity || 0) + (this.inventory_reserved_quantity || 0);
});

inventorySchema.index({ shop_id: 1, product_id: 1 });
inventorySchema.index({ shop_id: 1, variant_id: 1 });

export const Inventory =
  mongoose.models.Inventory ||
  mongoose.model('Inventory', inventorySchema);
