import mongoose, { InferSchemaType, Schema } from 'mongoose';

const participantProfileSchema = new Schema(
  {
    display_name: { type: String, trim: true, maxlength: 180 },
    avatar: { type: String, trim: true, maxlength: 1200 },
    role: { type: String, trim: true, maxlength: 80 },
    status_text: { type: String, trim: true, maxlength: 240 },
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
    last_read_at: { type: Date },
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
    participants_key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 300,
    },
    participant_profiles: {
      type: Map,
      of: participantProfileSchema,
      default: {},
    },
    participant_settings: {
      type: Map,
      of: participantSettingSchema,
      default: {},
    },
    message_content: {
      type: String,
      default: '',
      maxlength: 4000,
    },
    message_type: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text',
    },
    message_sender_id: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    message_created_at: {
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
conversationSchema.index({ participants: 1, message_created_at: -1 });
conversationSchema.index({ message_created_at: -1 });

const messageMediaSchema = new Schema(
  {
    url: { type: String, trim: true, maxlength: 2000 },
    public_id: { type: String, trim: true, maxlength: 500 },
    mime_type: { type: String, trim: true, maxlength: 160 },
    size: { type: Number, min: 0 },
    original_name: { type: String, trim: true, maxlength: 300 },
    resource_type: { type: String, trim: true, maxlength: 80 },
  },
  {
    _id: false,
  },
);

const messageContextSchema = new Schema(
  {
    entity_type: {
      type: String,
      enum: ['product', 'service', 'shop', 'provider', 'generic', 'inquiry'],
      default: 'generic',
    },
    entity_id: { type: String, trim: true, maxlength: 180 },
    title: { type: String, trim: true, maxlength: 220 },
    subtitle: { type: String, trim: true, maxlength: 500 },
    image_url: { type: String, trim: true, maxlength: 2000 },
    url: { type: String, trim: true, maxlength: 2000 },
  },
  {
    _id: false,
  },
);

const buyerMessageSchema = new Schema(
  {
    message_conversation_id: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: 'Conversation',
    },
    message_sender_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    message_receiver_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    client_message_id: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    message_content: {
      type: String,
      default: '',
      maxlength: 4000,
    },
    message_type: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text',
    },
    message_media: {
      type: messageMediaSchema,
      default: null,
    },
    context: {
      type: messageContextSchema,
      default: null,
    },
    delivery_status: {
      type: String,
      enum: ['sent', 'delivered', 'seen'],
      default: 'sent',
    },
    delivered_at: { type: Date },
    seen_at: { type: Date },
    message_is_read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'buyer_messages',
  },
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
    client_message_id: 1,
  },
  {
    unique: true,
    partialFilterExpression: { client_message_id: { $exists: true, $type: 'string' } },
  },
);

const notificationSchema = new Schema(
  {
    notification_recipient_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    actor_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    notification_type: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    notification_title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 220,
    },
    notification_content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    entity_type: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    entity_id: {
      type: String,
      trim: true,
      maxlength: 220,
    },
    notification_is_read: {
      type: Boolean,
      default: false,
    },
    notification_metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    collection: 'notifications',
  },
);

notificationSchema.index({ notification_recipient_id: 1, notification_is_read: 1, createdAt: -1 });
notificationSchema.index({ notification_recipient_id: 1, notification_type: 1, createdAt: -1 });

const inquiryReplySchema = new Schema(
  {
    message_sender_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    sender_role: {
      type: String,
      enum: ['customer', 'seller'],
      required: true,
    },
    message_content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    message_created_at: {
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
    buyer_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    seller_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    shop_id: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    target_type: {
      type: String,
      enum: ['product', 'service', 'shop', 'provider', 'generic'],
      default: 'generic',
    },
    target_id: {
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
    is_read_by_seller: {
      type: Boolean,
      default: false,
    },
    is_read_by_buyer: {
      type: Boolean,
      default: true,
    },
    buyer_profile: {
      type: Schema.Types.Mixed,
      default: {},
    },
    seller_profile: {
      type: Schema.Types.Mixed,
      default: {},
    },
    replies: {
      type: [inquiryReplySchema],
      default: [],
    },
    message_created_at: {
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

customerInquirySchema.index({ seller_id: 1, status: 1, updatedAt: -1 });
customerInquirySchema.index({ buyer_id: 1, updatedAt: -1 });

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
