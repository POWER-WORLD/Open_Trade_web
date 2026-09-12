import mongoose from 'mongoose';
import { databaseConfig } from '../../config/database.config.js';

const communicationMongoUrl =
  databaseConfig.mongo.communicationUrl ||
  process.env.COMMUNICATION_MONGO_DATABASE_URL ||
  process.env.BUYER_MONGO_DATABASE_URL;

const communicationDbName =
  databaseConfig.mongo.communicationDbName ||
  process.env.COMMUNICATION_MONGO_DB_NAME ||
  'opentrade_buyer_db';

const communicationDb =
  communicationMongoUrl && communicationMongoUrl !== databaseConfig.mongo.url
    ? mongoose.createConnection(communicationMongoUrl, {
        dbName: communicationDbName
      })
    : mongoose.connection.useDb(communicationDbName, { useCache: true });

const participantProfileSchema = new mongoose.Schema(
  {
    displayName: {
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
    statusText: {
      type: String,
      default: '',
      trim: true
    }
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
    participantsKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    participantProfiles: {
      type: Map,
      of: participantProfileSchema,
      default: () => ({})
    },
    lastMessage: {
      type: String,
      default: '',
      trim: true
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'conversations'
  }
);

conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });

const buyerMessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true
    },
    senderId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    receiverId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    clientMessageId: {
      type: String,
      trim: true,
      maxlength: 120
    },
    messageText: {
      type: String,
      default: '',
      trim: true,
      maxlength: 4000
    },
    messageType: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text'
    },
    media: {
      url: {
        type: String,
        default: '',
        trim: true,
        maxlength: 1200
      },
      publicId: {
        type: String,
        default: '',
        trim: true,
        maxlength: 300
      },
      mimeType: {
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
      originalName: {
        type: String,
        default: '',
        trim: true,
        maxlength: 260
      },
      resourceType: {
        type: String,
        default: '',
        trim: true,
        maxlength: 80
      }
    },
    context: {
      entityType: {
        type: String,
        enum: ['product', 'service', 'shop', 'provider', 'generic', 'inquiry'],
        default: 'generic'
      },
      entityId: { type: String, default: '', trim: true, maxlength: 180 },
      title: { type: String, default: '', trim: true, maxlength: 220 },
      subtitle: { type: String, default: '', trim: true, maxlength: 500 },
      imageUrl: { type: String, default: '', trim: true, maxlength: 2000 },
      url: { type: String, default: '', trim: true, maxlength: 2000 }
    },
    isRead: {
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

buyerMessageSchema.index({ conversationId: 1, createdAt: 1 });
buyerMessageSchema.index({ receiverId: 1, isRead: 1, conversationId: 1 });
buyerMessageSchema.index({ createdAt: -1 });
buyerMessageSchema.index(
  {
    conversationId: 1,
    senderId: 1,
    clientMessageId: 1
  },
  {
    unique: true,
    partialFilterExpression: { clientMessageId: { $exists: true, $type: 'string' } }
  }
);

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    actorId: {
      type: String,
      default: '',
      trim: true
    },
    type: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180
    },
    body: {
      type: String,
      default: '',
      trim: true,
      maxlength: 3000
    },
    entityType: {
      type: String,
      default: '',
      trim: true
    },
    entityId: {
      type: String,
      default: '',
      trim: true
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'notifications'
  }
);

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, type: 1, createdAt: -1 });

const inquiryReplySchema = new mongoose.Schema(
  {
    senderId: {
      type: String,
      required: true,
      trim: true
    },
    senderRole: {
      type: String,
      enum: ['customer', 'seller'],
      required: true
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000
    },
    createdAt: {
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
    customerId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    sellerId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    shopId: {
      type: String,
      default: '',
      trim: true,
      index: true
    },
    targetType: {
      type: String,
      enum: ['product', 'service', 'shop', 'provider', 'generic'],
      default: 'generic'
    },
    targetId: {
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
    message: {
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
    isReadBySeller: {
      type: Boolean,
      default: false,
      index: true
    },
    isReadByCustomer: {
      type: Boolean,
      default: true,
      index: true
    },
    customerProfile: {
      type: participantProfileSchema,
      default: () => ({ role: 'customer' })
    },
    sellerProfile: {
      type: participantProfileSchema,
      default: () => ({ role: 'seller' })
    },
    replies: {
      type: [inquiryReplySchema],
      default: []
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'customer_inquiries'
  }
);

customerInquiriesSchema.index({ sellerId: 1, status: 1, updatedAt: -1 });
customerInquiriesSchema.index({ customerId: 1, updatedAt: -1 });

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
