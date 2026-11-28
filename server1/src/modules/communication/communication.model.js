import mongoose from 'mongoose';
import { databaseConfig } from '../../config/database.config.js';
import { env } from '../../config/env.js';

const communicationMongoUrl =
  databaseConfig.mongo.communicationUrl ||
  process.env.COMMUNICATION_MONGO_DATABASE_URL ||
  databaseConfig.mongo.url;

const communicationDbName =
  databaseConfig.mongo.communicationDbName ||
  process.env.COMMUNICATION_MONGO_DB_NAME ||
  databaseConfig.mongo.databaseName ||
  'opentrade_seller_db';

const isSharedConnection =
  process.env.NODE_ENV === 'test' ||
  ((!communicationMongoUrl || communicationMongoUrl === databaseConfig.mongo.url) &&
    (!communicationDbName || communicationDbName === databaseConfig.mongo.databaseName));

const communicationDb = isSharedConnection
  ? mongoose.connection
  : mongoose.createConnection(communicationMongoUrl, {
      dbName: communicationDbName,
      maxPoolSize: process.env.VERCEL ? 5 : 10,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      socketTimeoutMS: 20000,
      autoIndex: env.nodeEnv !== 'production',
    });

if (!isSharedConnection && typeof communicationDb.on === 'function') {
  communicationDb.on('error', (err) => {
    console.warn('[Communication MongoDB] Connection warning:', err?.message || err);
  });
}

const participantProfileSchema = new mongoose.Schema(
  {
    display_name: {
      type: String,
      default: '',
      trim: true
    },
    avatar: {
      type: String,
      default: '',
      trim: true
    },
    role: {
      type: String,
      default: 'user',
      trim: true
    },
    status_text: {
      type: String,
      default: '',
      trim: true
    }
  },
  {
    _id: false
  }
);

const participantSettingSchema = new mongoose.Schema(
  {
    pinned: { type: Boolean, default: false },
    muted: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    last_read_at: { type: Date, default: null }
  },
  {
    _id: false
  }
);

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [String],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length === 2,
        message: 'participants must include exactly two ids'
      }
    },
    participants_key: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    participant_profiles: {
      type: Map,
      of: participantProfileSchema,
      default: () => ({})
    },
    participant_settings: {
      type: Map,
      of: participantSettingSchema,
      default: () => ({})
    },
    message_content: {
      type: String,
      default: '',
      trim: true
    },
    message_type: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text'
    },
    message_sender_id: {
      type: String,
      default: '',
      trim: true
    },
    message_created_at: {
      type: Date,
      default: Date.now,
      index: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({})
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'conversations'
  }
);

conversationSchema.index({ participants: 1 });
conversationSchema.index({ message_created_at: -1 });

const messageMediaSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1200
    },
    public_id: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300
    },
    mime_type: {
      type: String,
      default: '',
      trim: true,
      maxlength: 180
    },
    size: {
      type: Number,
      default: 0,
      min: 0
    },
    original_name: {
      type: String,
      default: '',
      trim: true,
      maxlength: 260
    },
    resource_type: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80
    }
  },
  {
    _id: false
  }
);

const messageContextSchema = new mongoose.Schema(
  {
    entity_type: {
      type: String,
      enum: ['product', 'service', 'shop', 'provider', 'generic', 'inquiry'],
      default: 'generic'
    },
    entity_id: { type: String, default: '', trim: true, maxlength: 180 },
    title: { type: String, default: '', trim: true, maxlength: 220 },
    subtitle: { type: String, default: '', trim: true, maxlength: 500 },
    image_url: { type: String, default: '', trim: true, maxlength: 2000 },
    url: { type: String, default: '', trim: true, maxlength: 2000 }
  },
  {
    _id: false
  }
);

const buyerMessageSchema = new mongoose.Schema(
  {
    message_conversation_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true
    },
    message_sender_id: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    message_receiver_id: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    client_message_id: {
      type: String,
      trim: true,
      maxlength: 120
    },
    message_content: {
      type: String,
      default: '',
      trim: true,
      maxlength: 4000
    },
    message_type: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text'
    },
    message_media: {
      type: messageMediaSchema,
      default: null
    },
    context: {
      type: messageContextSchema,
      default: null
    },
    delivery_status: {
      type: String,
      enum: ['sent', 'delivered', 'seen'],
      default: 'sent'
    },
    delivered_at: {
      type: Date,
      default: null
    },
    seen_at: {
      type: Date,
      default: null
    },
    message_is_read: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'buyer_messages'
  }
);

buyerMessageSchema.index({ message_conversation_id: 1, createdAt: 1 });
buyerMessageSchema.index({ message_sender_id: 1, createdAt: -1 });
buyerMessageSchema.index({ message_receiver_id: 1, createdAt: -1 });
buyerMessageSchema.index({ message_receiver_id: 1, message_is_read: 1, message_conversation_id: 1 });
buyerMessageSchema.index({ createdAt: -1 });
buyerMessageSchema.index(
  {
    message_conversation_id: 1,
    message_sender_id: 1,
    client_message_id: 1
  },
  {
    unique: true,
    partialFilterExpression: { client_message_id: { $exists: true, $type: 'string' } }
  }
);

const notificationSchema = new mongoose.Schema(
  {
    notification_recipient_id: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    actor_id: {
      type: String,
      default: '',
      trim: true
    },
    notification_type: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    notification_title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 220
    },
    notification_content: {
      type: String,
      default: '',
      trim: true,
      maxlength: 3000
    },
    entity_type: {
      type: String,
      default: '',
      trim: true
    },
    entity_id: {
      type: String,
      default: '',
      trim: true
    },
    notification_is_read: {
      type: Boolean,
      default: false,
      index: true
    },
    notification_metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({})
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'notifications'
  }
);

notificationSchema.index({ notification_recipient_id: 1, notification_is_read: 1, createdAt: -1 });
notificationSchema.index({ notification_recipient_id: 1, notification_type: 1, createdAt: -1 });

const inquiryReplySchema = new mongoose.Schema(
  {
    message_sender_id: {
      type: String,
      required: true,
      trim: true
    },
    sender_role: {
      type: String,
      enum: ['customer', 'seller'],
      required: true
    },
    message_content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000
    },
    message_created_at: {
      type: Date,
      default: Date.now
    }
  },
  {
    _id: false
  }
);

const customerInquiriesSchema = new mongoose.Schema(
  {
    buyer_id: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    seller_id: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    shop_id: {
      type: String,
      default: '',
      trim: true,
      index: true
    },
    target_type: {
      type: String,
      enum: ['product', 'service', 'shop', 'provider', 'generic'],
      default: 'generic'
    },
    target_id: {
      type: String,
      default: '',
      trim: true
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 220
    },
    message_content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved', 'closed'],
      default: 'open',
      index: true
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
      index: true
    },
    is_read_by_seller: {
      type: Boolean,
      default: false,
      index: true
    },
    is_read_by_buyer: {
      type: Boolean,
      default: true,
      index: true
    },
    buyer_profile: {
      type: participantProfileSchema,
      default: () => ({ role: 'customer' })
    },
    seller_profile: {
      type: participantProfileSchema,
      default: () => ({ role: 'seller' })
    },
    replies: {
      type: [inquiryReplySchema],
      default: []
    },
    last_message_at: {
      type: Date,
      default: Date.now,
      index: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({})
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'customer_inquiries'
  }
);

customerInquiriesSchema.index({ seller_id: 1, status: 1, updatedAt: -1 });
customerInquiriesSchema.index({ buyer_id: 1, updatedAt: -1 });

export const Conversation =
  communicationDb.models.Conversation ||
  communicationDb.model('Conversation', conversationSchema);

export const BuyerMessage =
  communicationDb.models.BuyerMessage ||
  communicationDb.model('BuyerMessage', buyerMessageSchema);

export const Notification =
  communicationDb.models.Notification ||
  communicationDb.model('Notification', notificationSchema);

export const CustomerInquiry =
  communicationDb.models.CustomerInquiry ||
  communicationDb.model('CustomerInquiry', customerInquiriesSchema);
