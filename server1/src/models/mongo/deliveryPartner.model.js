import mongoose from 'mongoose';

/**
 * LogisticsCourier (formerly: delivery_partners)
 *
 * ARCHITECTURAL NOTE (C-1 fix):
 * This collection stores 3rd-party courier service integrations that a seller
 * has configured (e.g., Delhivery, Shiprocket, custom couriers). These are NOT
 * the platform's own delivery agents.
 *
 * Source-of-Truth boundaries:
 *   - Neon PG `delivery_agents`         → Platform workforce auth credentials (SSOT)
 *   - Workforce Mongo `delivery_agents` → Operational profile (location, assignments)
 *   - Seller Mongo `logistics_couriers` → 3rd-party courier integrations per seller
 */
const logisticsCourierSchema = new mongoose.Schema(
  {
    partner_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    seller_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    name: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'inactive'
    },
    api_key: {
      type: String,
      default: ''
    },
    base_charge: {
      type: Number,
      default: 0
    },
    rate_per_kg: {
      type: Number,
      default: 0
    },
    is_custom: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'logistics_couriers'  // renamed from 'delivery_partners' (C-1 fix)
  }
);

// Composite unique index to ensure a seller has at most one connection per courier
logisticsCourierSchema.index({ seller_id: 1, partner_id: 1 }, { unique: true });

export const LogisticsCourier =
  mongoose.models.LogisticsCourier ||
  mongoose.model('LogisticsCourier', logisticsCourierSchema);

// Backward-compatibility alias — remove after all consumers are updated
export const DeliveryPartner = LogisticsCourier;

