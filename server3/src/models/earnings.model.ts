import mongoose, { Schema, InferSchemaType } from 'mongoose';

// ── earnings ──

const earningsSchema = new Schema(
  {
    earning_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    worker_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    workerType: {
      type: String,
      enum: ['delivery_agent', 'service_executor'],
      required: true
    },
    amount: {
      type: Schema.Types.Decimal128,
      required: true
    },
    currency: {
      type: String,
      default: 'INR',
      maxlength: 10
    },
    source: {
      type: String,
      enum: ['delivery_fee', 'service_fee', 'tip', 'bonus', 'incentive'],
      required: true
    },
    referenceId: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120
    },
    status: {
      type: String,
      enum: ['pending', 'credited', 'paid_out'],
      default: 'pending',
      index: true
    },
    // Canonical fields (SSOT)
    delivery_id: {
      type: String,
      default: null,
      index: true,
      trim: true,
      maxlength: 120
    },
    wallet_id: {
      type: String,
      default: null,
      index: true,
      trim: true,
      maxlength: 120
    },
    payment_amount: {
      type: Schema.Types.Decimal128,
      default: null
    },
    payment_currency: {
      type: String,
      default: 'INR',
      maxlength: 10
    },
    payment_status: {
      type: String,
      default: 'pending'
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'earnings'
  }
);

earningsSchema.pre('save', function () {
  const doc = this as any;
  if (doc.worker_id && !doc.delivery_id) doc.delivery_id = doc.worker_id;
  if (doc.delivery_id && !doc.worker_id) doc.worker_id = doc.delivery_id;
  if (doc.amount && !doc.payment_amount) doc.payment_amount = doc.amount;
  if (doc.payment_amount && !doc.amount) doc.amount = doc.payment_amount;
  if (doc.currency && !doc.payment_currency) doc.payment_currency = doc.currency;
  if (doc.status && !doc.payment_status) doc.payment_status = doc.status;
});

earningsSchema.index({ worker_id: 1, status: 1, createdAt: -1 });

// ── cod_records ──

const codRecordSchema = new Schema(
  {
    record_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    delivery_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    order_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    amount: {
      type: Schema.Types.Decimal128,
      required: true
    },
    collectedAt: {
      type: Date,
      default: Date.now
    },
    settledAt: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['collected', 'deposited', 'settled'],
      default: 'collected',
      index: true
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'cod_records'
  }
);

codRecordSchema.index({ delivery_id: 1, status: 1 });

// ── settlements ──

const settlementSchema = new Schema(
  {
    settlement_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    worker_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    workerType: {
      type: String,
      enum: ['delivery_agent', 'service_executor'],
      required: true
    },
    totalAmount: {
      type: Schema.Types.Decimal128,
      required: true
    },
    periodStart: {
      type: Date,
      required: true
    },
    periodEnd: {
      type: Date,
      required: true
    },
    transactionRef: {
      type: String,
      default: null,
      trim: true,
      maxlength: 220
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
      index: true
    },
    settledAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'settlements'
  }
);

settlementSchema.index({ worker_id: 1, status: 1, createdAt: -1 });

export type Earnings = InferSchemaType<typeof earningsSchema>;
export type CodRecord = InferSchemaType<typeof codRecordSchema>;
export type Settlement = InferSchemaType<typeof settlementSchema>;

export const EarningsModel =
  (mongoose.models.Earnings as mongoose.Model<Earnings>) ||
  mongoose.model<Earnings>('Earnings', earningsSchema);

export const CodRecordModel =
  (mongoose.models.CodRecord as mongoose.Model<CodRecord>) ||
  mongoose.model<CodRecord>('CodRecord', codRecordSchema);

export const SettlementModel =
  (mongoose.models.Settlement as mongoose.Model<Settlement>) ||
  mongoose.model<Settlement>('Settlement', settlementSchema);
