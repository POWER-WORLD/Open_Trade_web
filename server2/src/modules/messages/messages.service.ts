import mongoose, { Types } from 'mongoose';

import { AppError } from '../../utils/appError';
import {
  BuyerMessageModel,
  ConversationModel,
  CustomerInquiryModel,
  NotificationModel,
  type BuyerMessageDocument,
  type ConversationDocument,
  type CustomerInquiryDocument,
  type NotificationDocument,
} from './messages.model';
import type {
  ConversationPreferencesBody,
  CreateInquiryBody,
  InquiryReplyBody,
  InquiriesQuery,
  NotificationsQuery,
  SendMessageBody,
} from './messages.schema';
import { urlsConfig } from '../../config/urls.config';
import { authConfig } from '../../config/auth.config';
import { marketplaceService } from '../marketplace/marketplace.service';

async function dispatchMessageSyncToSeller(payload: Record<string, unknown>): Promise<void> {
  const sellerBackendUrl = (urlsConfig.backend?.seller || process.env.SELLER_BACKEND_URL || 'http://localhost:5001').replace(/\/+$/, '');
  const url = `${sellerBackendUrl}/api/internal/messages/sync`;
  const internalKey = (authConfig.internalServiceKeys?.buyer || process.env.BUYER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': internalKey,
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.warn(`[Message Sync -> Seller] Warning: Sync failed (${response.status}): ${errText}`);
    }
  } catch (error) {
    console.warn(`[Message Sync -> Seller] Sync to seller backend failed: ${error instanceof Error ? error.message : error}`);
  }
}

const MONGO_READY_STATES = new Set([
  mongoose.ConnectionStates.connected,
  mongoose.ConnectionStates.connecting,
]);

function ensureMongoReady(): void {
  if (!MONGO_READY_STATES.has(mongoose.connection.readyState)) {
    throw new AppError(
      503,
      'Messaging infrastructure is unavailable. Please configure MongoDB and retry.',
    );
  }
}

export function normalizeIdentity(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toUpperCase();
}

function normalizeMessageType(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase();
}

export function uniqueNormalizedIds(values: Array<string | null | undefined>): string[] {
  const uniqueIds = new Set<string>();

  for (const value of values) {
    const normalized = normalizeIdentity(value);
    if (normalized.length > 0) {
      uniqueIds.add(normalized);
    }
  }

  return [...uniqueIds];
}

export function buildParticipantsKey(left: string, right: string): string {
  const a = normalizeIdentity(left);
  const b = normalizeIdentity(right);
  return a <= b ? `${a}::${b}` : `${b}::${a}`;
}

export async function getSellerIdentityAliases(rawId: string): Promise<string[]> {
  const norm = normalizeIdentity(rawId);
  if (!norm) return [];
  const aliases = new Set<string>([norm]);

  try {
    const shops = await marketplaceService.getShops();
    const shop = shops.find(
      (s) =>
        normalizeIdentity(s.sellerId) === norm ||
        normalizeIdentity(s.sellerUserId) === norm ||
        normalizeIdentity(s.seller?.userId) === norm ||
        normalizeIdentity(s.id) === norm
    );

    if (shop) {
      if (shop.sellerId) aliases.add(normalizeIdentity(shop.sellerId));
      if (shop.sellerUserId) aliases.add(normalizeIdentity(shop.sellerUserId));
      if (shop.seller?.userId) aliases.add(normalizeIdentity(shop.seller.userId));
      if (shop.id) aliases.add(normalizeIdentity(shop.id));
    }
  } catch {
    // ignore
  }

  try {
    const providers = await marketplaceService.getProviders();
    const provider = providers.find(
      (p) =>
        normalizeIdentity(p.id) === norm ||
        normalizeIdentity(p.provider?.userId) === norm
    );

    if (provider) {
      if (provider.id) aliases.add(normalizeIdentity(provider.id));
      if (provider.provider?.userId) aliases.add(normalizeIdentity(provider.provider.userId));
    }
  } catch {
    // ignore
  }

  return Array.from(aliases).filter(Boolean);
}

function ensureActorAliases(actorAliases: string[]): string[] {
  const aliases = uniqueNormalizedIds(actorAliases);

  if (aliases.length === 0) {
    throw new AppError(401, 'Authorization required.');
  }

  return aliases;
}

function toDateIso(value: Date | undefined | null): string | null {
  if (!value) {
    return null;
  }

  return value.toISOString();
}

function buildRegex(search: string): RegExp {
  const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(escaped, 'i');
}

function resolvePairKey(input: string): string | null {
  const normalizedInput = normalizeIdentity(input);
  const pairCandidate = normalizedInput.startsWith('PAIR:')
    ? normalizedInput.slice('PAIR:'.length)
    : normalizedInput;

  if (!pairCandidate.includes('::')) {
    return null;
  }

  const parts = pairCandidate
    .split('::')
    .map((part) => normalizeIdentity(part))
    .filter((part) => part.length > 0);

  if (parts.length !== 2) {
    return null;
  }

  const left = parts[0];
  const right = parts[1];

  if (!left || !right) {
    return null;
  }

  return buildParticipantsKey(left, right);
}

function buildPairMessageQuery(participantsKey: string): {
  $or: Array<{ senderId: string; receiverId: string }>;
} {
  const [left = '', right = ''] = participantsKey.split('::');

  return {
    $or: [
      {
        senderId: left,
        receiverId: right,
      },
      {
        senderId: right,
        receiverId: left,
      },
    ],
  };
}

function buildMessagePreview(messageType: string, messageText: string): string {
  const normalizedType = normalizeMessageType(messageType);
  const trimmedText = messageText.trim();

  if (trimmedText.length > 0) {
    return trimmedText;
  }

  if (normalizedType === 'image') {
    return '[Image]';
  }

  if (normalizedType === 'file') {
    return '[File]';
  }

  if (normalizedType === 'system') {
    return '[System message]';
  }

  return '[Message]';
}

function isParticipant(conversation: ConversationDocument, actorAliases: Set<string>): boolean {
  return conversation.participants.some((participant) => actorAliases.has(normalizeIdentity(participant)));
}

function getCounterpartId(conversation: ConversationDocument, actorAliases: Set<string>): string {
  const counterpart = conversation.participants.find(
    (participant) => !actorAliases.has(normalizeIdentity(participant)),
  );

  return counterpart ?? conversation.participants[0] ?? '';
}

function getParticipantSetting(conversation: ConversationDocument, participantId: string): {
  pinned: boolean;
  muted: boolean;
  archived: boolean;
  lastReadAt: string | null;
} {
  const settingsEntry =
    (conversation.participantSettings as Map<string, { pinned?: boolean; muted?: boolean; archived?: boolean; lastReadAt?: Date }>).get(
      participantId,
    ) ?? {};

  return {
    pinned: Boolean(settingsEntry.pinned),
    muted: Boolean(settingsEntry.muted),
    archived: Boolean(settingsEntry.archived),
    lastReadAt: toDateIso(settingsEntry.lastReadAt),
  };
}

function toConversationSummary(
  conversation: ConversationDocument,
  actorAliases: Set<string>,
  unreadCount: number,
): {
  id: string;
  participants: string[];
  participantsKey: string;
  counterpartId: string;
  counterpartProfile: Record<string, unknown>;
  participantProfiles: Record<string, unknown>;
  preferences: {
    pinned: boolean;
    muted: boolean;
    archived: boolean;
    lastReadAt: string | null;
  };
  lastMessage: string;
  lastMessageType: string;
  lastMessageSenderId: string;
  lastMessageAt: string;
  unreadCount: number;
} {
  const counterpartId = getCounterpartId(conversation, actorAliases);
  const profileMap = Object.fromEntries(
    (conversation.participantProfiles as Map<string, Record<string, unknown>>).entries(),
  );
  const selfId = conversation.participants.find((participant) => actorAliases.has(participant)) ?? '';

  return {
    id: conversation._id.toString(),
    participants: conversation.participants,
    participantsKey: conversation.participantsKey,
    counterpartId,
    counterpartProfile: profileMap[counterpartId] ?? {},
    participantProfiles: profileMap,
    preferences: getParticipantSetting(conversation, selfId),
    lastMessage: conversation.lastMessage,
    lastMessageType: conversation.lastMessageType,
    lastMessageSenderId: conversation.lastMessageSenderId,
    lastMessageAt: conversation.lastMessageAt.toISOString(),
    unreadCount,
  };
}

function toMessageRecord(message: BuyerMessageDocument): {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  clientMessageId: string | null;
  messageText: string;
  messageType: string;
  media: Record<string, unknown> | null;
  context: Record<string, unknown> | null;
  isRead: boolean;
  deliveryStatus: string;
  deliveredAt: string | null;
  seenAt: string | null;
  createdAt: string;
  updatedAt: string;
} {
  return {
    id: message._id.toString(),
    conversationId: message.conversationId.toString(),
    senderId: message.senderId,
    receiverId: message.receiverId,
    clientMessageId: message.clientMessageId ?? null,
    messageText: message.messageText,
    messageType: message.messageType,
    media: (message.media as Record<string, unknown> | null) ?? null,
    context: (message.context as Record<string, unknown> | null) ?? null,
    isRead: message.isRead,
    deliveryStatus: message.deliveryStatus,
    deliveredAt: toDateIso(message.deliveredAt),
    seenAt: toDateIso(message.seenAt),
    createdAt: message.createdAt.toISOString(),
    updatedAt: message.updatedAt.toISOString(),
  };
}

function toNotificationRecord(notification: NotificationDocument): {
  id: string;
  recipientId: string;
  actorId: string;
  type: string;
  title: string;
  body: string;
  entityType: string | null;
  entityId: string | null;
  isRead: boolean;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
} {
  return {
    id: notification._id.toString(),
    recipientId: notification.recipientId,
    actorId: notification.actorId,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    entityType: notification.entityType ?? null,
    entityId: notification.entityId ?? null,
    isRead: notification.isRead,
    metadata: (notification.metadata as Record<string, unknown>) ?? {},
    createdAt: notification.createdAt.toISOString(),
    updatedAt: notification.updatedAt.toISOString(),
  };
}

function toInquiryRecord(inquiry: CustomerInquiryDocument): {
  id: string;
  customerId: string;
  sellerId: string;
  shopId: string | null;
  targetType: string;
  targetId: string | null;
  subject: string;
  message: string;
  status: string;
  priority: string;
  isReadBySeller: boolean;
  isReadByCustomer: boolean;
  customerProfile: Record<string, unknown>;
  sellerProfile: Record<string, unknown>;
  replies: Array<{ senderId: string; senderRole: string; message: string; createdAt: string }>;
  lastMessageAt: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
} {
  return {
    id: inquiry._id.toString(),
    customerId: inquiry.customerId,
    sellerId: inquiry.sellerId,
    shopId: inquiry.shopId ?? null,
    targetType: inquiry.targetType,
    targetId: inquiry.targetId ?? null,
    subject: inquiry.subject,
    message: inquiry.message,
    status: inquiry.status,
    priority: inquiry.priority,
    isReadBySeller: inquiry.isReadBySeller,
    isReadByCustomer: inquiry.isReadByCustomer,
    customerProfile: (inquiry.customerProfile as Record<string, unknown>) ?? {},
    sellerProfile: (inquiry.sellerProfile as Record<string, unknown>) ?? {},
    replies: inquiry.replies.map((reply) => ({
      senderId: reply.senderId,
      senderRole: reply.senderRole,
      message: reply.message,
      createdAt: reply.createdAt.toISOString(),
    })),
    lastMessageAt: inquiry.lastMessageAt.toISOString(),
    metadata: (inquiry.metadata as Record<string, unknown>) ?? {},
    createdAt: inquiry.createdAt.toISOString(),
    updatedAt: inquiry.updatedAt.toISOString(),
  };
}

async function resolveConversationOrThrow(
  conversationIdOrKey: string,
  actorAliases: string[],
): Promise<ConversationDocument> {
  ensureMongoReady();

  const normalizedConversationId = normalizeIdentity(conversationIdOrKey);

  let conversation: ConversationDocument | null = null;

  if (Types.ObjectId.isValid(normalizedConversationId)) {
    conversation = await ConversationModel.findById(normalizedConversationId);
  }

  if (!conversation) {
    const pairKey = resolvePairKey(normalizedConversationId);

    if (pairKey) {
      conversation = await ConversationModel.findOne({ participantsKey: pairKey });
    }
  }

  if (!conversation) {
    throw new AppError(404, 'Conversation not found.');
  }

  const actorAliasSet = new Set(ensureActorAliases(actorAliases));

  if (!isParticipant(conversation, actorAliasSet)) {
    throw new AppError(403, 'You are not allowed to access this conversation.');
  }

  return conversation;
}

function toFallbackConversationSummary(params: {
  conversationId: string;
  participantsKey: string;
  actorAliases: string[];
  unreadCount: number;
  lastMessage?: string;
  lastMessageType?: string;
  lastMessageSenderId?: string;
  lastMessageAt?: Date | string | null;
}): ReturnType<typeof toConversationSummary> {
  const participants = params.participantsKey
    .split('::')
    .map((participant) => normalizeIdentity(participant))
    .filter((participant) => participant.length > 0);
  const actorAliasSet = new Set(params.actorAliases.map((alias) => normalizeIdentity(alias)));
  const counterpartId = participants.find((participant) => !actorAliasSet.has(participant)) ?? participants[0] ?? '';

  const timestamp = params.lastMessageAt ? new Date(params.lastMessageAt) : new Date();

  return {
    id: params.conversationId,
    participants,
    participantsKey: params.participantsKey,
    counterpartId,
    counterpartProfile: {},
    participantProfiles: {},
    preferences: {
      pinned: false,
      muted: false,
      archived: false,
      lastReadAt: null,
    },
    lastMessage: params.lastMessage ?? '',
    lastMessageType: params.lastMessageType ?? 'text',
    lastMessageSenderId: normalizeIdentity(params.lastMessageSenderId ?? ''),
    lastMessageAt: timestamp.toISOString(),
    unreadCount: Math.max(0, params.unreadCount),
  };
}

function mergeParticipantProfiles(
  conversation: ConversationDocument,
  senderId: string,
  receiverId: string,
  senderProfile?: Record<string, unknown>,
  receiverProfile?: Record<string, unknown>,
): void {
  if (!(conversation.participantProfiles instanceof Map)) {
    conversation.participantProfiles = new Map();
  }

  if (senderProfile && Object.keys(senderProfile).length > 0) {
    (conversation.participantProfiles as Map<string, Record<string, unknown>>).set(senderId, senderProfile);
  }

  if (receiverProfile && Object.keys(receiverProfile).length > 0) {
    (conversation.participantProfiles as Map<string, Record<string, unknown>>).set(receiverId, receiverProfile);
  }
}

function ensureParticipantSettings(conversation: ConversationDocument, participantIds: string[]): void {
  if (!(conversation.participantSettings instanceof Map)) {
    conversation.participantSettings = new Map();
  }

  for (const participantId of participantIds) {
    if ((conversation.participantSettings as Map<string, unknown>).has(participantId)) {
      continue;
    }

    (conversation.participantSettings as Map<string, Record<string, unknown>>).set(participantId, {
      pinned: false,
      muted: false,
      archived: false,
      lastReadAt: null,
    });
  }
}

export const messagesService = {
  async getConversationsForUser(params: {
    requestedUserId: string;
    actorAliases: string[];
    search?: string;
    unreadOnly?: boolean;
    archived?: boolean;
  }): Promise<{ items: ReturnType<typeof toConversationSummary>[]; totalItems: number }> {
    ensureMongoReady();

    const actorAliases = ensureActorAliases(params.actorAliases);
    const actorAliasSet = new Set(actorAliases);
    const requestedUserId = normalizeIdentity(params.requestedUserId);

    if (!actorAliasSet.has(requestedUserId)) {
      throw new AppError(403, 'You can only list your own conversations.');
    }

    const query: any = {
      participants: requestedUserId,
    };

    const archivedPath = `participantSettings.${requestedUserId}.archived`;

    if (params.archived === true) {
      query[archivedPath] = true;
    } else {
      query[archivedPath] = { $ne: true };
    }

    if (params.search && params.search.trim()) {
      const searchRegex = buildRegex(params.search.trim());
      query.$or = [
        {
          lastMessage: searchRegex,
        },
        {
          participantsKey: searchRegex,
        },
      ];
    }

    const conversations = await ConversationModel.find(query).sort({ lastMessageAt: -1 });

    if (conversations.length === 0) {
      if (params.archived === true) {
        return { items: [], totalItems: 0 };
      }

      const fallbackRows = await BuyerMessageModel.aggregate<{
        _id: string;
        participants: string[];
        lastMessageText: string;
        lastMessageType: string;
        lastMessageSenderId: string;
        lastMessageAt: Date;
        unreadCount: number;
      }>([
        {
          $addFields: {
            senderNormalized: { $toUpper: '$senderId' },
            receiverNormalized: { $toUpper: '$receiverId' },
          },
        },
        {
          $match: {
            $or: [
              { senderNormalized: { $in: actorAliases } },
              { receiverNormalized: { $in: actorAliases } },
            ],
          },
        },
        {
          $addFields: {
            participantsKey: {
              $cond: [
                { $lt: ['$senderNormalized', '$receiverNormalized'] },
                { $concat: ['$senderNormalized', '::', '$receiverNormalized'] },
                { $concat: ['$receiverNormalized', '::', '$senderNormalized'] },
              ],
            },
            participants: {
              $cond: [
                { $lt: ['$senderNormalized', '$receiverNormalized'] },
                ['$senderNormalized', '$receiverNormalized'],
                ['$receiverNormalized', '$senderNormalized'],
              ],
            },
            isUnreadForActor: {
              $and: [{ $in: ['$receiverNormalized', actorAliases] }, { $eq: ['$isRead', false] }],
            },
          },
        },
        {
          $sort: {
            createdAt: -1,
          },
        },
        {
          $group: {
            _id: '$participantsKey',
            participants: { $first: '$participants' },
            lastMessageText: { $first: '$messageText' },
            lastMessageType: { $first: '$messageType' },
            lastMessageSenderId: { $first: '$senderNormalized' },
            lastMessageAt: { $first: '$createdAt' },
            unreadCount: {
              $sum: {
                $cond: ['$isUnreadForActor', 1, 0],
              },
            },
          },
        },
        {
          $sort: {
            lastMessageAt: -1,
          },
        },
      ]);

      const searchRegex = params.search && params.search.trim() ? buildRegex(params.search.trim()) : null;

      const fallbackItems = fallbackRows
        .map((row) => {
          const participants = Array.isArray(row.participants)
            ? row.participants.map((participant) => normalizeIdentity(participant)).filter(Boolean)
            : row._id.split('::').map((participant) => normalizeIdentity(participant)).filter(Boolean);
          const participantsKey = buildParticipantsKey(participants[0] ?? '', participants[1] ?? '');
          const lastMessage = buildMessagePreview(row.lastMessageType ?? 'text', row.lastMessageText ?? '');

          return toFallbackConversationSummary({
            conversationId: participantsKey,
            participantsKey,
            actorAliases,
            unreadCount: Number(row.unreadCount) || 0,
            lastMessage,
            lastMessageType: normalizeMessageType(row.lastMessageType ?? 'text') || 'text',
            lastMessageSenderId: normalizeIdentity(row.lastMessageSenderId ?? ''),
            lastMessageAt: row.lastMessageAt,
          });
        })
        .filter((item) => {
          if (searchRegex && !searchRegex.test(item.lastMessage) && !searchRegex.test(item.participantsKey)) {
            return false;
          }

          if (params.unreadOnly && item.unreadCount <= 0) {
            return false;
          }

          return true;
        })
        .sort((left, right) => new Date(right.lastMessageAt).getTime() - new Date(left.lastMessageAt).getTime());

      if (fallbackItems.length > 0) {
        return {
          items: fallbackItems,
          totalItems: fallbackItems.length,
        };
      }

      return { items: [], totalItems: 0 };
    }

    // Consolidate any duplicate conversations that share seller aliases
    const consolidatedConversations: ConversationDocument[] = [];
    const seenCounterpartAliases = new Set<string>();

    for (const conv of conversations) {
      const cId = getCounterpartId(conv, actorAliasSet);
      const aliases = await getSellerIdentityAliases(cId);
      const matchedAlias = aliases.find((a) => seenCounterpartAliases.has(a));

      if (matchedAlias) {
        const primary = consolidatedConversations.find((p) => {
          const pCounterpart = getCounterpartId(p, actorAliasSet);
          return aliases.includes(pCounterpart);
        });

        if (primary) {
          // Re-parent messages to primary conversation
          BuyerMessageModel.updateMany(
            { conversationId: conv._id },
            { $set: { conversationId: primary._id } }
          ).catch(() => {});

          // Clean up duplicate conversation document
          ConversationModel.deleteOne({ _id: conv._id }).catch(() => {});

          // Preserve latest message
          if (new Date(conv.lastMessageAt).getTime() > new Date(primary.lastMessageAt).getTime()) {
            primary.lastMessage = conv.lastMessage;
            primary.lastMessageType = conv.lastMessageType;
            primary.lastMessageSenderId = conv.lastMessageSenderId;
            primary.lastMessageAt = conv.lastMessageAt;
            primary.save().catch(() => {});
          }
          continue;
        }
      }

      aliases.forEach((a) => seenCounterpartAliases.add(a));
      consolidatedConversations.push(conv);
    }

    const conversationIds = consolidatedConversations.map((conversation) => conversation._id);

    const unreadRows = await BuyerMessageModel.aggregate<{
      _id: Types.ObjectId;
      count: number;
    }>([
      {
        $match: {
          conversationId: { $in: conversationIds },
          receiverId: { $in: actorAliases },
          isRead: false,
        },
      },
      {
        $group: {
          _id: '$conversationId',
          count: { $sum: 1 },
        },
      },
    ]);

    const unreadMap = new Map(unreadRows.map((row) => [row._id.toString(), row.count]));

    const items = consolidatedConversations
      .map((conversation) => {
        const unreadCount = unreadMap.get(conversation._id.toString()) ?? 0;
        return toConversationSummary(conversation, actorAliasSet, unreadCount);
      })
      .filter((item) => {
        if (!params.unreadOnly) {
          return true;
        }

        return item.unreadCount > 0;
      })
      .sort((left, right) => {
        if (left.preferences.pinned !== right.preferences.pinned) {
          return left.preferences.pinned ? -1 : 1;
        }

        return new Date(right.lastMessageAt).getTime() - new Date(left.lastMessageAt).getTime();
      });

    return {
      items,
      totalItems: items.length,
    };
  },

  async getConversationMessages(params: {
    conversationIdOrKey: string;
    actorAliases: string[];
    page: number;
    limit: number;
    search?: string;
  }): Promise<{
    conversation: ReturnType<typeof toConversationSummary>;
    messages: ReturnType<typeof toMessageRecord>[];
    page: number;
    limit: number;
    totalItems: number;
    hasMore: boolean;
  }> {
    const actorAliases = ensureActorAliases(params.actorAliases);
    const normalizedConversationId = normalizeIdentity(params.conversationIdOrKey);
    const actorAliasSet = new Set(actorAliases);
    let conversation: ConversationDocument | null = null;

    if (Types.ObjectId.isValid(normalizedConversationId)) {
      conversation = await ConversationModel.findById(normalizedConversationId);
    }

    if (!conversation) {
      const pairKey = resolvePairKey(normalizedConversationId);

      if (pairKey) {
        conversation = await ConversationModel.findOne({ participantsKey: pairKey });
      }
    }

    const skip = (params.page - 1) * params.limit;

    if (!conversation) {
      const pairKey = resolvePairKey(normalizedConversationId);

      let query: any;
      let participantsKey = pairKey;

      if (pairKey) {
        const participants = pairKey.split('::');

        if (!participants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        query = buildPairMessageQuery(pairKey);
      } else if (Types.ObjectId.isValid(normalizedConversationId)) {
        const conversationObjectId = new Types.ObjectId(normalizedConversationId);

        const latestById = await BuyerMessageModel.findOne({ conversationId: conversationObjectId })
          .sort({ createdAt: -1 });

        if (!latestById) {
          throw new AppError(404, 'Conversation not found.');
        }

        const inferredParticipantsKey = buildParticipantsKey(latestById.senderId, latestById.receiverId);
        const inferredParticipants = inferredParticipantsKey.split('::');

        if (!inferredParticipants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        participantsKey = inferredParticipantsKey;
        query = {
          conversationId: conversationObjectId,
        };
      } else {
        throw new AppError(400, 'Invalid conversation id.');
      }

      if (params.search && params.search.trim()) {
        query.messageText = buildRegex(params.search.trim());
      }

      const [totalItems, rows, unreadCount, latestMessage] = await Promise.all([
        BuyerMessageModel.countDocuments(query),
        BuyerMessageModel.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(params.limit),
        BuyerMessageModel.countDocuments({
          ...query,
          receiverId: { $in: actorAliases },
          isRead: false,
        }),
        BuyerMessageModel.findOne(query).sort({ createdAt: -1 }),
      ]);

      const summary = toFallbackConversationSummary({
        conversationId: normalizedConversationId,
        participantsKey: participantsKey ?? '',
        actorAliases,
        unreadCount,
        lastMessage: latestMessage
          ? buildMessagePreview(latestMessage.messageType, latestMessage.messageText)
          : '',
        lastMessageType: latestMessage?.messageType ?? 'text',
        lastMessageSenderId: latestMessage?.senderId ?? '',
        lastMessageAt: latestMessage?.createdAt ?? null,
      });

      return {
        conversation: summary,
        messages: rows.reverse().map((row) => toMessageRecord(row)),
        page: params.page,
        limit: params.limit,
        totalItems,
        hasMore: skip + rows.length < totalItems,
      };
    }

    if (!isParticipant(conversation, actorAliasSet)) {
      throw new AppError(403, 'You are not allowed to access this conversation.');
    }

    const counterpartId = getCounterpartId(conversation, actorAliasSet);
    const counterpartAliases = await getSellerIdentityAliases(counterpartId);

    const query: any = {
      $or: [
        { conversationId: conversation._id },
        { senderId: { $in: actorAliases }, receiverId: { $in: counterpartAliases } },
        { senderId: { $in: counterpartAliases }, receiverId: { $in: actorAliases } },
      ],
    };

    // Auto re-parent split messages and clean duplicates
    BuyerMessageModel.updateMany(
      {
        conversationId: { $ne: conversation._id },
        $or: [
          { senderId: { $in: actorAliases }, receiverId: { $in: counterpartAliases } },
          { senderId: { $in: counterpartAliases }, receiverId: { $in: actorAliases } },
        ],
      },
      { $set: { conversationId: conversation._id } },
    ).catch(() => {});

    ConversationModel.deleteMany({
      _id: { $ne: conversation._id },
      participants: { $in: actorAliases },
      $or: [
        { participants: { $in: counterpartAliases } },
        {
          participantsKey: {
            $in: counterpartAliases.map((alias) => buildParticipantsKey(actorAliases[0] || '', alias)),
          },
        },
      ],
    }).catch(() => {});

    if (params.search && params.search.trim()) {
      query.messageText = buildRegex(params.search.trim());
    }

    const [totalItems, rows, unreadCount] = await Promise.all([
      BuyerMessageModel.countDocuments(query),
      BuyerMessageModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(params.limit),
      BuyerMessageModel.countDocuments({
        conversationId: conversation._id,
        receiverId: { $in: actorAliases },
        isRead: false,
      }),
    ]);

    return {
      conversation: toConversationSummary(conversation, actorAliasSet, unreadCount),
      messages: rows.reverse().map((row) => toMessageRecord(row)),
      page: params.page,
      limit: params.limit,
      totalItems,
      hasMore: skip + rows.length < totalItems,
    };
  },

  async sendMessage(params: {
    payload: SendMessageBody;
    actorAliases: string[];
    isRecipientOnline?: (participantId: string) => boolean;
  }): Promise<{
    conversation: ReturnType<typeof toConversationSummary>;
    message: ReturnType<typeof toMessageRecord>;
    duplicate: boolean;
  }> {
    ensureMongoReady();

    const actorAliases = ensureActorAliases(params.actorAliases);
    const actorAliasSet = new Set(actorAliases);
    const senderId = normalizeIdentity(params.payload.senderId);
    const receiverId = normalizeIdentity(params.payload.receiverId);

    if (!actorAliasSet.has(senderId)) {
      throw new AppError(403, 'senderId must match your authenticated identity.');
    }

    if (senderId === receiverId) {
      throw new AppError(400, 'Sender and receiver must be different.');
    }

    const receiverAliases = await getSellerIdentityAliases(receiverId);
    const participantsKey = buildParticipantsKey(senderId, receiverId);

    let conversation = await ConversationModel.findOne({
      $or: [
        { participantsKey },
        {
          participants: senderId,
          $or: [
            { participants: { $in: receiverAliases } },
            {
              participantsKey: {
                $in: receiverAliases.map((alias) => buildParticipantsKey(senderId, alias)),
              },
            },
          ],
        },
      ],
    });

    if (!conversation) {
      conversation = new ConversationModel({
        participants: participantsKey.split('::'),
        participantsKey,
        participantProfiles: new Map(),
        participantSettings: new Map(),
        lastMessageAt: new Date(),
      });
    }

    mergeParticipantProfiles(
      conversation,
      senderId,
      receiverId,
      params.payload.senderProfile,
      params.payload.receiverProfile,
    );
    ensureParticipantSettings(conversation, conversation.participants);

    const maybeClientMessageId = params.payload.clientMessageId?.trim();

    if (maybeClientMessageId) {
      const existingMessage = await BuyerMessageModel.findOne({
        conversationId: conversation._id,
        senderId,
        clientMessageId: maybeClientMessageId,
      });

      if (existingMessage) {
        const unreadCount = await BuyerMessageModel.countDocuments({
          conversationId: conversation._id,
          receiverId: { $in: actorAliases },
          isRead: false,
        });

        return {
          conversation: toConversationSummary(conversation, actorAliasSet, unreadCount),
          message: toMessageRecord(existingMessage),
          duplicate: true,
        };
      }
    }

    const trimmedText = params.payload.messageText.trim();
    const inferredType =
      params.payload.media && params.payload.media.mimeType?.startsWith('image/')
        ? 'image'
        : params.payload.media
          ? 'file'
          : params.payload.messageType;

    const recipientOnline = params.isRecipientOnline?.(receiverId) ?? false;

    const message = new BuyerMessageModel({
      conversationId: conversation._id,
      senderId,
      receiverId,
      clientMessageId: maybeClientMessageId,
      messageText: trimmedText,
      messageType: inferredType,
      media: params.payload.media ?? null,
      context: params.payload.context ?? null,
      isRead: false,
      deliveryStatus: recipientOnline ? 'delivered' : 'sent',
      deliveredAt: recipientOnline ? new Date() : undefined,
    });
    await message.save();

    conversation.lastMessage =
      inferredType === 'text'
        ? trimmedText
        : inferredType === 'image'
          ? '[Image]'
          : inferredType === 'file'
            ? '[File]'
            : '[System message]';
    conversation.lastMessageType = inferredType;
    conversation.lastMessageSenderId = senderId;
    conversation.lastMessageAt = new Date();

    const senderSettings =
      (conversation.participantSettings as Map<string, Record<string, unknown>>).get(senderId) ?? {};
    senderSettings.archived = false;
    (conversation.participantSettings as Map<string, Record<string, unknown>>).set(senderId, senderSettings);

    await conversation.save();

    await NotificationModel.create({
      recipientId: receiverId,
      actorId: senderId,
      type: 'message',
      title: 'New message',
      body: trimmedText || 'You received a new attachment.',
      entityType: 'conversation',
      entityId: conversation._id.toString(),
      metadata: {
        conversationId: conversation._id.toString(),
        messageId: message._id.toString(),
      },
    });

    const unreadCount = await BuyerMessageModel.countDocuments({
      conversationId: conversation._id,
      receiverId: { $in: actorAliases },
      isRead: false,
    });

    const conversationSummary = toConversationSummary(conversation, actorAliasSet, unreadCount);
    const messageRecord = toMessageRecord(message);

    void dispatchMessageSyncToSeller({
      event: 'message:created',
      message: messageRecord,
      conversation: conversationSummary,
    });

    return {
      conversation: conversationSummary,
      message: messageRecord,
      duplicate: false,
    };
  },

  async markConversationRead(params: {
    conversationIdOrKey: string;
    actorAliases: string[];
    readerId?: string;
  }): Promise<{
    conversationId: string;
    participantIds: string[];
    readerId: string;
    updatedCount: number;
    updatedAt: string;
  }> {
    const actorAliases = ensureActorAliases(params.actorAliases);
    const normalizedConversationId = normalizeIdentity(params.conversationIdOrKey);
    const actorAliasSet = new Set(actorAliases);
    let conversation: ConversationDocument | null = null;

    if (Types.ObjectId.isValid(normalizedConversationId)) {
      conversation = await ConversationModel.findById(normalizedConversationId);
    }

    if (!conversation) {
      const pairKey = resolvePairKey(normalizedConversationId);

      if (pairKey) {
        conversation = await ConversationModel.findOne({ participantsKey: pairKey });
      }
    }

    const readerId = normalizeIdentity(params.readerId ?? '') || (actorAliases[0] ?? '');

    if (!readerId) {
      throw new AppError(401, 'Authorization required.');
    }

    if (!actorAliasSet.has(readerId)) {
      throw new AppError(403, 'readerId must match your authenticated identity.');
    }

    const updatedAt = new Date();
    let messageReadQuery: any;
    let participantIds: string[] = [];
    let notificationConversationId: string | null = null;

    if (conversation) {
      if (!isParticipant(conversation, actorAliasSet)) {
        throw new AppError(403, 'You are not allowed to access this conversation.');
      }

      messageReadQuery = {
        conversationId: conversation._id,
        receiverId: { $in: actorAliases },
        isRead: false,
      };
      participantIds = conversation.participants;
      notificationConversationId = conversation._id.toString();
    } else {
      const pairKey = resolvePairKey(normalizedConversationId);

      if (pairKey) {
        const participants = pairKey.split('::');

        if (!participants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        participantIds = participants;
        messageReadQuery = {
          ...buildPairMessageQuery(pairKey),
          receiverId: { $in: actorAliases },
          isRead: false,
        };

        const resolvedConversation = await ConversationModel.findOne({ participantsKey: pairKey });
        notificationConversationId = resolvedConversation?._id.toString() ?? null;
      } else if (Types.ObjectId.isValid(normalizedConversationId)) {
        const conversationObjectId = new Types.ObjectId(normalizedConversationId);
        const latestMessage = await BuyerMessageModel.findOne({ conversationId: conversationObjectId })
          .sort({ createdAt: -1 });

        if (!latestMessage) {
          throw new AppError(404, 'Conversation not found.');
        }

        const inferredParticipants = uniqueNormalizedIds([latestMessage.senderId, latestMessage.receiverId]);

        if (!inferredParticipants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        participantIds = inferredParticipants;
        messageReadQuery = {
          conversationId: conversationObjectId,
          receiverId: { $in: actorAliases },
          isRead: false,
        };
        notificationConversationId = normalizedConversationId;
      } else {
        throw new AppError(400, 'Invalid conversation id.');
      }
    }

    const updateResult = await BuyerMessageModel.updateMany(
      messageReadQuery,
      {
        $set: {
          isRead: true,
          seenAt: updatedAt,
          deliveryStatus: 'seen',
        },
      },
    );

    if (notificationConversationId) {
      await NotificationModel.updateMany(
        {
          recipientId: { $in: actorAliases },
          type: 'message',
          isRead: false,
          'metadata.conversationId': notificationConversationId,
        },
        {
          $set: {
            isRead: true,
          },
        },
      );
    }

    if (conversation) {
      ensureParticipantSettings(conversation, conversation.participants);
      const participantIdSet = new Set(conversation.participants.map((participant) => normalizeIdentity(participant)));

      for (const alias of actorAliases) {
        if (!participantIdSet.has(alias)) {
          continue;
        }

        const existing =
          (conversation.participantSettings as Map<string, Record<string, unknown>>).get(alias) ?? {};
        existing.lastReadAt = updatedAt;
        existing.archived = false;
        (conversation.participantSettings as Map<string, Record<string, unknown>>).set(alias, existing);
      }

      await conversation.save();
    }

    const resolvedConversationId = conversation?._id.toString() ?? normalizedConversationId;

    void dispatchMessageSyncToSeller({
      event: 'message:read',
      conversationId: resolvedConversationId,
      readerId,
    });

    return {
      conversationId: resolvedConversationId,
      participantIds,
      readerId,
      updatedCount: updateResult.modifiedCount,
      updatedAt: updatedAt.toISOString(),
    };
  },

  async deleteConversation(params: {
    conversationIdOrKey: string;
    actorAliases: string[];
  }): Promise<{ conversationId: string; deletedMessages: number; deletedNotifications: number }> {
    const actorAliases = ensureActorAliases(params.actorAliases);
    const actorAliasSet = new Set(actorAliases);
    const normalizedConversationId = normalizeIdentity(params.conversationIdOrKey);

    let conversation: ConversationDocument | null = null;

    if (Types.ObjectId.isValid(normalizedConversationId)) {
      conversation = await ConversationModel.findById(normalizedConversationId);
    }

    if (!conversation) {
      const pairKey = resolvePairKey(normalizedConversationId);

      if (pairKey) {
        conversation = await ConversationModel.findOne({ participantsKey: pairKey });
      }
    }

    let deleteMessagesQuery: any;
    let deleteNotificationsQuery: any = null;

    if (conversation) {
      if (!isParticipant(conversation, actorAliasSet)) {
        throw new AppError(403, 'You are not allowed to access this conversation.');
      }

      deleteMessagesQuery = {
        conversationId: conversation._id,
      };
      deleteNotificationsQuery = {
        'metadata.conversationId': conversation._id.toString(),
      };
    } else {
      const pairKey = resolvePairKey(normalizedConversationId);

      if (pairKey) {
        const participants = pairKey.split('::');

        if (!participants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        deleteMessagesQuery = buildPairMessageQuery(pairKey);

        const resolvedConversation = await ConversationModel.findOne({ participantsKey: pairKey });
        if (resolvedConversation) {
          deleteNotificationsQuery = {
            'metadata.conversationId': resolvedConversation._id.toString(),
          };
          conversation = resolvedConversation;
        }
      } else if (Types.ObjectId.isValid(normalizedConversationId)) {
        const conversationObjectId = new Types.ObjectId(normalizedConversationId);
        const latestMessage = await BuyerMessageModel.findOne({ conversationId: conversationObjectId })
          .sort({ createdAt: -1 });

        if (!latestMessage) {
          throw new AppError(404, 'Conversation not found.');
        }

        const inferredParticipants = uniqueNormalizedIds([latestMessage.senderId, latestMessage.receiverId]);

        if (!inferredParticipants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        deleteMessagesQuery = {
          conversationId: conversationObjectId,
        };
        deleteNotificationsQuery = {
          'metadata.conversationId': normalizedConversationId,
        };
      } else {
        throw new AppError(400, 'Invalid conversation id.');
      }
    }

    const [messageResult, notificationResult] = await Promise.all([
      BuyerMessageModel.deleteMany(deleteMessagesQuery),
      deleteNotificationsQuery
        ? NotificationModel.deleteMany(deleteNotificationsQuery)
        : Promise.resolve({ deletedCount: 0 }),
    ]);

    if (conversation) {
      await ConversationModel.deleteOne({ _id: conversation._id });
    }

    return {
      conversationId: conversation?._id.toString() ?? normalizedConversationId,
      deletedMessages: messageResult.deletedCount ?? 0,
      deletedNotifications: notificationResult.deletedCount ?? 0,
    };
  },

  async updateConversationPreferences(params: {
    conversationIdOrKey: string;
    actorAliases: string[];
    payload: ConversationPreferencesBody;
  }): Promise<{ conversationId: string; actorId: string; preferences: Record<string, unknown> }> {
    const actorAliases = ensureActorAliases(params.actorAliases);
    const actorAliasSet = new Set(actorAliases);
    const conversation = await resolveConversationOrThrow(params.conversationIdOrKey, actorAliases);
    const actorId = normalizeIdentity(params.payload.actorId);

    if (!actorAliasSet.has(actorId)) {
      throw new AppError(403, 'actorId must match your authenticated identity.');
    }

    if (!conversation.participants.includes(actorId)) {
      throw new AppError(403, 'Only participants can update conversation preferences.');
    }

    ensureParticipantSettings(conversation, conversation.participants);

    const existing =
      (conversation.participantSettings as Map<string, Record<string, unknown>>).get(actorId) ?? {};

    if (params.payload.pinned !== undefined) {
      existing.pinned = params.payload.pinned;
    }

    if (params.payload.muted !== undefined) {
      existing.muted = params.payload.muted;
    }

    if (params.payload.archived !== undefined) {
      existing.archived = params.payload.archived;
    }

    (conversation.participantSettings as Map<string, Record<string, unknown>>).set(actorId, existing);
    await conversation.save();

    return {
      conversationId: conversation._id.toString(),
      actorId,
      preferences: existing,
    };
  },

  async getNotifications(params: {
    actorAliases: string[];
    query: NotificationsQuery;
  }): Promise<{
    items: ReturnType<typeof toNotificationRecord>[];
    page: number;
    limit: number;
    totalItems: number;
    unreadCount: number;
  }> {
    ensureMongoReady();

    const actorAliases = ensureActorAliases(params.actorAliases);

    const query: any = {
      recipientId: {
        $in: actorAliases,
      },
    };

    if (params.query.type) {
      query.type = params.query.type;
    }

    if (params.query.isRead !== undefined) {
      query.isRead = params.query.isRead;
    }

    if (params.query.search) {
      const searchRegex = buildRegex(params.query.search);
      query.$or = [{ title: searchRegex }, { body: searchRegex }];
    }

    const skip = (params.query.page - 1) * params.query.limit;

    const [totalItems, unreadCount, rows] = await Promise.all([
      NotificationModel.countDocuments(query),
      NotificationModel.countDocuments({ recipientId: { $in: actorAliases }, isRead: false }),
      NotificationModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(params.query.limit),
    ]);

    return {
      items: rows.map((row) => toNotificationRecord(row)),
      page: params.query.page,
      limit: params.query.limit,
      totalItems,
      unreadCount,
    };
  },

  async markNotificationRead(params: {
    notificationId: string;
    actorAliases: string[];
  }): Promise<{ id: string; isRead: boolean }> {
    ensureMongoReady();

    const actorAliases = ensureActorAliases(params.actorAliases);

    const notification = await NotificationModel.findOneAndUpdate(
      {
        _id: params.notificationId,
        recipientId: { $in: actorAliases },
      },
      {
        $set: {
          isRead: true,
        },
      },
      {
        returnDocument: 'after',
      },
    );

    if (!notification) {
      throw new AppError(404, 'Notification not found.');
    }

    return {
      id: notification._id.toString(),
      isRead: notification.isRead,
    };
  },

  async markAllNotificationsRead(params: {
    actorAliases: string[];
  }): Promise<{ updatedCount: number }> {
    ensureMongoReady();

    const actorAliases = ensureActorAliases(params.actorAliases);

    const result = await NotificationModel.updateMany(
      {
        recipientId: { $in: actorAliases },
        isRead: false,
      },
      {
        $set: {
          isRead: true,
        },
      },
    );

    return {
      updatedCount: result.modifiedCount,
    };
  },

  async getInquiries(params: {
    actorAliases: string[];
    query: InquiriesQuery;
  }): Promise<{
    items: ReturnType<typeof toInquiryRecord>[];
    page: number;
    limit: number;
    totalItems: number;
  }> {
    ensureMongoReady();

    const actorAliases = ensureActorAliases(params.actorAliases);

    const query: any = {};

    if (params.query.scope === 'customer') {
      query.customerId = { $in: actorAliases };
    } else if (params.query.scope === 'seller') {
      query.sellerId = { $in: actorAliases };
    } else {
      query.$or = [{ customerId: { $in: actorAliases } }, { sellerId: { $in: actorAliases } }];
    }

    if (params.query.status) {
      query.status = params.query.status;
    }

    if (params.query.priority) {
      query.priority = params.query.priority;
    }

    if (params.query.search) {
      const searchRegex = buildRegex(params.query.search);
      const existingOrConditions: Record<string, unknown>[] = Array.isArray(query.$or) ? query.$or : [];
      query.$or = [
        ...existingOrConditions,
        { subject: searchRegex },
        { message: searchRegex },
        { 'replies.message': searchRegex },
      ];
    }

    const skip = (params.query.page - 1) * params.query.limit;

    const [totalItems, rows] = await Promise.all([
      CustomerInquiryModel.countDocuments(query),
      CustomerInquiryModel.find(query)
        .sort({ lastMessageAt: -1, updatedAt: -1 })
        .skip(skip)
        .limit(params.query.limit),
    ]);

    return {
      items: rows.map((row) => toInquiryRecord(row)),
      page: params.query.page,
      limit: params.query.limit,
      totalItems,
    };
  },

  async createInquiry(params: {
    actorAliases: string[];
    payload: CreateInquiryBody;
  }): Promise<{ inquiry: ReturnType<typeof toInquiryRecord> }> {
    ensureMongoReady();

    const actorAliases = ensureActorAliases(params.actorAliases);
    const actorAliasSet = new Set(actorAliases);
    const customerId = normalizeIdentity(params.payload.customerId);
    const sellerId = normalizeIdentity(params.payload.sellerId);

    if (!actorAliasSet.has(customerId)) {
      throw new AppError(403, 'customerId must match your authenticated identity.');
    }

    if (customerId === sellerId) {
      throw new AppError(400, 'Inquiry customer and seller must be different identities.');
    }

    const inquiryPayload: Record<string, unknown> = {
      customerId,
      sellerId,
      targetType: params.payload.targetType,
      subject: params.payload.subject,
      message: params.payload.message,
      status: 'open',
      priority: params.payload.priority,
      isReadBySeller: false,
      isReadByCustomer: true,
      customerProfile: params.payload.customerProfile ?? {},
      sellerProfile: params.payload.sellerProfile ?? {},
      replies: [],
      lastMessageAt: new Date(),
      metadata: params.payload.metadata ?? {},
    };

    if (params.payload.shopId) {
      inquiryPayload.shopId = params.payload.shopId;
    }

    if (params.payload.targetId) {
      inquiryPayload.targetId = params.payload.targetId;
    }

    const inquiry = new CustomerInquiryModel(inquiryPayload);
    await inquiry.save();

    await NotificationModel.create({
      recipientId: sellerId,
      actorId: customerId,
      type: 'inquiry_new',
      title: 'New inquiry',
      body: params.payload.subject,
      entityType: 'inquiry',
      entityId: inquiry._id.toString(),
      metadata: {
        inquiryId: inquiry._id.toString(),
        targetType: params.payload.targetType,
        targetId: params.payload.targetId,
      },
    });

    const inquiryRecord = toInquiryRecord(inquiry);
    void dispatchMessageSyncToSeller({
      event: 'inquiry:created',
      inquiry: inquiryRecord,
    });

    return {
      inquiry: inquiryRecord,
    };
  },

  async replyToInquiry(params: {
    actorAliases: string[];
    inquiryId: string;
    payload: InquiryReplyBody;
  }): Promise<{ inquiry: ReturnType<typeof toInquiryRecord> }> {
    ensureMongoReady();

    const actorAliases = ensureActorAliases(params.actorAliases);
    const actorAliasSet = new Set(actorAliases);
    const senderId = normalizeIdentity(params.payload.senderId);

    if (!actorAliasSet.has(senderId)) {
      throw new AppError(403, 'senderId must match your authenticated identity.');
    }

    const inquiry = await CustomerInquiryModel.findById(params.inquiryId);

    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found.');
    }

    const isCustomer = inquiry.customerId === senderId;
    const isSeller = inquiry.sellerId === senderId;

    if (!isCustomer && !isSeller) {
      throw new AppError(403, 'Only inquiry participants can reply.');
    }

    const senderRole = isSeller ? 'seller' : 'customer';
    inquiry.replies.push({
      senderId,
      senderRole,
      message: params.payload.message,
      createdAt: new Date(),
    });
    inquiry.lastMessageAt = new Date();

    if (senderRole === 'customer') {
      inquiry.isReadBySeller = false;
      inquiry.isReadByCustomer = true;
    } else {
      inquiry.isReadBySeller = true;
      inquiry.isReadByCustomer = false;
    }

    if (inquiry.status === 'open') {
      inquiry.status = 'in_progress';
    }

    await inquiry.save();

    const recipientId = senderRole === 'customer' ? inquiry.sellerId : inquiry.customerId;

    await NotificationModel.create({
      recipientId,
      actorId: senderId,
      type: 'inquiry_reply',
      title: 'New inquiry reply',
      body: params.payload.message,
      entityType: 'inquiry',
      entityId: inquiry._id.toString(),
      metadata: {
        inquiryId: inquiry._id.toString(),
      },
    });

    const inquiryRecord = toInquiryRecord(inquiry);
    void dispatchMessageSyncToSeller({
      event: 'inquiry:replied',
      inquiryId: inquiry._id.toString(),
      reply: {
        senderId,
        senderRole,
        message: params.payload.message,
        createdAt: new Date().toISOString(),
      },
      status: inquiry.status,
    });

    return {
      inquiry: inquiryRecord,
    };
  },

  async updateInquiryStatus(params: {
    actorAliases: string[];
    inquiryId: string;
    status: 'open' | 'in_progress' | 'resolved' | 'closed';
  }): Promise<{ inquiry: ReturnType<typeof toInquiryRecord> }> {
    ensureMongoReady();

    const actorAliases = ensureActorAliases(params.actorAliases);
    const actorAliasSet = new Set(actorAliases);
    const inquiry = await CustomerInquiryModel.findById(params.inquiryId);

    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found.');
    }

    if (!actorAliasSet.has(inquiry.sellerId)) {
      throw new AppError(403, 'Only seller can update inquiry status.');
    }

    inquiry.status = params.status;
    inquiry.lastMessageAt = new Date();
    inquiry.isReadByCustomer = false;
    inquiry.isReadBySeller = true;
    await inquiry.save();

    await NotificationModel.create({
      recipientId: inquiry.customerId,
      actorId: inquiry.sellerId,
      type: 'inquiry_status',
      title: 'Inquiry status updated',
      body: `Status changed to ${params.status}.`,
      entityType: 'inquiry',
      entityId: inquiry._id.toString(),
      metadata: {
        inquiryId: inquiry._id.toString(),
        status: params.status,
      },
    });

    const inquiryRecord = toInquiryRecord(inquiry);
    void dispatchMessageSyncToSeller({
      event: 'inquiry:status_updated',
      inquiryId: inquiry._id.toString(),
      status: params.status,
    });

    return {
      inquiry: inquiryRecord,
    };
  },

  async markInquiryRead(params: {
    actorAliases: string[];
    inquiryId: string;
  }): Promise<{ inquiry: ReturnType<typeof toInquiryRecord> }> {
    ensureMongoReady();

    const actorAliases = ensureActorAliases(params.actorAliases);
    const actorAliasSet = new Set(actorAliases);
    const inquiry = await CustomerInquiryModel.findById(params.inquiryId);

    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found.');
    }

    const isCustomer = actorAliasSet.has(inquiry.customerId);
    const isSeller = actorAliasSet.has(inquiry.sellerId);

    if (!isCustomer && !isSeller) {
      throw new AppError(403, 'Only inquiry participants can update read state.');
    }

    if (isCustomer) {
      inquiry.isReadByCustomer = true;
    }

    if (isSeller) {
      inquiry.isReadBySeller = true;
    }

    await inquiry.save();

    return {
      inquiry: toInquiryRecord(inquiry),
    };
  },
};
