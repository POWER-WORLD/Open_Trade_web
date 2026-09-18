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
    },
    // Canonical fields (SSOT)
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
  if (this.available_stock !== undefined && this.inventory_available_quantity === undefined) {
    this.inventory_available_quantity = this.available_stock;
  }
  if (this.inventory_available_quantity !== undefined && this.available_stock === undefined) {
    this.available_stock = this.inventory_available_quantity;
  }
  if (this.reserved_stock !== undefined && this.inventory_reserved_quantity === undefined) {
    this.inventory_reserved_quantity = this.reserved_stock;
  }
  if (this.inventory_reserved_quantity !== undefined && this.reserved_stock === undefined) {
    this.reserved_stock = this.inventory_reserved_quantity;
  }
  if (this.reorder_level !== undefined && this.inventory_reorder_level === undefined) {
    this.inventory_reorder_level = this.reorder_level;
  }
  if (this.inventory_reorder_level !== undefined && this.reorder_level === undefined) {
    this.reorder_level = this.inventory_reorder_level;
  }
  this.inventory_quantity = (this.inventory_available_quantity || 0) + (this.inventory_reserved_quantity || 0);
});

inventorySchema.index({ shop_id: 1, product_id: 1 });
inventorySchema.index({ shop_id: 1, variant_id: 1 });

export const Inventory =
  mongoose.models.Inventory ||
  mongoose.model('Inventory', inventorySchema);
