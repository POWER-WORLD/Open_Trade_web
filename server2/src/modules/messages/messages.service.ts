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
import { prisma } from '../../config/db';
import { getPublicOrderNumber } from '../orders/orderUtils';
import { emitNotificationNew } from './messages.socket';
import type {
  ConversationPreferencesBody,
  CreateInquiryBody,
  CreateInternalNotificationBody,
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
      signal: AbortSignal.timeout(2500),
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

export function formatIdentity(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toUpperCase();
}

export function formatMessageType(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase();
}

export function uniqueIdentifiers(values: Array<string | null | undefined>): string[] {
  const uniqueIds = new Set<string>();

  for (const value of values) {
    const formatted = formatIdentity(value);
    if (formatted.length > 0) {
      uniqueIds.add(formatted);
    }
  }

  return [...uniqueIds];
}

export const normalizeIdentity = formatIdentity;
export const normalizeMessageType = formatMessageType;
export const uniqueNormalizedIds = uniqueIdentifiers;

export function buildParticipantsKey(left: string, right: string): string {
  const a = formatIdentity(left);
  const b = formatIdentity(right);
  return a <= b ? `${a}::${b}` : `${b}::${a}`;
}

export async function getSellerIdentityAliases(rawId: string): Promise<string[]> {
  const norm = formatIdentity(rawId);
  if (!norm) return [];
  const aliases = new Set<string>([norm]);

  try {
    const resolved = await marketplaceService.getShopSellerAliases(rawId);
    if (resolved.seller_id) aliases.add(formatIdentity(resolved.seller_id));
    if (resolved.shop_id) aliases.add(formatIdentity(resolved.shop_id));
    if (resolved.provider_id) aliases.add(formatIdentity(resolved.provider_id));
  } catch {
    // ignore
  }

  return Array.from(aliases).filter(Boolean);
}

function ensureActorAliases(actorAliases: string[]): string[] {
  const aliases = uniqueIdentifiers(actorAliases);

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
  const pair_input = formatIdentity(input);
  const pairCandidate = pair_input.startsWith('PAIR:')
    ? pair_input.slice('PAIR:'.length)
    : pair_input;

  if (!pairCandidate.includes('::')) {
    return null;
  }

  const parts = pairCandidate
    .split('::')
    .map((part) => formatIdentity(part))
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
  $or: Array<{ message_sender_id: string; message_receiver_id: string }>;
} {
  const [left = '', right = ''] = participantsKey.split('::');

  return {
    $or: [
      {
        message_sender_id: left,
        message_receiver_id: right,
      },
      {
        message_sender_id: right,
        message_receiver_id: left,
      },
    ],
  };
}

function buildMessagePreview(messageType: string, message_content: string): string {
  const formatted_type = formatMessageType(messageType);
  const trimmedText = message_content.trim();

  if (trimmedText.length > 0) {
    return trimmedText;
  }

  if (formatted_type === 'image') {
    return '[Image]';
  }

  if (formatted_type === 'file') {
    return '[File]';
  }

  if (formatted_type === 'system') {
    return '[System message]';
  }

  return '[Message]';
}

function isParticipant(conversation: ConversationDocument, actorAliases: Set<string>): boolean {
  return conversation.participants.some((participant) => actorAliases.has(formatIdentity(participant)));
}

function getCounterpartId(conversation: ConversationDocument, actorAliases: Set<string>): string {
  const counterpart = conversation.participants.find(
    (participant) => !actorAliases.has(formatIdentity(participant)),
  );

  return counterpart ?? conversation.participants[0] ?? '';
}

function getParticipantSetting(conversation: ConversationDocument, participantId: string): {
  pinned: boolean;
  muted: boolean;
  archived: boolean;
  last_read_at: string | null;
} {
  const settingsEntry =
    conversation.participant_settings instanceof Map
      ? (conversation.participant_settings.get(participantId) as
          | { pinned?: boolean; muted?: boolean; archived?: boolean; last_read_at?: Date | null }
          | undefined)
      : (conversation.participant_settings as Record<
          string,
          { pinned?: boolean; muted?: boolean; archived?: boolean; last_read_at?: Date | null }
        > | undefined)?.[participantId];

  return {
    pinned: settingsEntry?.pinned ?? false,
    muted: settingsEntry?.muted ?? false,
    archived: settingsEntry?.archived ?? false,
    last_read_at: toDateIso(settingsEntry?.last_read_at),
  };
}

function toConversationSummary(
  conversation: ConversationDocument,
  actorAliases: Set<string>,
  unreadCount: number,
): {
  conversation_id: string;
  id?: string;
  participants: string[];
  participants_key: string;
  participantsKey?: string;
  counterpart_id: string;
  counterpartId?: string;
  counterpart_profile: Record<string, unknown>;
  counterpartProfile?: Record<string, unknown>;
  participant_profiles: Record<string, unknown>;
  preferences: {
    pinned: boolean;
    muted: boolean;
    archived: boolean;
    last_read_at: string | null;
  };
  message_content: string;
  lastMessage?: string;
  message_type: string;
  lastMessageType?: string;
  message_sender_id: string;
  lastMessageSenderId?: string;
  message_created_at: string;
  lastMessageAt?: string;
  unread_count: number;
  unreadCount?: number;
} {
  const counterpartId = getCounterpartId(conversation, actorAliases);
  const profilesMap = (conversation.participant_profiles instanceof Map
    ? Object.fromEntries(conversation.participant_profiles.entries())
    : (conversation.participant_profiles as Record<string, unknown>)) ?? {};
  const counterpartProfile = (profilesMap[counterpartId] as Record<string, unknown>) ?? {};

  const preferences = getParticipantSetting(conversation, counterpartId);
  const convId = conversation._id.toString();
  const createdIso = conversation.message_created_at.toISOString();

  return {
    conversation_id: convId,
    id: convId,
    participants: conversation.participants,
    participants_key: conversation.participants_key,
    participantsKey: conversation.participants_key,
    counterpart_id: counterpartId,
    counterpartId: counterpartId,
    counterpart_profile: counterpartProfile,
    counterpartProfile: counterpartProfile,
    participant_profiles: profilesMap,
    preferences,
    message_content: conversation.message_content,
    lastMessage: conversation.message_content,
    message_type: conversation.message_type,
    lastMessageType: conversation.message_type,
    message_sender_id: conversation.message_sender_id,
    lastMessageSenderId: conversation.message_sender_id,
    message_created_at: createdIso,
    lastMessageAt: createdIso,
    unread_count: unreadCount,
    unreadCount: unreadCount,
  };
}

function toMessageRecord(message: BuyerMessageDocument): {
  message_id: string;
  id?: string;
  message_conversation_id: string;
  conversation_id?: string;
  message_sender_id: string;
  sender_id?: string;
  senderId?: string;
  message_receiver_id: string;
  receiver_id?: string;
  receiverId?: string;
  client_message_id: string | null;
  clientMessageId?: string | null;
  message_content: string;
  message_type: string;
  messageType?: string;
  message_media: Record<string, unknown> | null;
  media?: Record<string, unknown> | null;
  context: Record<string, unknown> | null;
  message_is_read: boolean;
  is_read?: boolean;
  isRead?: boolean;
  delivery_status: string;
  deliveryStatus?: string;
  delivered_at: string | null;
  deliveredAt?: string | null;
  seen_at: string | null;
  seenAt?: string | null;
  message_created_at: string;
  created_at?: string;
  createdAt?: string;
  message_updated_at: string;
  updated_at?: string;
  updatedAt?: string;
} {
  const msgId = message._id.toString();
  const convId = message.message_conversation_id.toString();
  const senderId = message.message_sender_id;
  const receiverId = message.message_receiver_id;
  const clientMsgId = message.client_message_id ?? null;
  const content = message.message_content;
  const type = message.message_type;
  const media = (message.message_media as Record<string, unknown> | null) ?? null;
  const context = (message.context as Record<string, unknown> | null) ?? null;
  const isRead = message.message_is_read;
  const deliveryStatus = message.delivery_status;
  const deliveredAt = toDateIso(message.delivered_at);
  const seenAt = toDateIso(message.seen_at);
  const createdAtIso = message.createdAt.toISOString();
  const updatedAtIso = message.updatedAt.toISOString();

  return {
    message_id: msgId,
    id: msgId,
    message_conversation_id: convId,
    conversation_id: convId,
    message_sender_id: senderId,
    sender_id: senderId,
    senderId: senderId,
    message_receiver_id: receiverId,
    receiver_id: receiverId,
    receiverId: receiverId,
    client_message_id: clientMsgId,
    clientMessageId: clientMsgId,
    message_content: content,
    message_type: type,
    messageType: type,
    message_media: media,
    media: media,
    context,
    message_is_read: isRead,
    is_read: isRead,
    isRead: isRead,
    delivery_status: deliveryStatus,
    deliveryStatus: deliveryStatus,
    delivered_at: deliveredAt,
    deliveredAt: deliveredAt,
    seen_at: seenAt,
    seenAt: seenAt,
    message_created_at: createdAtIso,
    created_at: createdAtIso,
    createdAt: createdAtIso,
    message_updated_at: updatedAtIso,
    updated_at: updatedAtIso,
    updatedAt: updatedAtIso,
  };
}

export function toNotificationRecord(notification: NotificationDocument): {
  notification_id: string;
  notification_recipient_id: string;
  actor_id: string;
  notification_type: string;
  notification_title: string;
  notification_content: string;
  entity_type: string | null;
  entity_id: string | null;
  notification_is_read: boolean;
  notification_metadata: Record<string, unknown>;
  notification_created_at: string;
  notification_updated_at: string;
} {
  return {
    notification_id: notification._id.toString(),
    notification_recipient_id: notification.notification_recipient_id,
    actor_id: notification.actor_id,
    notification_type: notification.notification_type,
    notification_title: notification.notification_title,
    notification_content: notification.notification_content,
    entity_type: notification.entity_type ?? null,
    entity_id: notification.entity_id ?? null,
    notification_is_read: notification.notification_is_read,
    notification_metadata: (notification.notification_metadata as Record<string, unknown>) ?? {},
    notification_created_at: notification.createdAt.toISOString(),
    notification_updated_at: notification.updatedAt.toISOString(),
  };
}

function toInquiryRecord(inquiry: CustomerInquiryDocument): {
  inquiry_id: string;
  buyer_id: string;
  seller_id: string;
  shop_id: string | null;
  target_type: string;
  target_id: string | null;
  subject: string;
  message: string;
  status: string;
  priority: string;
  is_read_by_seller: boolean;
  is_read_by_buyer: boolean;
  buyer_profile: Record<string, unknown>;
  seller_profile: Record<string, unknown>;
  replies: Array<{ message_sender_id: string; sender_role: string; message_content: string; message_created_at: string }>;
  message_created_at: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
} {
  return {
    inquiry_id: inquiry._id.toString(),
    buyer_id: inquiry.buyer_id,
    seller_id: inquiry.seller_id,
    shop_id: inquiry.shop_id ?? null,
    target_type: inquiry.target_type,
    target_id: inquiry.target_id ?? null,
    subject: inquiry.subject,
    message: inquiry.message,
    status: inquiry.status,
    priority: inquiry.priority,
    is_read_by_seller: inquiry.is_read_by_seller,
    is_read_by_buyer: inquiry.is_read_by_buyer,
    buyer_profile: (inquiry.buyer_profile as Record<string, unknown>) ?? {},
    seller_profile: (inquiry.seller_profile as Record<string, unknown>) ?? {},
    replies: inquiry.replies.map((reply) => ({
      message_sender_id: reply.message_sender_id,
      sender_role: reply.sender_role,
      message_content: reply.message_content,
      message_created_at: reply.message_created_at.toISOString(),
    })),
    message_created_at: inquiry.message_created_at.toISOString(),
    metadata: (inquiry.metadata as Record<string, unknown>) ?? {},
    created_at: inquiry.createdAt.toISOString(),
    updated_at: inquiry.updatedAt.toISOString(),
  };
}

async function resolveConversationOrThrow(
  conversationIdOrKey: string,
  actorAliases: string[],
): Promise<ConversationDocument> {
  ensureMongoReady();

  const conversation_id_key = formatIdentity(conversationIdOrKey);

  let conversation: ConversationDocument | null = null;

  if (Types.ObjectId.isValid(conversation_id_key)) {
    conversation = await ConversationModel.findById(conversation_id_key);
  }

  if (!conversation) {
    const pairKey = resolvePairKey(conversation_id_key);

    if (pairKey) {
      conversation = await ConversationModel.findOne({ participants_key: pairKey });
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
    .map((participant) => formatIdentity(participant))
    .filter((participant) => participant.length > 0);
  const actorAliasSet = new Set(params.actorAliases.map((alias) => formatIdentity(alias)));
  const counterpartId = participants.find((participant) => !actorAliasSet.has(participant)) ?? participants[0] ?? '';

  const timestamp = params.lastMessageAt ? new Date(params.lastMessageAt) : new Date();

  return {
    conversation_id: params.conversationId,
    participants,
    participants_key: params.participantsKey,
    counterpart_id: counterpartId,
    counterpart_profile: {},
    participant_profiles: {},
    preferences: {
      pinned: false,
      muted: false,
      archived: false,
      last_read_at: null,
    },
    message_content: params.lastMessage ?? '',
    message_type: params.lastMessageType ?? 'text',
    message_sender_id: formatIdentity(params.lastMessageSenderId ?? ''),
    message_created_at: timestamp.toISOString(),
    unread_count: Math.max(0, params.unreadCount),
  };
}

function mergeParticipantProfiles(
  conversation: ConversationDocument,
  senderId: string,
  receiverId: string,
  senderProfile?: Record<string, unknown>,
  receiverProfile?: Record<string, unknown>,
): void {
  if (!(conversation.participant_profiles instanceof Map)) {
    conversation.participant_profiles = new Map();
  }

  if (senderProfile && Object.keys(senderProfile).length > 0) {
    (conversation.participant_profiles as Map<string, Record<string, unknown>>).set(senderId, senderProfile as any);
  }

  if (receiverProfile && Object.keys(receiverProfile).length > 0) {
    (conversation.participant_profiles as Map<string, Record<string, unknown>>).set(receiverId, receiverProfile as any);
  }
}

function ensureParticipantSettings(conversation: ConversationDocument, participantIds: string[]): void {
  if (!(conversation.participant_settings instanceof Map)) {
    conversation.participant_settings = new Map();
  }

  for (const participantId of participantIds) {
    if ((conversation.participant_settings as Map<string, unknown>).has(participantId)) {
      continue;
    }

    (conversation.participant_settings as Map<string, Record<string, unknown>>).set(participantId, {
      pinned: false,
      muted: false,
      archived: false,
      last_read_at: null,
    });
  }
}

function expandRecipientAliases(actorAliases: string[]): string[] {
  const normalized = ensureActorAliases(actorAliases);
  return Array.from(new Set(normalized.flatMap((alias) => [alias, alias.toLowerCase()])));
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
    const requestedUserId = formatIdentity(params.requestedUserId);

    if (!actorAliasSet.has(requestedUserId)) {
      throw new AppError(403, 'You can only list your own conversations.');
    }

    const query: any = {
      participants: requestedUserId,
    };

    const archivedPath = `participant_settings.${requestedUserId}.archived`;

    if (params.archived === true) {
      query[archivedPath] = true;
    } else {
      query[archivedPath] = { $ne: true };
    }

    if (params.search && params.search.trim()) {
      const searchRegex = buildRegex(params.search.trim());
      query.$or = [
        {
          message_content: searchRegex,
        },
        {
          participants_key: searchRegex,
        },
      ];
    }

    const conversations = await ConversationModel.find(query).sort({ message_created_at: -1 });

    if (conversations.length === 0) {
      if (params.archived === true) {
        return { items: [], totalItems: 0 };
      }

      const userVariants = Array.from(
        new Set([requestedUserId, requestedUserId.toLowerCase(), params.requestedUserId.trim()].filter(Boolean)),
      );
      const fallbackRows = await BuyerMessageModel.aggregate<{
        _id: string;
        participants: string[];
        last_message_content: string;
        lastMessageType: string;
        lastMessageSenderId: string;
        lastMessageAt: Date;
        unreadCount: number;
      }>([
        {
          $match: {
            $or: [
              { message_sender_id: { $in: userVariants } },
              { message_receiver_id: { $in: userVariants } },
            ],
          },
        },
        {
          $addFields: {
            senderUpper: { $toUpper: '$message_sender_id' },
            receiverUpper: { $toUpper: '$message_receiver_id' },
          },
        },
        {
          $project: {
            participantsKey: {
              $cond: [
                { $lte: ['$senderUpper', '$receiverUpper'] },
                { $concat: ['$senderUpper', '::', '$receiverUpper'] },
                { $concat: ['$receiverUpper', '::', '$senderUpper'] },
              ],
            },
            senderId: '$message_sender_id',
            receiverId: '$message_receiver_id',
            message_content: '$message_content',
            messageType: '$message_type',
            createdAt: '$createdAt',
            isUnreadForUser: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$receiverUpper', requestedUserId] },
                    { $eq: ['$message_is_read', false] },
                  ],
                },
                1,
                0,
              ],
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
            last_message_content: { $first: '$message_content' },
            lastMessageType: { $first: '$messageType' },
            lastMessageSenderId: { $first: '$senderId' },
            lastMessageAt: { $first: '$createdAt' },
            unreadCount: { $sum: '$isUnreadForUser' },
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
            ? row.participants.map((participant) => formatIdentity(participant)).filter(Boolean)
            : row._id.split('::').map((participant) => formatIdentity(participant)).filter(Boolean);
          const participantsKey = buildParticipantsKey(participants[0] ?? '', participants[1] ?? '');
          const lastMessage = buildMessagePreview(row.lastMessageType ?? 'text', row.last_message_content ?? '');

          return toFallbackConversationSummary({
            conversationId: participantsKey,
            participantsKey,
            actorAliases,
            unreadCount: Number(row.unreadCount) || 0,
            lastMessage,
            lastMessageType: formatMessageType(row.lastMessageType ?? 'text') || 'text',
            lastMessageSenderId: formatIdentity(row.lastMessageSenderId ?? ''),
            lastMessageAt: row.lastMessageAt,
          });
        })
        .filter((item) => {
          if (searchRegex && !searchRegex.test(item.message_content) && !searchRegex.test(item.participants_key)) {
            return false;
          }

          if (params.unreadOnly && item.unread_count <= 0) {
            return false;
          }

          return true;
        })
        .sort((left, right) => new Date(right.message_created_at).getTime() - new Date(left.message_created_at).getTime());

      if (fallbackItems.length > 0) {
        return {
          items: fallbackItems,
          totalItems: fallbackItems.length,
        };
      }

      return { items: [], totalItems: 0 };
    }

    // Deduplicate conversations sharing seller aliases in-memory without write-on-read DB mutations
    const consolidatedConversations: ConversationDocument[] = [];
    const seenCounterpartAliases = new Set<string>();
    const aliasResults = await Promise.all(
      conversations.map((conv) => getSellerIdentityAliases(getCounterpartId(conv, actorAliasSet))),
    );

    for (let idx = 0; idx < conversations.length; idx++) {
      const conv = conversations[idx]!;
      const aliases = aliasResults[idx] ?? [];
      const matchedAlias = aliases.find((a) => seenCounterpartAliases.has(a));

      if (matchedAlias) {
        continue;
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
          message_conversation_id: { $in: conversationIds },
          message_receiver_id: { $in: actorAliases },
          message_is_read: false,
        },
      },
      {
        $group: {
          _id: '$message_conversation_id',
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

        return item.unread_count > 0;
      })
      .sort((left, right) => {
        if (left.preferences.pinned !== right.preferences.pinned) {
          return left.preferences.pinned ? -1 : 1;
        }

        return new Date(right.message_created_at).getTime() - new Date(left.message_created_at).getTime();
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
    const conversation_id_key = formatIdentity(params.conversationIdOrKey);
    const actorAliasSet = new Set(actorAliases);
    let conversation: ConversationDocument | null = null;

    if (Types.ObjectId.isValid(conversation_id_key)) {
      conversation = await ConversationModel.findById(conversation_id_key);
    }

    if (!conversation) {
      const pairKey = resolvePairKey(conversation_id_key);

      if (pairKey) {
        conversation = await ConversationModel.findOne({ participants_key: pairKey });
      }
    }

    const skip = (params.page - 1) * params.limit;

    if (!conversation) {
      const pairKey = resolvePairKey(conversation_id_key);

      let query: any;
      let participantsKey = pairKey;

      if (pairKey) {
        const participants = pairKey.split('::');

        if (!participants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        query = buildPairMessageQuery(pairKey);
      } else if (Types.ObjectId.isValid(conversation_id_key)) {
        const conversationObjectId = new Types.ObjectId(conversation_id_key);

        const latestById = await BuyerMessageModel.findOne({ message_conversation_id: conversationObjectId })
          .sort({ createdAt: -1 });

        if (!latestById) {
          throw new AppError(404, 'Conversation not found.');
        }

        const inferredParticipantsKey = buildParticipantsKey(latestById.message_sender_id, latestById.message_receiver_id);
        const inferredParticipants = inferredParticipantsKey.split('::');

        if (!inferredParticipants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        participantsKey = inferredParticipantsKey;
        query = {
          message_conversation_id: conversationObjectId,
        };
      } else {
        throw new AppError(400, 'Invalid conversation id.');
      }

      if (params.search && params.search.trim()) {
        query.message_content = buildRegex(params.search.trim());
      }

      const [totalItems, rows, unreadCount, latestMessage] = await Promise.all([
        BuyerMessageModel.countDocuments(query),
        BuyerMessageModel.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(params.limit),
        BuyerMessageModel.countDocuments({
          ...query,
          message_receiver_id: { $in: actorAliases },
          message_is_read: false,
        }),
        BuyerMessageModel.findOne(query).sort({ createdAt: -1 }),
      ]);

      const summary = toFallbackConversationSummary({
        conversationId: conversation_id_key,
        participantsKey: participantsKey ?? '',
        actorAliases,
        unreadCount,
        lastMessage: latestMessage
          ? buildMessagePreview(latestMessage.message_type, latestMessage.message_content)
          : '',
        lastMessageType: latestMessage?.message_type ?? 'text',
        lastMessageSenderId: latestMessage?.message_sender_id ?? '',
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
        { message_conversation_id: conversation._id },
        { message_sender_id: { $in: actorAliases }, message_receiver_id: { $in: counterpartAliases } },
        { message_sender_id: { $in: counterpartAliases }, message_receiver_id: { $in: actorAliases } },
      ],
    };

    if (params.search && params.search.trim()) {
      query.message_content = buildRegex(params.search.trim());
    }

    const [totalItems, rows, unreadCount] = await Promise.all([
      BuyerMessageModel.countDocuments(query),
      BuyerMessageModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(params.limit),
      BuyerMessageModel.countDocuments({
        message_conversation_id: conversation._id,
        message_receiver_id: { $in: actorAliases },
        message_is_read: false,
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
    const senderId = formatIdentity(params.payload.message_sender_id);
    const receiverId = formatIdentity(params.payload.message_receiver_id);

    if (!actorAliasSet.has(senderId)) {
      throw new AppError(403, 'message_sender_id must match your authenticated identity.');
    }

    if (senderId === receiverId) {
      throw new AppError(400, 'Sender and receiver must be different.');
    }

    const receiverAliases = await getSellerIdentityAliases(receiverId);
    const participantsKey = buildParticipantsKey(senderId, receiverId);

    let conversation = await ConversationModel.findOne({
      $or: [
        { participants_key: participantsKey },
        {
          participants: senderId,
          $or: [
            { participants: { $in: receiverAliases } },
            {
              participants_key: {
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
        participants_key: participantsKey,
        participant_profiles: new Map(),
        participant_settings: new Map(),
        message_created_at: new Date(),
      });
    }

    mergeParticipantProfiles(
      conversation,
      senderId,
      receiverId,
      params.payload.sender_profile,
      params.payload.receiver_profile,
    );
    ensureParticipantSettings(conversation, conversation.participants);

    const maybeClientMessageId = params.payload.client_message_id?.trim();

    if (maybeClientMessageId) {
      const existingMessage = await BuyerMessageModel.findOne({
        message_conversation_id: conversation._id,
        message_sender_id: senderId,
        client_message_id: maybeClientMessageId,
      });

      if (existingMessage) {
        const unreadCount = await BuyerMessageModel.countDocuments({
          message_conversation_id: conversation._id,
          message_receiver_id: { $in: actorAliases },
          message_is_read: false,
        });

        return {
          conversation: toConversationSummary(conversation, actorAliasSet, unreadCount),
          message: toMessageRecord(existingMessage),
          duplicate: true,
        };
      }
    }

    const trimmedText = params.payload.message_content.trim();
    const inferredType =
      params.payload.media && params.payload.media.mimeType?.startsWith('image/')
        ? 'image'
        : params.payload.media
          ? 'file'
          : params.payload.message_type;

    const recipientOnline = params.isRecipientOnline?.(receiverId) ?? false;

    const message = new BuyerMessageModel({
      message_conversation_id: conversation._id,
      message_sender_id: senderId,
      message_receiver_id: receiverId,
      client_message_id: maybeClientMessageId,
      message_content: trimmedText,
      message_type: inferredType,
      message_media: params.payload.media ?? null,
      context: params.payload.context ?? null,
      message_is_read: false,
      delivery_status: recipientOnline ? 'delivered' : 'sent',
      delivered_at: recipientOnline ? new Date() : undefined,
    });
    await message.save();

    conversation.message_content =
      inferredType === 'text'
        ? trimmedText
        : inferredType === 'image'
          ? '[Image]'
          : inferredType === 'file'
            ? '[File]'
            : '[System message]';
    conversation.message_type = inferredType;
    conversation.message_sender_id = senderId;
    conversation.message_created_at = new Date();

    const senderSettings =
      (conversation.participant_settings as Map<string, Record<string, unknown>>).get(senderId) ?? {};
    senderSettings.archived = false;
    (conversation.participant_settings as Map<string, Record<string, unknown>>).set(senderId, senderSettings);

    await conversation.save();

    await NotificationModel.create({
      notification_recipient_id: receiverId,
      actor_id: senderId,
      notification_type: 'message',
      notification_title: 'New message',
      notification_content: trimmedText || 'You received a new attachment.',
      entity_type: 'conversation',
      entity_id: conversation._id.toString(),
      notification_metadata: {
        conversationId: conversation._id.toString(),
        messageId: message._id.toString(),
      },
    });

    const unreadCount = await BuyerMessageModel.countDocuments({
      message_conversation_id: conversation._id,
      message_receiver_id: { $in: actorAliases },
      message_is_read: false,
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
    const conversation_id_key = formatIdentity(params.conversationIdOrKey);
    const actorAliasSet = new Set(actorAliases);
    let conversation: ConversationDocument | null = null;

    if (Types.ObjectId.isValid(conversation_id_key)) {
      conversation = await ConversationModel.findById(conversation_id_key);
    }

    if (!conversation) {
      const pairKey = resolvePairKey(conversation_id_key);

      if (pairKey) {
        conversation = await ConversationModel.findOne({ participants_key: pairKey });
      }
    }

    const readerId = formatIdentity(params.readerId ?? '') || (actorAliases[0] ?? '');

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
        message_conversation_id: conversation._id,
        message_receiver_id: { $in: actorAliases },
        message_is_read: false,
      };
      participantIds = conversation.participants;
      notificationConversationId = conversation._id.toString();
    } else {
      const pairKey = resolvePairKey(conversation_id_key);

      if (pairKey) {
        const participants = pairKey.split('::');

        if (!participants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        participantIds = participants;
        messageReadQuery = {
          ...buildPairMessageQuery(pairKey),
          message_receiver_id: { $in: actorAliases },
          message_is_read: false,
        };

        const resolvedConversation = await ConversationModel.findOne({ participants_key: pairKey });
        notificationConversationId = resolvedConversation?._id.toString() ?? null;
      } else if (Types.ObjectId.isValid(conversation_id_key)) {
        const conversationObjectId = new Types.ObjectId(conversation_id_key);
        const latestMessage = await BuyerMessageModel.findOne({ message_conversation_id: conversationObjectId })
          .sort({ createdAt: -1 });

        if (!latestMessage) {
          throw new AppError(404, 'Conversation not found.');
        }

        const inferredParticipants = uniqueIdentifiers([latestMessage.message_sender_id, latestMessage.message_receiver_id]);

        if (!inferredParticipants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        participantIds = inferredParticipants;
        messageReadQuery = {
          message_conversation_id: conversationObjectId,
          message_receiver_id: { $in: actorAliases },
          message_is_read: false,
        };
        notificationConversationId = conversation_id_key;
      } else {
        throw new AppError(400, 'Invalid conversation id.');
      }
    }

    const updateResult = await BuyerMessageModel.updateMany(
      messageReadQuery,
      {
        $set: {
          message_is_read: true,
          seen_at: updatedAt,
          delivery_status: 'seen',
        },
      },
    );

    if (notificationConversationId) {
      await NotificationModel.updateMany(
        {
          notification_recipient_id: { $in: actorAliases },
          notification_type: 'message',
          notification_is_read: false,
          'notification_metadata.conversationId': notificationConversationId,
        },
        {
          $set: {
            notification_is_read: true,
          },
        },
      );
    }

    if (conversation) {
      ensureParticipantSettings(conversation, conversation.participants);
      const participantIdSet = new Set(conversation.participants.map((participant) => formatIdentity(participant)));

      for (const alias of actorAliases) {
        if (!participantIdSet.has(alias)) {
          continue;
        }

        const existing =
          (conversation.participant_settings as Map<string, Record<string, unknown>>).get(alias) ?? {};
        existing.last_read_at = updatedAt;
        existing.archived = false;
        (conversation.participant_settings as Map<string, Record<string, unknown>>).set(alias, existing);
      }

      await conversation.save();
    }

    const resolvedConversationId = conversation?._id.toString() ?? conversation_id_key;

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
    const conversation_id_key = formatIdentity(params.conversationIdOrKey);

    let conversation: ConversationDocument | null = null;

    if (Types.ObjectId.isValid(conversation_id_key)) {
      conversation = await ConversationModel.findById(conversation_id_key);
    }

    if (!conversation) {
      const pairKey = resolvePairKey(conversation_id_key);

      if (pairKey) {
        conversation = await ConversationModel.findOne({ participants_key: pairKey });
      }
    }

    let deleteMessagesQuery: any;
    let deleteNotificationsQuery: any = null;

    if (conversation) {
      if (!isParticipant(conversation, actorAliasSet)) {
        throw new AppError(403, 'You are not allowed to access this conversation.');
      }

      deleteMessagesQuery = {
        message_conversation_id: conversation._id,
      };
      deleteNotificationsQuery = {
        'notification_metadata.conversationId': conversation._id.toString(),
      };
    } else {
      const pairKey = resolvePairKey(conversation_id_key);

      if (pairKey) {
        const participants = pairKey.split('::');

        if (!participants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        deleteMessagesQuery = buildPairMessageQuery(pairKey);

        const resolvedConversation = await ConversationModel.findOne({ participants_key: pairKey });
        if (resolvedConversation) {
          deleteNotificationsQuery = {
            'notification_metadata.conversationId': resolvedConversation._id.toString(),
          };
          conversation = resolvedConversation;
        }
      } else if (Types.ObjectId.isValid(conversation_id_key)) {
        const conversationObjectId = new Types.ObjectId(conversation_id_key);
        const latestMessage = await BuyerMessageModel.findOne({ message_conversation_id: conversationObjectId })
          .sort({ createdAt: -1 });

        if (!latestMessage) {
          throw new AppError(404, 'Conversation not found.');
        }

        const inferredParticipants = uniqueIdentifiers([latestMessage.message_sender_id, latestMessage.message_receiver_id]);

        if (!inferredParticipants.some((participant) => actorAliasSet.has(participant))) {
          throw new AppError(403, 'You are not allowed to access this conversation.');
        }

        deleteMessagesQuery = {
          message_conversation_id: conversationObjectId,
        };
        deleteNotificationsQuery = {
          'notification_metadata.conversationId': conversation_id_key,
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
      conversationId: conversation?._id.toString() ?? conversation_id_key,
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
    const actorId = formatIdentity(params.payload.buyer_id);

    if (!actorAliasSet.has(actorId)) {
      throw new AppError(403, 'buyer_id must match your authenticated identity.');
    }

    if (!conversation.participants.includes(actorId)) {
      throw new AppError(403, 'Only participants can update conversation preferences.');
    }

    ensureParticipantSettings(conversation, conversation.participants);

    const existing =
      (conversation.participant_settings as Map<string, Record<string, unknown>>).get(actorId) ?? {};

    if (params.payload.pinned !== undefined) {
      existing.pinned = params.payload.pinned;
    }

    if (params.payload.muted !== undefined) {
      existing.muted = params.payload.muted;
    }

    if (params.payload.archived !== undefined) {
      existing.archived = params.payload.archived;
    }

    (conversation.participant_settings as Map<string, Record<string, unknown>>).set(actorId, existing);
    await conversation.save();

    return {
      conversationId: conversation._id.toString(),
      actorId,
      preferences: existing,
    };
  },

  async createInternalNotification(
    payload: CreateInternalNotificationBody,
  ): Promise<{ notification: ReturnType<typeof toNotificationRecord> }> {
    ensureMongoReady();

    const normalizedType = payload.notification_type.trim().toLowerCase();
    let resolvedBuyerId = payload.buyer_id ? payload.buyer_id.trim() : '';
    let resolvedOrderId = payload.order_id ? payload.order_id.trim() : undefined;
    let resolvedOrderNumber = payload.order_number ? payload.order_number.trim() : undefined;
    let resolvedBookingId = payload.booking_id ? payload.booking_id.trim() : undefined;
    let resolvedServiceName = payload.service_name ? payload.service_name.trim() : undefined;

    if (resolvedOrderId || resolvedOrderNumber) {
      const lookupKeys = [resolvedOrderId, resolvedOrderNumber].filter((v): v is string => Boolean(v));
      const orderRecord = await prisma.order.findFirst({
        where: {
          OR: [
            { order_id: { in: lookupKeys } },
            { order_number: { in: lookupKeys } },
          ],
        },
        select: {
          order_id: true,
          order_number: true,
          buyer_id: true,
          order_created_at: true,
        },
      });

      if (orderRecord) {
        if (!resolvedBuyerId) {
          resolvedBuyerId = orderRecord.buyer_id;
        }
        resolvedOrderId = orderRecord.order_id;
        resolvedOrderNumber =
          resolvedOrderNumber || getPublicOrderNumber(orderRecord.order_number, orderRecord.order_id, orderRecord.order_created_at);
      } else if (!resolvedBuyerId) {
        throw new AppError(404, 'Order not found for notification recipient resolution.');
      }
    }

    if (resolvedBookingId) {
      const bookingRecord = await prisma.booking.findUnique({
        where: { booking_id: resolvedBookingId },
        select: {
          booking_id: true,
          buyer_id: true,
          service_name: true,
        },
      });

      if (bookingRecord) {
        if (!resolvedBuyerId) {
          resolvedBuyerId = bookingRecord.buyer_id;
        }
        resolvedBookingId = bookingRecord.booking_id;
        resolvedServiceName = resolvedServiceName || bookingRecord.service_name || undefined;
      } else if (!resolvedBuyerId) {
        throw new AppError(404, 'Booking not found for notification recipient resolution.');
      }
    }

    if (!resolvedBuyerId) {
      throw new AppError(400, 'Unable to resolve buyer_id for notification.');
    }

    const recipientId = formatIdentity(resolvedBuyerId);
    const inferredEntityType =
      payload.entity_type?.trim().toLowerCase() ||
      (normalizedType === 'delivery_otp' || resolvedOrderId || resolvedOrderNumber
        ? 'order'
        : normalizedType === 'service_otp' || resolvedBookingId
        ? 'booking'
        : 'system');
    const inferredEntityId =
      payload.entity_id?.trim() || resolvedOrderId || resolvedBookingId || resolvedOrderNumber || undefined;
    const actorId = formatIdentity(payload.actor_id || payload.agent_id || 'SYSTEM');

    const isOtpNotification = normalizedType === 'delivery_otp' || normalizedType === 'service_otp';
    if (isOtpNotification && inferredEntityId) {
      await NotificationModel.updateMany(
        {
          notification_recipient_id: recipientId,
          notification_type: normalizedType,
          entity_id: inferredEntityId,
          'notification_metadata.superseded': { $ne: true },
        },
        {
          $set: {
            notification_is_read: true,
            'notification_metadata.superseded': true,
            'notification_metadata.superseded_at': new Date().toISOString(),
          },
        },
      );
    }

    const defaultTitle =
      normalizedType === 'delivery_otp'
        ? `Delivery Completion OTP${resolvedOrderNumber ? ` • ${resolvedOrderNumber}` : ''}`
        : normalizedType === 'service_otp'
        ? `Service Completion OTP${resolvedServiceName ? ` • ${resolvedServiceName}` : ''}`
        : 'Account Update';

    const agentLabel =
      payload.agent_name ||
      (normalizedType === 'delivery_otp' ? 'your delivery partner' : 'your service executive');

    const defaultContent =
      normalizedType === 'delivery_otp'
        ? `Your delivery completion OTP is ${payload.otp_code}. Share this code with ${agentLabel} only after receiving your order.`
        : normalizedType === 'service_otp'
        ? `Your service completion OTP is ${payload.otp_code}. Share this code with ${agentLabel} only after service completion.`
        : 'You have a new update on your account.';

    const mergedMetadata: Record<string, unknown> = {
      ...(payload.notification_metadata || {}),
      type: normalizedType,
      ...(payload.otp_code ? { otp_code: payload.otp_code } : {}),
      ...(resolvedOrderId ? { order_id: resolvedOrderId } : {}),
      ...(resolvedOrderNumber ? { order_number: resolvedOrderNumber } : {}),
      ...(resolvedBookingId ? { booking_id: resolvedBookingId } : {}),
      ...(payload.agent_id ? { agent_id: payload.agent_id } : {}),
      ...(payload.agent_name ? { agent_name: payload.agent_name } : {}),
      ...(payload.agent_phone ? { agent_phone: payload.agent_phone } : {}),
      ...(resolvedServiceName ? { service_name: resolvedServiceName } : {}),
      ...(payload.expires_at ? { expires_at: payload.expires_at } : {}),
      superseded: false,
      completed: false,
    };

    const created = await NotificationModel.create({
      notification_recipient_id: recipientId,
      actor_id: actorId,
      notification_type: normalizedType,
      notification_title: payload.notification_title || defaultTitle,
      notification_content: payload.notification_content || defaultContent,
      entity_type: inferredEntityType,
      ...(inferredEntityId ? { entity_id: inferredEntityId } : {}),
      notification_is_read: false,
      notification_metadata: mergedMetadata,
    });

    const record = toNotificationRecord(created);
    try {
      emitNotificationNew(record);
    } catch {
      // Non-blocking socket notification
    }

    return { notification: record };
  },

  async markEntityOtpNotificationsCompleted(params: {
    buyerId: string;
    entityId: string;
    notificationType: 'delivery_otp' | 'service_otp';
    otpUsed: boolean;
  }): Promise<void> {
    if (!MONGO_READY_STATES.has(mongoose.connection.readyState)) {
      return;
    }

    const recipientId = formatIdentity(params.buyerId);
    await NotificationModel.updateMany(
      {
        notification_recipient_id: recipientId,
        notification_type: params.notificationType,
        entity_id: params.entityId,
        'notification_metadata.completed': { $ne: true },
      },
      {
        $set: {
          notification_is_read: true,
          'notification_metadata.completed': true,
          'notification_metadata.otp_used': params.otpUsed,
          'notification_metadata.completed_at': new Date().toISOString(),
        },
      },
    ).catch(() => {});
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

    const recipientAliases = expandRecipientAliases(params.actorAliases);

    const andConditions: Record<string, unknown>[] = [
      {
        notification_recipient_id: {
          $in: recipientAliases,
        },
      },
    ];

    if (params.query.notification_type) {
      const requestedType = params.query.notification_type.trim().toLowerCase();
      if (requestedType === 'otp') {
        andConditions.push({ notification_type: { $in: ['delivery_otp', 'service_otp'] } });
      } else if (requestedType === 'order') {
        andConditions.push({
          $or: [
            { notification_type: { $regex: /^(order|delivery_otp)/i } },
            { entity_type: 'order' },
          ],
        });
      } else if (requestedType === 'booking' || requestedType === 'service') {
        andConditions.push({
          $or: [
            { notification_type: { $regex: /^(booking|service)/i } },
            { entity_type: 'booking' },
          ],
        });
      } else if (requestedType === 'message') {
        andConditions.push({
          $or: [
            { notification_type: { $regex: /^message/i } },
            { entity_type: 'conversation' },
          ],
        });
      } else if (requestedType === 'inquiry') {
        andConditions.push({
          $or: [
            { notification_type: { $regex: /^inquiry/i } },
            { entity_type: 'inquiry' },
          ],
        });
      } else if (requestedType === 'system') {
        andConditions.push({
          notification_type: { $not: /^(order|delivery_otp|booking|service|message|inquiry)/i },
          entity_type: { $nin: ['order', 'booking', 'conversation', 'inquiry'] },
        });
      } else {
        andConditions.push({ notification_type: requestedType });
      }
    }

    if (params.query.notification_is_read !== undefined) {
      andConditions.push({ notification_is_read: params.query.notification_is_read });
    }

    if (params.query.search) {
      const searchRegex = buildRegex(params.query.search);
      andConditions.push({
        $or: [
          { notification_title: searchRegex },
          { notification_content: searchRegex },
          { 'notification_metadata.order_number': searchRegex },
          { 'notification_metadata.booking_id': searchRegex },
          { 'notification_metadata.agent_name': searchRegex },
        ],
      });
    }

    const query = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };
    const skip = (params.query.page - 1) * params.query.limit;

    const [totalItems, unreadCount, rows] = await Promise.all([
      NotificationModel.countDocuments(query),
      NotificationModel.countDocuments({ notification_recipient_id: { $in: recipientAliases }, notification_is_read: false }),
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

    const recipientAliases = expandRecipientAliases(params.actorAliases);

    const notification = await NotificationModel.findOneAndUpdate(
      {
        _id: params.notificationId,
        notification_recipient_id: { $in: recipientAliases },
      },
      {
        $set: {
          notification_is_read: true,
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
      isRead: notification.notification_is_read,
    };
  },

  async markAllNotificationsRead(params: {
    actorAliases: string[];
  }): Promise<{ updatedCount: number }> {
    ensureMongoReady();

    const recipientAliases = expandRecipientAliases(params.actorAliases);

    const result = await NotificationModel.updateMany(
      {
        notification_recipient_id: { $in: recipientAliases },
        notification_is_read: false,
      },
      {
        $set: {
          notification_is_read: true,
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
      query.buyer_id = { $in: actorAliases };
    } else if (params.query.scope === 'seller') {
      query.seller_id = { $in: actorAliases };
    } else {
      query.$or = [{ buyer_id: { $in: actorAliases } }, { seller_id: { $in: actorAliases } }];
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
        { 'replies.message_content': searchRegex },
      ];
    }

    const skip = (params.query.page - 1) * params.query.limit;

    const [totalItems, rows] = await Promise.all([
      CustomerInquiryModel.countDocuments(query),
      CustomerInquiryModel.find(query)
        .sort({ message_created_at: -1, updatedAt: -1 })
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
    const buyer_id = formatIdentity(params.payload.buyer_id);
    const seller_id = formatIdentity(params.payload.seller_id);

    if (!actorAliasSet.has(buyer_id)) {
      throw new AppError(403, 'buyer_id must match your authenticated identity.');
    }

    if (buyer_id === seller_id) {
      throw new AppError(400, 'Inquiry customer and seller must be different identities.');
    }

    const inquiryPayload: Record<string, unknown> = {
      buyer_id,
      seller_id,
      target_type: params.payload.target_type,
      subject: params.payload.subject,
      message: params.payload.message,
      status: 'open',
      priority: params.payload.priority,
      is_read_by_seller: false,
      is_read_by_buyer: true,
      buyer_profile: params.payload.buyer_profile ?? {},
      seller_profile: params.payload.seller_profile ?? {},
      replies: [],
      message_created_at: new Date(),
      metadata: params.payload.metadata ?? {},
    };

    if (params.payload.shop_id) {
      inquiryPayload.shop_id = params.payload.shop_id;
    }

    if (params.payload.target_id) {
      inquiryPayload.target_id = params.payload.target_id;
    }

    const inquiry = new CustomerInquiryModel(inquiryPayload);
    await inquiry.save();

    await NotificationModel.create({
      notification_recipient_id: seller_id,
      actor_id: buyer_id,
      notification_type: 'inquiry_new',
      notification_title: 'New inquiry',
      notification_content: params.payload.subject,
      entity_type: 'inquiry',
      entity_id: inquiry._id.toString(),
      notification_metadata: {
        inquiry_id: inquiry._id.toString(),
        target_type: params.payload.target_type,
        target_id: params.payload.target_id,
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
    const senderId = formatIdentity(params.payload.message_sender_id);

    if (!actorAliasSet.has(senderId)) {
      throw new AppError(403, 'message_sender_id must match your authenticated identity.');
    }

    const inquiry = await CustomerInquiryModel.findById(params.inquiryId);

    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found.');
    }

    const isCustomer = inquiry.buyer_id === senderId;
    const isSeller = inquiry.seller_id === senderId;

    if (!isCustomer && !isSeller) {
      throw new AppError(403, 'Only inquiry participants can reply.');
    }

    const senderRole = isSeller ? 'seller' : 'customer';
    inquiry.replies.push({
      message_sender_id: senderId,
      sender_role: senderRole,
      message_content: params.payload.message,
      message_created_at: new Date(),
    });
    inquiry.message_created_at = new Date();

    if (senderRole === 'customer') {
      inquiry.is_read_by_seller = false;
      inquiry.is_read_by_buyer = true;
    } else {
      inquiry.is_read_by_seller = true;
      inquiry.is_read_by_buyer = false;
    }

    if (inquiry.status === 'open') {
      inquiry.status = 'in_progress';
    }

    await inquiry.save();

    const recipientId = senderRole === 'customer' ? inquiry.seller_id : inquiry.buyer_id;

    await NotificationModel.create({
      notification_recipient_id: recipientId,
      actor_id: senderId,
      notification_type: 'inquiry_reply',
      notification_title: 'New inquiry reply',
      notification_content: params.payload.message,
      entity_type: 'inquiry',
      entity_id: inquiry._id.toString(),
      notification_metadata: {
        inquiryId: inquiry._id.toString(),
      },
    });

    const inquiryRecord = toInquiryRecord(inquiry);
    void dispatchMessageSyncToSeller({
      event: 'inquiry:replied',
      inquiryId: inquiry._id.toString(),
      reply: {
        message_sender_id: senderId,
        sender_role: senderRole,
        message_content: params.payload.message,
        message_created_at: new Date().toISOString(),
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

    if (!actorAliasSet.has(inquiry.seller_id)) {
      throw new AppError(403, 'Only seller can update inquiry status.');
    }

    inquiry.status = params.status;
    inquiry.message_created_at = new Date();
    inquiry.is_read_by_buyer = false;
    inquiry.is_read_by_seller = true;
    await inquiry.save();

    await NotificationModel.create({
      notification_recipient_id: inquiry.buyer_id,
      actor_id: inquiry.seller_id,
      notification_type: 'inquiry_status',
      notification_title: 'Inquiry status updated',
      notification_content: `Status changed to ${params.status}.`,
      entity_type: 'inquiry',
      entity_id: inquiry._id.toString(),
      notification_metadata: {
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

    const isCustomer = actorAliasSet.has(inquiry.buyer_id);
    const isSeller = actorAliasSet.has(inquiry.seller_id);

    if (!isCustomer && !isSeller) {
      throw new AppError(403, 'Only inquiry participants can update read state.');
    }

    if (isCustomer) {
      inquiry.is_read_by_buyer = true;
    }

    if (isSeller) {
      inquiry.is_read_by_seller = true;
    }

    await inquiry.save();

    return {
      inquiry: toInquiryRecord(inquiry),
    };
  },
};
