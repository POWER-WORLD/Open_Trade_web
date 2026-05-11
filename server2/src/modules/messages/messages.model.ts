import mongoose, { InferSchemaType, Schema } from 'mongoose';

const participantProfileSchema = new Schema(
  {
    displayName: { type: String, trim: true, maxlength: 180 },
    avatar: { type: String, trim: true, maxlength: 1200 },
    role: { type: String, trim: true, maxlength: 80 },
    statusText: { type: String, trim: true, maxlength: 240 },
  },
  {
    _id: false,
  },
);

const participantSettingSchema = new Schema(
  {
    pinned: { type: Boolean, default: false },
    muted: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    lastReadAt: { type: Date },
  },
  {
    _id: false,
  },
);

const conversationSchema = new Schema(
  {
    participants: {
      type: [String],
      required: true,
      validate: {
        validator: (value: string[]) => Array.isArray(value) && value.length === 2,
        message: 'Conversation must contain exactly two participants.',
      },
    },
    participantsKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 300,
    },
    participantProfiles: {
      type: Map,
      of: participantProfileSchema,
      default: {},
    },
    participantSettings: {
      type: Map,
      of: participantSettingSchema,
      default: {},
    },
    lastMessage: {
      type: String,
      default: '',
      maxlength: 4000,
    },
    lastMessageType: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text',
    },
    lastMessageSenderId: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    collection: 'conversations',
  },
);

conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });

const messageMediaSchema = new Schema(
  {
    url: { type: String, trim: true, maxlength: 2000 },
    publicId: { type: String, trim: true, maxlength: 500 },
    mimeType: { type: String, trim: true, maxlength: 160 },
    size: { type: Number, min: 0 },
    originalName: { type: String, trim: true, maxlength: 300 },
    resourceType: { type: String, trim: true, maxlength: 80 },
  },
  {
    _id: false,
  },
);

const messageContextSchema = new Schema(
  {
    entityType: {
      type: String,
      enum: ['product', 'service', 'shop', 'provider', 'generic'],
      default: 'generic',
    },
    entityId: { type: String, trim: true, maxlength: 180 },
    title: { type: String, trim: true, maxlength: 220 },
    subtitle: { type: String, trim: true, maxlength: 500 },
    imageUrl: { type: String, trim: true, maxlength: 2000 },
    url: { type: String, trim: true, maxlength: 2000 },
  },
  {
    _id: false,
  },
);

const buyerMessageSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: 'Conversation',
    },
    senderId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    receiverId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    clientMessageId: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    messageText: {
      type: String,
      default: '',
      maxlength: 4000,
    },
    messageType: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text',
    },
    media: {
      type: messageMediaSchema,
      default: null,
    },
    context: {
      type: messageContextSchema,
      default: null,
    },
    deliveryStatus: {
      type: String,
      enum: ['sent', 'delivered', 'seen'],
      default: 'sent',
    },
    deliveredAt: { type: Date },
    seenAt: { type: Date },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'buyer_messages',
  },
);

buyerMessageSchema.index({ conversationId: 1, createdAt: 1 });
buyerMessageSchema.index({ receiverId: 1, isRead: 1, conversationId: 1 });
buyerMessageSchema.index({ createdAt: -1 });
buyerMessageSchema.index(
  {
    conversationId: 1,
    senderId: 1,
    clientMessageId: 1,
  },
  {
    unique: true,
    partialFilterExpression: { clientMessageId: { $exists: true, $type: 'string' } },
  },
);

const notificationSchema = new Schema(
  {
    recipientId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    actorId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    type: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 220,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    entityType: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    entityId: {
      type: String,
      trim: true,
      maxlength: 220,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    collection: 'notifications',
  },
);

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, type: 1, createdAt: -1 });

const inquiryReplySchema = new Schema(
  {
    senderId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    senderRole: {
      type: String,
      enum: ['customer', 'seller'],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  },
);

const customerInquirySchema = new Schema(
  {
    customerId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    sellerId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    shopId: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    targetType: {
      type: String,
      enum: ['product', 'service', 'shop', 'provider', 'generic'],
      default: 'generic',
    },
    targetId: {
      type: String,
      trim: true,
      maxlength: 180,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 220,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved', 'closed'],
      default: 'open',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    isReadBySeller: {
      type: Boolean,
      default: false,
    },
    isReadByCustomer: {
      type: Boolean,
      default: true,
    },
    customerProfile: {
      type: Schema.Types.Mixed,
      default: {},
    },
    sellerProfile: {
      type: Schema.Types.Mixed,
      default: {},
    },
    replies: {
      type: [inquiryReplySchema],
      default: [],
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    collection: 'customer_inquiries',
  },
);

customerInquirySchema.index({ sellerId: 1, status: 1, updatedAt: -1 });
customerInquirySchema.index({ customerId: 1, updatedAt: -1 });

export type Conversation = InferSchemaType<typeof conversationSchema>;
export type BuyerMessage = InferSchemaType<typeof buyerMessageSchema>;
export type Notification = InferSchemaType<typeof notificationSchema>;
export type CustomerInquiry = InferSchemaType<typeof customerInquirySchema>;

export type ConversationDocument = mongoose.HydratedDocument<Conversation>;
export type BuyerMessageDocument = mongoose.HydratedDocument<BuyerMessage>;
export type NotificationDocument = mongoose.HydratedDocument<Notification>;
export type CustomerInquiryDocument = mongoose.HydratedDocument<CustomerInquiry>;

export const ConversationModel =
  (mongoose.models.Conversation as mongoose.Model<Conversation>) ||
  mongoose.model<Conversation>('Conversation', conversationSchema);

export const BuyerMessageModel =
  (mongoose.models.BuyerMessage as mongoose.Model<BuyerMessage>) ||
  mongoose.model<BuyerMessage>('BuyerMessage', buyerMessageSchema);

export const NotificationModel =
  (mongoose.models.Notification as mongoose.Model<Notification>) ||
  mongoose.model<Notification>('Notification', notificationSchema);

export const CustomerInquiryModel =
  (mongoose.models.CustomerInquiry as mongoose.Model<CustomerInquiry>) ||
  mongoose.model<CustomerInquiry>('CustomerInquiry', customerInquirySchema);
