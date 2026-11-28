import mongoose from 'mongoose';
import { AppError } from '../../shared/base/AppError.js';
import { BuyerMessage, Conversation, CustomerInquiry, Notification } from './communication.model.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { urlsConfig } from '../../config/urls.config.js';
import { authConfig } from '../../config/auth.config.js';

const ALLOWED_MESSAGE_TYPES = new Set(['text', 'image', 'file', 'system']);
const ALLOWED_INQUIRY_STATUSES = new Set(['open', 'in_progress', 'resolved', 'closed']);
const ALLOWED_INQUIRY_PRIORITIES = new Set(['low', 'medium', 'high', 'urgent']);

const normalizeText = (value, fallback = '') => String(value ?? fallback).trim();
const normalizeIdentity = (value, fallback = '') => normalizeText(value, fallback).toUpperCase();

const toSafeInteger = (value, fallback = 1) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.trunc(parsed);
};

const sanitizeMetadata = (metadata) => {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }
  return metadata;
};

const buildParticipantsKey = (first_id, second_id) => {
  const normalized = [normalizeIdentity(first_id), normalizeIdentity(second_id)].filter(Boolean);
  const uniqueParticipants = Array.from(new Set(normalized)).sort();

  if (uniqueParticipants.length !== 2) {
    throw new AppError(400, 'message_sender_id and message_receiver_id must be different');
  }

  return {
    participants: uniqueParticipants,
    participants_key: uniqueParticipants.join('::')
  };
};

const buildParticipantsKeyFromPair = (first_id, second_id) => {
  const participants = [normalizeIdentity(first_id), normalizeIdentity(second_id)]
    .filter(Boolean)
    .sort();

  if (participants.length !== 2 || participants[0] === participants[1]) {
    return '';
  }

  return `${participants[0]}::${participants[1]}`;
};

const buildPairConversationId = (participants_key) => `pair:${participants_key}`;

const extractParticipantsFromPairConversationId = (conversation_id) => {
  const normalized = normalizeIdentity(conversation_id);
  if (!normalized) return null;

  const participants_key = normalized.startsWith('PAIR:')
    ? normalizeIdentity(normalized.slice(5))
    : normalized;

  if (!participants_key.includes('::')) {
    return null;
  }

  const participants = participants_key
    .split('::')
    .map((item) => normalizeIdentity(item))
    .filter(Boolean)
    .sort();

  if (participants.length !== 2 || participants[0] === participants[1]) {
    return null;
  }

  return {
    participants,
    participants_key: participants.join('::')
  };
};

const toObjectIdOrNull = (value) => {
  const normalized = normalizeText(value);
  if (!mongoose.Types.ObjectId.isValid(normalized)) {
    return null;
  }
  return new mongoose.Types.ObjectId(normalized);
};

const normalizeProfilesMap = (participant_profiles) => {
  if (!participant_profiles) {
    return {};
  }

  if (Array.isArray(participant_profiles)) {
    const normalizedProfiles = {};

    participant_profiles.forEach((entry) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return;
      }

      const participant_id = normalizeText(entry.user_id || entry.participant_id || entry.id);

      if (!participant_id) {
        return;
      }

      normalizedProfiles[participant_id] = {
        display_name: normalizeText(entry.display_name).slice(0, 120),
        avatar: normalizeText(entry.avatar).slice(0, 500),
        role: normalizeText(entry.role || 'user').slice(0, 60) || 'user',
        status_text: normalizeText(entry.status_text).slice(0, 180)
      };
    });

    return normalizedProfiles;
  }

  if (participant_profiles instanceof Map) {
    return Object.fromEntries(participant_profiles.entries());
  }

  if (typeof participant_profiles === 'object' && !Array.isArray(participant_profiles)) {
    return participant_profiles;
  }

  return {};
};

const sanitizeParticipantProfile = (profile, fallback_role = 'user') => {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    return null;
  }

  return {
    display_name: normalizeText(profile.display_name || profile.displayName).slice(0, 120),
    avatar: normalizeText(profile.avatar || profile.avatarUrl).slice(0, 500),
    role: normalizeText(profile.role || fallback_role).slice(0, 60) || fallback_role,
    status_text: normalizeText(profile.status_text || profile.statusText).slice(0, 180)
  };
};

const sanitizeMediaPayload = (media) => {
  if (!media || typeof media !== 'object' || Array.isArray(media)) {
    return null;
  }

  const url = normalizeText(media.url);
  if (!url) {
    return null;
  }

  return {
    url: url.slice(0, 1200),
    public_id: normalizeText(media.public_id || media.publicId).slice(0, 300),
    mime_type: normalizeText(media.mime_type || media.mimeType).slice(0, 180),
    size: Math.max(0, Number(media.size) || 0),
    original_name: normalizeText(media.original_name || media.originalName).slice(0, 260),
    resource_type: normalizeText(media.resource_type || media.resourceType).slice(0, 80)
  };
};

const buildMessagePreview = ({ message_type, message_content, media }) => {
  const normalizedText = normalizeText(message_content);
  if (normalizedText) {
    return normalizedText;
  }

  if (message_type === 'image') {
    return '[Image]';
  }

  if (message_type === 'file') {
    return media?.original_name ? `[File] ${media.original_name}` : '[File]';
  }

  return '[Message]';
};

const sanitizeContextPayload = (context) => {
  if (!context || typeof context !== 'object' || Array.isArray(context)) {
    return null;
  }

  const entity_type = normalizeText(context.entity_type).toLowerCase() || 'generic';
  const entity_id = normalizeText(context.entity_id).slice(0, 180);
  const title = normalizeText(context.title).slice(0, 220);
  const subtitle = normalizeText(context.subtitle).slice(0, 500);
  const image_url = normalizeText(context.image_url).slice(0, 2000);
  const url = normalizeText(context.url).slice(0, 2000);

  if (!entity_id && !title) {
    return null;
  }

  return {
    entity_type: ['product', 'service', 'shop', 'provider', 'generic'].includes(entity_type)
      ? entity_type
      : 'generic',
    entity_id,
    title,
    subtitle,
    image_url,
    url
  };
};

const DISPATCH_TIMEOUT_MS = 5000;

const buildIdentityCandidates = (identityIds = []) => {
  const candidates = new Set();
  for (const id of identityIds) {
    const normalized = normalizeText(id);
    if (!normalized) continue;
    candidates.add(normalized);
    candidates.add(normalized.toUpperCase());
    candidates.add(normalized.toLowerCase());
  }
  return Array.from(candidates);
};

/**
 * Builds MongoDB filter for listing notifications without overwriting `$or` clauses.
 */
export function buildNotificationFilterQuery({ actorId, notificationType, isRead, search }) {
  const normalizedActor = normalizeIdentity(actorId);
  const andClauses = [
    {
      $or: [
        { notification_recipient_id: normalizedActor },
        { recipientId: normalizedActor }
      ]
    }
  ];

  const normalizedType = normalizeText(notificationType).toLowerCase();
  if (normalizedType) {
    andClauses.push({
      $or: [
        { notification_type: normalizedType },
        { type: normalizedType }
      ]
    });
  }

  if (typeof isRead === 'boolean') {
    andClauses.push({
      $or: [
        { notification_is_read: isRead },
        { isRead }
      ]
    });
  }

  const normalizedSearch = normalizeText(search);
  if (normalizedSearch) {
    const escaped = escapeRegex(normalizedSearch);
    andClauses.push({
      $or: [
        { notification_title: { $regex: escaped, $options: 'i' } },
        { notification_content: { $regex: escaped, $options: 'i' } },
        { title: { $regex: escaped, $options: 'i' } },
        { body: { $regex: escaped, $options: 'i' } }
      ]
    });
  }

  return andClauses.length === 1 ? andClauses[0] : { $and: andClauses };
}

/**
 * Builds MongoDB filter for unread notifications scoped strictly to the actor.
 */
export function buildUnreadNotificationQuery({ actorId, notificationType }) {
  return buildNotificationFilterQuery({
    actorId,
    notificationType,
    isRead: false
  });
}

const dispatchMessageSyncToBuyer = async (payload) => {
  const buyerBackendUrl = (urlsConfig.backend?.buyer || process.env.BUYER_BACKEND_URL || 'http://localhost:5002').replace(/\/+$/, '');
  const url = `${buyerBackendUrl}/api/internal/messages/sync`;
  const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-key': internalKey
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(DISPATCH_TIMEOUT_MS)
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.warn(`[Message Sync -> Buyer] Warning: Sync failed (${response.status}): ${errText}`);
    }
  } catch (error) {
    console.warn(`[Message Sync -> Buyer] Sync to buyer backend failed: ${error?.message || error}`);
  }
};

const mapMessageItem = (message) => {
  const msg_id = String(message._id);
  const conv_id = String(message.message_conversation_id || '');
  const sender_id = String(message.message_sender_id || '');
  const receiver_id = String(message.message_receiver_id || '');
  const content = String(message.message_content || '');
  const msg_type = String(message.message_type || 'text');
  const media = message.message_media || null;
  const is_read = Boolean(message.message_is_read);

  return {
    message_id: msg_id,
    id: msg_id,
    message_conversation_id: conv_id,
    conversation_id: conv_id,
    message_sender_id: sender_id,
    sender_id,
    senderId: sender_id,
    message_receiver_id: receiver_id,
    receiver_id,
    receiverId: receiver_id,
    client_message_id: message.client_message_id || null,
    clientMessageId: message.client_message_id || null,
    message_content: content,
    message_type: msg_type,
    messageType: msg_type,
    media,
    message_media: media,
    context: message.context || null,
    is_read,
    message_is_read: is_read,
    isRead: is_read,
    delivery_status: message.delivery_status || 'sent',
    deliveryStatus: message.delivery_status || 'sent',
    delivered_at: message.delivered_at ? (message.delivered_at.toISOString?.() || message.delivered_at) : null,
    deliveredAt: message.delivered_at ? (message.delivered_at.toISOString?.() || message.delivered_at) : null,
    seen_at: message.seen_at ? (message.seen_at.toISOString?.() || message.seen_at) : null,
    seenAt: message.seen_at ? (message.seen_at.toISOString?.() || message.seen_at) : null,
    message_created_at: message.createdAt ? (message.createdAt.toISOString?.() || message.createdAt) : new Date().toISOString(),
    created_at: message.createdAt ? (message.createdAt.toISOString?.() || message.createdAt) : new Date().toISOString(),
    createdAt: message.createdAt ? (message.createdAt.toISOString?.() || message.createdAt) : new Date().toISOString(),
    message_updated_at: message.updatedAt ? (message.updatedAt.toISOString?.() || message.updatedAt) : new Date().toISOString(),
    updated_at: message.updatedAt ? (message.updatedAt.toISOString?.() || message.updatedAt) : new Date().toISOString(),
    updatedAt: message.updatedAt ? (message.updatedAt.toISOString?.() || message.updatedAt) : new Date().toISOString()
  };
};

const mapNotificationItem = (notification) => ({
  notification_id: String(notification._id),
  recipient_id: notification.notification_recipient_id || '',
  actor_id: notification.actor_id || '',
  notification_type: notification.notification_type || 'system',
  notification_title: notification.notification_title || '',
  notification_content: notification.notification_content || '',
  entity_type: notification.entity_type || '',
  entity_id: notification.entity_id || '',
  is_read: Boolean(notification.notification_is_read),
  notification_metadata: notification.notification_metadata || {},
  created_at: notification.createdAt,
  updated_at: notification.updatedAt
});

const mapInquiryItem = (inquiry) => ({
  inquiry_id: String(inquiry._id),
  buyer_id: inquiry.buyer_id || '',
  seller_id: inquiry.seller_id || '',
  shop_id: inquiry.shop_id || '',
  target_type: inquiry.target_type || 'generic',
  target_id: inquiry.target_id || '',
  subject: inquiry.subject,
  message_content: inquiry.message_content || '',
  status: inquiry.status,
  priority: inquiry.priority,
  is_read_by_seller: Boolean(inquiry.is_read_by_seller),
  is_read_by_buyer: Boolean(inquiry.is_read_by_buyer),
  buyer_profile: inquiry.buyer_profile || {},
  seller_profile: inquiry.seller_profile || {},
  replies: Array.isArray(inquiry.replies)
    ? inquiry.replies.map((reply) => ({
        message_sender_id: reply.message_sender_id || '',
        sender_role: reply.sender_role || 'customer',
        message_content: reply.message_content || '',
        message_created_at: reply.message_created_at
      }))
    : [],
  last_message_at: inquiry.last_message_at || inquiry.updatedAt,
  metadata: inquiry.metadata || {},
  created_at: inquiry.createdAt,
  updated_at: inquiry.updatedAt
});

const mapConversationSummary = ({
  conversation,
  requester_id,
  requester_ids = [],
  unread_count = 0,
  conversation_id_override
}) => {
  const participant_profiles = normalizeProfilesMap(
    conversation.participant_profiles
  );
  const identitySet = new Set([
    ...requester_ids.map((id) => normalizeIdentity(id)).filter(Boolean),
    normalizeIdentity(requester_id)
  ]);
  const counterpart =
    conversation.participants.find((participant_id) => !identitySet.has(normalizeIdentity(participant_id))) ||
    conversation.participants.find((participant_id) => normalizeIdentity(participant_id) !== normalizeIdentity(requester_id)) ||
    '';

  const resolved_id = normalizeText(conversation_id_override || conversation._id);

  return {
    conversation_id: resolved_id,
    participants: conversation.participants,
    participants_key: conversation.participants_key,
    participant_profiles,
    counterpart: {
      id: counterpart,
      ...(participant_profiles[counterpart] || {})
    },
    counterpart_id: counterpart,
    counterpart_profile: participant_profiles[counterpart] || {},
    message_content: conversation.message_content || '',
    message_type: conversation.message_type || 'text',
    message_sender_id: conversation.message_sender_id || '',
    message_created_at: conversation.message_created_at,
    unread_count
  };
};

const resolveAuthContext = (auth) => {
  const user_id = normalizeIdentity(auth?.user_id);
  const seller_id = normalizeIdentity(auth?.seller_id);
  const shop_id = normalizeIdentity(auth?.shop_id);
  const actor_id = seller_id || user_id;

  if (!actor_id) {
    throw new AppError(401, 'Unauthorized: identity not found in token');
  }

  return {
    actor_id,
    user_id,
    seller_id,
    shop_id,
    actor_ids: new Set([actor_id, user_id, seller_id, shop_id].filter(Boolean))
  };
};

const resolveMessageIdentityIds = (authContext, requested_user_id) => {
  const preferredUserId = normalizeIdentity(requested_user_id || authContext?.user_id);

  if (preferredUserId) {
    if (!authContext?.actor_ids?.has(preferredUserId)) {
      throw new AppError(403, 'You can only read your own conversations');
    }
  }

  return Array.from(authContext?.actor_ids || []).filter(Boolean);
};

const buildNotificationBodyPreview = (value, max = 160) => {
  const normalized = normalizeText(value);
  if (!normalized) {
    return '';
  }

  if (normalized.length <= max) {
    return normalized;
  }

  return `${normalized.slice(0, max - 3)}...`;
};

export class CommunicationService {
  async listConversations({ auth, requested_user_id }) {
    const authContext = resolveAuthContext(auth);
    const targetUserId = normalizeIdentity(requested_user_id);
    const identityIds = resolveMessageIdentityIds(authContext, requested_user_id);

    if (!targetUserId && !authContext.user_id) {
      throw new AppError(400, 'user_id is required');
    }

    const identityCandidates = buildIdentityCandidates(identityIds);

    const [messageDerivedConversations, directConversations] = await Promise.all([
      BuyerMessage.aggregate([
        {
          $match: {
            $or: [
              { message_sender_id: { $in: identityCandidates } },
              { message_receiver_id: { $in: identityCandidates } }
            ]
          }
        },
        {
          $addFields: {
            sender_id_norm: { $toUpper: { $ifNull: ['$message_sender_id', '$senderId'] } },
            receiver_id_norm: { $toUpper: { $ifNull: ['$message_receiver_id', '$receiverId'] } }
          }
        },
        {
          $addFields: {
            participants_key: {
              $cond: [
                { $lt: ['$sender_id_norm', '$receiver_id_norm'] },
                { $concat: ['$sender_id_norm', '::', '$receiver_id_norm'] },
                { $concat: ['$receiver_id_norm', '::', '$sender_id_norm'] }
              ]
            },
            counterpart_id: {
              $cond: [{ $in: ['$sender_id_norm', identityIds] }, '$receiver_id_norm', '$sender_id_norm']
            },
            participants: {
              $cond: [
                { $lt: ['$sender_id_norm', '$receiver_id_norm'] },
                ['$sender_id_norm', '$receiver_id_norm'],
                ['$receiver_id_norm', '$sender_id_norm']
              ]
            },
            is_unread_for_requester: {
              $and: [
                { $in: ['$receiver_id_norm', identityIds] },
                { $eq: ['$message_is_read', false] }
              ]
            }
          }
        },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: '$counterpart_id',
            counterpart_id: { $first: '$counterpart_id' },
            participants: { $first: '$participants' },
            conversation_id: { $first: '$message_conversation_id' },
            all_conversation_ids: { $addToSet: '$message_conversation_id' },
            participants_key: { $first: '$participants_key' },
            all_participants_keys: { $addToSet: '$participants_key' },
            last_message_content: { $first: '$message_content' },
            last_message_type: { $first: '$message_type' },
            last_media_name: { $first: '$message_media.original_name' },
            last_message_at: { $first: '$createdAt' },
            unread_count: {
              $sum: {
                $cond: [{ $eq: ['$is_unread_for_requester', true] }, 1, 0]
              }
            }
          }
        },
        { $sort: { last_message_at: -1 } }
      ]),
      Conversation.find({
        participants: { $in: identityCandidates }
      }).sort({ message_created_at: -1, updatedAt: -1 }).lean()
    ]);

    const seenCounterparts = new Set(messageDerivedConversations.map((item) => normalizeIdentity(item.counterpart_id)));
    for (const conv of directConversations) {
      const counterpart = conv.participants.find((p) => !identityIds.includes(normalizeIdentity(p))) || '';
      const normCounterpart = normalizeIdentity(counterpart);
      if (normCounterpart && !seenCounterparts.has(normCounterpart)) {
        seenCounterparts.add(normCounterpart);
        messageDerivedConversations.push({
          _id: normCounterpart,
          counterpart_id: normCounterpart,
          participants: conv.participants,
          conversation_id: conv._id,
          all_conversation_ids: [conv._id],
          participants_key: conv.participants_key,
          all_participants_keys: [conv.participants_key],
          last_message_content: conv.message_content || '',
          last_message_type: conv.message_type || 'text',
          last_media_name: '',
          last_message_at: conv.message_created_at || conv.createdAt,
          unread_count: 0
        });
      }
    }

    if (messageDerivedConversations.length === 0) {
      return { conversations: [] };
    }

    const conversationDocs = directConversations;
    const conversations = [];

    for (const item of messageDerivedConversations) {
      const counterpart_id = normalizeIdentity(item.counterpart_id);
      const allItemKeys = new Set(
        (Array.isArray(item.all_participants_keys) ? item.all_participants_keys : [item.participants_key]).map(normalizeIdentity)
      );

      const matchedConvs = conversationDocs.filter((c) => {
        const cKey = normalizeIdentity(c.participants_key);
        const cHasCounterpart = Array.isArray(c.participants) && c.participants.map(normalizeIdentity).includes(counterpart_id);
        return allItemKeys.has(cKey) || cHasCounterpart;
      });

      const primaryConvDoc = matchedConvs[0] || null;

      const mergedProfiles = {};
      matchedConvs.forEach((c) => {
        Object.assign(mergedProfiles, normalizeProfilesMap(c?.participant_profiles));
      });

      const participants = Array.isArray(primaryConvDoc?.participants)
        ? primaryConvDoc.participants.map(normalizeIdentity).filter(Boolean)
        : Array.isArray(item.participants)
        ? item.participants.map(normalizeIdentity).filter(Boolean)
        : [authContext.seller_id || authContext.user_id || identityIds[0], counterpart_id].filter(Boolean);

      const fallbackConversationId = primaryConvDoc?._id
        ? String(primaryConvDoc._id)
        : item.conversation_id
        ? String(item.conversation_id)
        : buildPairConversationId(item.participants_key || `${participants[0]}::${participants[1]}`);

      const resolvedConversationId = normalizeText(primaryConvDoc?._id || fallbackConversationId);

      conversations.push({
        conversation_id: resolvedConversationId,
        participants,
        participant_profiles: mergedProfiles,
        counterpart: {
          id: counterpart_id,
          ...(mergedProfiles[counterpart_id] || {})
        },
        message_content: buildMessagePreview({
          message_type: normalizeText(item.last_message_type).toLowerCase() || 'text',
          message_content: item.last_message_content,
          media: {
            original_name: normalizeText(item.last_media_name)
          }
        }),
        message_created_at: item.last_message_at,
        unread_count: Number(item.unread_count) || 0
      });
    }

    return { conversations };
  }

  async getConversationMessages({ auth, conversation_id, page, limit }) {
    const authContext = resolveAuthContext(auth);
    const normalizedConversationId = normalizeIdentity(conversation_id);
    const identityIds = resolveMessageIdentityIds(authContext);
    const identitySet = new Set(identityIds.map((id) => normalizeIdentity(id)));

    const pairInfo = extractParticipantsFromPairConversationId(normalizedConversationId);

    let messageQuery = null;
    let conversationResponse = null;

    if (mongoose.Types.ObjectId.isValid(normalizedConversationId)) {
      const conversationIdObject = new mongoose.Types.ObjectId(normalizedConversationId);
      const conversation = await Conversation.findById(conversationIdObject).lean();

      if (conversation) {
        const canAccessConversation = conversation.participants.some((participant) =>
          identitySet.has(normalizeIdentity(participant))
        );
        if (!canAccessConversation) {
          throw new AppError(403, 'You are not a participant in this conversation');
        }

        const counterpart_id = conversation.participants.find((participant) =>
          !identitySet.has(normalizeIdentity(participant))
        );

        if (counterpart_id) {
          messageQuery = {
            $or: [
              { message_sender_id: { $in: identityIds }, message_receiver_id: counterpart_id },
              { message_sender_id: counterpart_id, message_receiver_id: { $in: identityIds } },
              { message_conversation_id: conversation._id }
            ]
          };
        } else {
          messageQuery = {
            message_conversation_id: conversation._id
          };
        }

        conversationResponse = mapConversationSummary({
          conversation,
          requester_id: authContext.actor_id,
          requester_ids: identityIds,
          unread_count: 0
        });
      } else {
        const latestMessage = await BuyerMessage.findOne({
          message_conversation_id: conversationIdObject
        })
          .sort({ createdAt: -1 })
          .lean();

        if (!latestMessage) {
          throw new AppError(404, 'Conversation not found');
        }

        const sender_id = latestMessage.message_sender_id;
        const receiver_id = latestMessage.message_receiver_id;
        const participants = [sender_id, receiver_id]
          .map((item) => normalizeIdentity(item))
          .filter(Boolean)
          .sort();

        const canAccessParticipants = participants.some((participant) =>
          identitySet.has(normalizeIdentity(participant))
        );
        if (!canAccessParticipants) {
          throw new AppError(403, 'You are not a participant in this conversation');
        }

        const counterpart_id = participants.find((participant) => !identitySet.has(normalizeText(participant))) || '';

        if (counterpart_id) {
          messageQuery = {
            $or: [
              { message_sender_id: { $in: identityIds }, message_receiver_id: counterpart_id },
              { message_sender_id: counterpart_id, message_receiver_id: { $in: identityIds } },
              { message_conversation_id: conversationIdObject }
            ]
          };
        } else {
          messageQuery = {
            message_conversation_id: conversationIdObject
          };
        }

        conversationResponse = {
          conversation_id: normalizedConversationId,
          participants,
          participant_profiles: {},
          counterpart: {
            id: counterpart_id
          },
          message_content: normalizeText(latestMessage.message_content),
          message_created_at: latestMessage.createdAt,
          unread_count: 0
        };
      }
    } else if (pairInfo) {
      const canAccessPair = pairInfo.participants.some((participant) =>
        identitySet.has(normalizeIdentity(participant))
      );
      if (!canAccessPair) {
        throw new AppError(403, 'You are not a participant in this conversation');
      }

      const counterpart_id = pairInfo.participants.find((participant) => !identitySet.has(normalizeIdentity(participant))) || '';

      const conversation = await Conversation.findOne({
        $or: [
          { participants_key: pairInfo.participants_key },
          ...(counterpart_id ? [{ participants: counterpart_id, $or: [{ participants: { $in: identityIds } }] }] : [])
        ]
      }).lean();

      messageQuery = counterpart_id
        ? {
            $or: [
              { message_sender_id: { $in: identityIds }, message_receiver_id: counterpart_id },
              { message_sender_id: counterpart_id, message_receiver_id: { $in: identityIds } },
              ...(conversation ? [{ message_conversation_id: conversation._id }] : [])
            ]
          }
        : {
            $or: [
              { message_sender_id: pairInfo.participants[0], message_receiver_id: pairInfo.participants[1] },
              { message_sender_id: pairInfo.participants[1], message_receiver_id: pairInfo.participants[0] }
            ]
          };

      conversationResponse = conversation
        ? mapConversationSummary({
            conversation,
            requester_id: authContext.actor_id,
            requester_ids: identityIds,
            unread_count: 0,
            conversation_id_override: normalizedConversationId
          })
        : {
            conversation_id: normalizedConversationId,
            participants: pairInfo.participants,
            participant_profiles: {},
            counterpart: {
              id: counterpart_id
            },
            message_content: '',
            message_created_at: null,
            unread_count: 0
          };
    } else {
      throw new AppError(400, 'Invalid conversation_id');
    }

    const safePage = Math.max(1, toSafeInteger(page, 1));
    const safeLimit = Math.min(100, Math.max(1, toSafeInteger(limit, 50)));
    const skip = (safePage - 1) * safeLimit;

    const [messages, total] = await Promise.all([
      BuyerMessage.find(messageQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      BuyerMessage.countDocuments(messageQuery)
    ]);

    const latestMessage = messages[0] || null;

    return {
      conversation: {
        ...conversationResponse,
        message_content: normalizeText(latestMessage?.message_content || latestMessage?.messageText || conversationResponse.message_content),
        lastMessage: normalizeText(latestMessage?.message_content || latestMessage?.messageText || conversationResponse.lastMessage),
        message_created_at: latestMessage?.createdAt || conversationResponse.message_created_at,
        lastMessageAt: latestMessage?.createdAt || conversationResponse.lastMessageAt
      },
      messages: messages.reverse().map(mapMessageItem),
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / safeLimit))
      }
    };
  }

  async sendMessage({ auth, payload }) {
    const authContext = resolveAuthContext(auth);

    const message_sender_id = normalizeIdentity(payload.message_sender_id || payload.senderId);
    const message_receiver_id = normalizeIdentity(payload.message_receiver_id || payload.receiverId);
    const message_content = normalizeText(payload.message_content !== undefined ? payload.message_content : payload.messageText);
    const message_type = normalizeText(payload.message_type || payload.messageType || 'text').toLowerCase();
    const message_media = sanitizeMediaPayload(payload.message_media || payload.media);
    const context = sanitizeContextPayload(payload.context);
    const client_message_id = normalizeText(payload.client_message_id || payload.clientMessageId);

    if (!message_sender_id || !message_receiver_id) {
      throw new AppError(400, 'message_sender_id and message_receiver_id are required');
    }

    if (!authContext.actor_ids.has(message_sender_id)) {
      throw new AppError(403, 'message_sender_id does not match authenticated user');
    }

    if (message_sender_id === message_receiver_id) {
      throw new AppError(400, 'message_sender_id and message_receiver_id must be different');
    }

    if (message_content.length > 4000) {
      throw new AppError(400, 'message_content cannot exceed 4000 characters');
    }

    if (!ALLOWED_MESSAGE_TYPES.has(message_type)) {
      throw new AppError(400, 'message_type must be one of text, image, file, system');
    }

    if (!message_content && !message_media?.url && !context?.title) {
      throw new AppError(400, 'message_content, message_media, or context is required');
    }

    if ((message_type === 'image' || message_type === 'file') && !message_media?.url) {
      throw new AppError(400, 'message_media is required for image/file messages');
    }

    const now = new Date();
    const { participants, participants_key } = buildParticipantsKey(message_sender_id, message_receiver_id);

    let conversation = await Conversation.findOne({
      $or: [{ participants_key }, { participantsKey: participants_key }]
    });

    if (!conversation) {
      conversation = await Conversation.findOne({
        participants: message_receiver_id,
        $or: [
          { participants: { $in: Array.from(authContext.actor_ids) } },
          {
            participants_key: {
              $in: Array.from(authContext.actor_ids)
                .map((id) => buildParticipantsKeyFromPair(id, message_receiver_id))
                .filter(Boolean)
            }
          }
        ]
      });
    }

    const establishedSellerParticipant = conversation?.participants?.find((p) =>
      authContext.actor_ids.has(normalizeIdentity(p))
    );
    const canonicalSenderId = establishedSellerParticipant || authContext.seller_id || authContext.user_id || message_sender_id;

    if (!conversation) {
      const canonicalParticipants = [canonicalSenderId, message_receiver_id].sort();
      const canonicalKey = buildParticipantsKeyFromPair(canonicalSenderId, message_receiver_id) || participants_key;

      conversation = await Conversation.create({
        participants: canonicalParticipants,
        participants_key: canonicalKey,
        participant_profiles: {},
        message_content: message_content || (context?.title ? `[Inquiry: ${context.title}]` : ''),
        message_type,
        message_sender_id: canonicalSenderId,
        message_created_at: now
      });
    }

    if (client_message_id) {
      const existingMessage = await BuyerMessage.findOne({
        message_conversation_id: conversation._id,
        $or: [{ message_sender_id: canonicalSenderId }, { message_sender_id }],
        client_message_id
      }).lean();
      if (existingMessage) {
        return {
          message: 'Message sent successfully',
          conversation: mapConversationSummary({
            conversation: conversation.toObject ? conversation.toObject() : conversation,
            requester_id: canonicalSenderId,
            unread_count: 0
          }),
          message_item: mapMessageItem(existingMessage)
        };
      }
    }

    conversation.message_content = buildMessagePreview({
      message_type,
      message_content: message_content || (context?.title ? `[Inquiry: ${context.title}]` : ''),
      media: message_media
    });
    conversation.message_created_at = now;
    conversation.message_type = message_type;
    conversation.message_sender_id = canonicalSenderId;

    const senderProfile = sanitizeParticipantProfile(payload.sender_profile, 'seller');
    const receiverProfile = sanitizeParticipantProfile(payload.receiver_profile, 'customer');

    const nextParticipantProfiles = normalizeProfilesMap(conversation.participant_profiles);

    if (senderProfile) {
      nextParticipantProfiles[canonicalSenderId] = senderProfile;
      if (message_sender_id !== canonicalSenderId) {
        nextParticipantProfiles[message_sender_id] = senderProfile;
      }
    }

    if (receiverProfile) {
      nextParticipantProfiles[message_receiver_id] = receiverProfile;
    }

    conversation.participant_profiles = nextParticipantProfiles;
    const messageObjectId = new mongoose.Types.ObjectId();

    const [, createdMessage] = await Promise.all([
      conversation.save(),
      BuyerMessage.create({
        _id: messageObjectId,
        message_conversation_id: conversation._id,
        message_sender_id: canonicalSenderId,
        message_receiver_id,
        client_message_id: client_message_id || undefined,
        message_content,
        message_type,
        message_media: message_media || undefined,
        context: context || undefined,
        delivery_status: 'sent',
        message_is_read: false
      }),
      Notification.create({
        notification_recipient_id: message_receiver_id,
        actor_id: canonicalSenderId,
        notification_type: 'message',
        notification_title: 'New message',
        notification_content: buildNotificationBodyPreview(
          buildMessagePreview({
            message_type,
            message_content: message_content || (context?.title ? `Inquiry: ${context.title}` : ''),
            media: message_media
          })
        ),
        entity_type: 'conversation',
        entity_id: String(conversation._id),
        notification_metadata: {
          conversation_id: String(conversation._id),
          message_id: String(messageObjectId)
        }
      })
    ]);

    const conversationSummary = mapConversationSummary({
      conversation: conversation.toObject(),
      requester_id: canonicalSenderId,
      unread_count: 0
    });
    const messageRecord = mapMessageItem(createdMessage);

    void dispatchMessageSyncToBuyer({
      event: 'message:created',
      message: messageRecord,
      conversation: conversationSummary
    });

    return {
      message: 'Message sent successfully',
      conversation: conversationSummary,
      message_item: messageRecord
    };
  }

  async markConversationRead({ auth, conversation_id }) {
    const authContext = resolveAuthContext(auth);
    const normalizedConversationId = normalizeIdentity(conversation_id);
    const identityIds = resolveMessageIdentityIds(authContext);
    const identitySet = new Set(identityIds.map((id) => normalizeIdentity(id)));

    const pairInfo = extractParticipantsFromPairConversationId(normalizedConversationId);
    let messageReadQuery = null;
    let notificationEntityId = null;
    let resolvedParticipants = [];

    if (mongoose.Types.ObjectId.isValid(normalizedConversationId)) {
      const conversationIdObject = new mongoose.Types.ObjectId(normalizedConversationId);
      const conversation = await Conversation.findById(conversationIdObject).lean();

      if (conversation) {
        const canAccessConversation = conversation.participants.some((participant) =>
          identitySet.has(normalizeIdentity(participant))
        );
        if (!canAccessConversation) {
          throw new AppError(403, 'You are not a participant in this conversation');
        }

        resolvedParticipants = conversation.participants.map(normalizeIdentity).filter(Boolean);
        messageReadQuery = {
          message_conversation_id: conversation._id,
          message_receiver_id: { $in: identityIds },
          message_is_read: false
        };
        notificationEntityId = String(conversation._id);
      } else {
        const sampleMsg = await BuyerMessage.findOne({
          message_conversation_id: conversationIdObject,
          $or: [
            { message_sender_id: { $in: identityIds } },
            { message_receiver_id: { $in: identityIds } }
          ]
        }).select('message_sender_id message_receiver_id').lean();

        if (!sampleMsg) {
          throw new AppError(404, 'Conversation not found');
        }

        resolvedParticipants = [sampleMsg.message_sender_id, sampleMsg.message_receiver_id].map(normalizeIdentity).filter(Boolean);
        messageReadQuery = {
          message_conversation_id: conversationIdObject,
          message_receiver_id: { $in: identityIds },
          message_is_read: false
        };
        notificationEntityId = normalizedConversationId;
      }
    } else if (pairInfo) {
      const canAccessPair = pairInfo.participants.some((participant) =>
        identitySet.has(normalizeIdentity(participant))
      );
      if (!canAccessPair) {
        throw new AppError(403, 'You are not a participant in this conversation');
      }

      resolvedParticipants = pairInfo.participants;
      messageReadQuery = {
        $or: [
          { message_sender_id: pairInfo.participants[0], message_receiver_id: pairInfo.participants[1] },
          { message_sender_id: pairInfo.participants[1], message_receiver_id: pairInfo.participants[0] }
        ],
        message_receiver_id: { $in: identityIds },
        message_is_read: false
      };
      notificationEntityId = normalizedConversationId;
    } else {
      throw new AppError(400, 'Invalid conversation_id');
    }

    const [updateResult] = await Promise.all([
      BuyerMessage.updateMany(messageReadQuery, {
        $set: {
          message_is_read: true,
          seen_at: new Date(),
          updatedAt: new Date()
        }
      }),
      notificationEntityId
        ? Notification.updateMany(
            {
              notification_recipient_id: { $in: identityIds },
              entity_type: 'conversation',
              entity_id: notificationEntityId,
              notification_is_read: false
            },
            {
              $set: {
                notification_is_read: true,
                updatedAt: new Date()
              }
            }
          )
        : Promise.resolve()
    ]);

    void dispatchMessageSyncToBuyer({
      event: 'message:read',
      conversation_id: normalizedConversationId,
      reader_id: authContext.actor_id
    });

    return {
      message: 'Conversation marked as read',
      participants: resolvedParticipants,
      updated_count: Number(updateResult.modifiedCount) || 0,
      updatedCount: Number(updateResult.modifiedCount) || 0
    };
  }

  async deleteConversation({ auth, conversation_id }) {
    const authContext = resolveAuthContext(auth);
    const normalizedConversationId = normalizeIdentity(conversation_id);
    const identityIds = resolveMessageIdentityIds(authContext);
    const identitySet = new Set(identityIds.map((id) => normalizeIdentity(id)));

    const pairInfo = extractParticipantsFromPairConversationId(normalizedConversationId);

    if (mongoose.Types.ObjectId.isValid(normalizedConversationId)) {
      const conversationIdObject = new mongoose.Types.ObjectId(normalizedConversationId);
      const conversation = await Conversation.findById(conversationIdObject);

      if (conversation) {
        const canAccess = conversation.participants.some((participant) =>
          identitySet.has(normalizeIdentity(participant))
        );
        if (!canAccess) {
          throw new AppError(403, 'You are not allowed to delete this conversation');
        }

        const counterpart_id = conversation.participants.find((p) => !identitySet.has(normalizeIdentity(p)));

        await BuyerMessage.deleteMany({
          $or: [
            { message_conversation_id: conversation._id },
            ...(counterpart_id
              ? [
                  { message_sender_id: { $in: identityIds }, message_receiver_id: counterpart_id },
                  { message_sender_id: counterpart_id, message_receiver_id: { $in: identityIds } }
                ]
              : [])
          ]
        });

        await Conversation.deleteOne({ _id: conversation._id });
        if (counterpart_id) {
          await Conversation.deleteMany({
            participants: counterpart_id,
            $or: [{ participants: { $in: identityIds } }]
          });
        }
      } else {
        await BuyerMessage.deleteMany({
          message_conversation_id: conversationIdObject,
          $or: [
            { message_sender_id: { $in: identityIds } },
            { message_receiver_id: { $in: identityIds } }
          ]
        });
      }
    } else if (pairInfo) {
      const canAccessPair = pairInfo.participants.some((participant) =>
        identitySet.has(normalizeIdentity(participant))
      );
      if (!canAccessPair) {
        throw new AppError(403, 'You are not allowed to delete this conversation');
      }

      await BuyerMessage.deleteMany({
        $or: [
          { message_sender_id: pairInfo.participants[0], message_receiver_id: pairInfo.participants[1] },
          { message_sender_id: pairInfo.participants[1], message_receiver_id: pairInfo.participants[0] }
        ]
      });

      await Conversation.deleteMany({
        participants_key: pairInfo.participants_key
      });
    } else {
      throw new AppError(400, 'Invalid conversation_id');
    }

    return {
      message: 'Conversation deleted successfully'
    };
  }

  async listNotifications({ auth, filters = {} }) {
    const authContext = resolveAuthContext(auth);
    const safePage = Math.max(1, toSafeInteger(filters.page, 1));
    const safeLimit = Math.min(100, Math.max(1, toSafeInteger(filters.limit, 20)));
    const skip = (safePage - 1) * safeLimit;

    const notificationType = normalizeText(filters.notification_type || filters.type).toLowerCase();
    const isReadFilter =
      typeof filters.notification_is_read === 'boolean'
        ? filters.notification_is_read
        : typeof filters.isRead === 'boolean'
          ? filters.isRead
          : undefined;

    const query = buildNotificationFilterQuery({
      actorId: authContext.actor_id,
      notificationType,
      isRead: isReadFilter,
      search: filters.search
    });

    const unreadQuery = buildUnreadNotificationQuery({
      actorId: authContext.actor_id
    });

    const [notifications, total, unread_count] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
      Notification.countDocuments(query),
      Notification.countDocuments(unreadQuery)
    ]);

    return {
      notifications: notifications.map(mapNotificationItem),
      summary: {
        unread_count,
        unreadCount: unread_count
      },
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / safeLimit))
      }
    };
  }

  async markNotificationRead({ auth, notification_id }) {
    const authContext = resolveAuthContext(auth);
    const objectId = toObjectIdOrNull(notification_id);

    if (!objectId) {
      throw new AppError(400, 'Invalid notification_id');
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: objectId,
        $or: [
          { notification_recipient_id: authContext.actor_id },
          { recipientId: authContext.actor_id }
        ]
      },
      {
        $set: {
          notification_is_read: true,
          isRead: true,
          updatedAt: new Date()
        }
      },
      {
        returnDocument: 'after'
      }
    ).lean();

    if (!notification) {
      throw new AppError(404, 'Notification not found');
    }

    return {
      message: 'Notification marked as read',
      notification: mapNotificationItem(notification)
    };
  }

  async markAllNotificationsRead({ auth, notification_type }) {
    const authContext = resolveAuthContext(auth);
    const resolvedType = normalizeText(notification_type).toLowerCase();

    const query = buildUnreadNotificationQuery({
      actorId: authContext.actor_id,
      notificationType: resolvedType
    });

    const result = await Notification.updateMany(query, {
      $set: {
        notification_is_read: true,
        isRead: true,
        updatedAt: new Date()
      }
    });

    return {
      message: 'Notifications marked as read',
      updated_count: Number(result.modifiedCount) || 0,
      updatedCount: Number(result.modifiedCount) || 0
    };
  }

  async listInquiries({ auth, filters = {} }) {
    const authContext = resolveAuthContext(auth);

    const scope = normalizeText(filters.scope).toLowerCase() === 'customer' ? 'customer' : 'seller';
    const safePage = Math.max(1, toSafeInteger(filters.page, 1));
    const safeLimit = Math.min(100, Math.max(1, toSafeInteger(filters.limit, 20)));
    const skip = (safePage - 1) * safeLimit;

    const query = scope === 'customer'
      ? { buyer_id: authContext.actor_id }
      : { seller_id: authContext.actor_id };

    const status = normalizeText(filters.status).toLowerCase();
    if (status && ALLOWED_INQUIRY_STATUSES.has(status)) {
      query.status = status;
    }

    const priority = normalizeText(filters.priority).toLowerCase();
    if (priority && ALLOWED_INQUIRY_PRIORITIES.has(priority)) {
      query.priority = priority;
    }

    const search = normalizeText(filters.search);
    if (search) {
      const escaped = escapeRegex(search);
      query.$or = [
        { subject: { $regex: escaped, $options: 'i' } },
        { message_content: { $regex: escaped, $options: 'i' } },
        { buyer_id: { $regex: escaped, $options: 'i' } }
      ];
    }

    const [inquiries, total, unread_count] = await Promise.all([
      CustomerInquiry.find(query).sort({ updatedAt: -1 }).skip(skip).limit(safeLimit).lean(),
      CustomerInquiry.countDocuments(query),
      CustomerInquiry.countDocuments({
        seller_id: authContext.actor_id,
        is_read_by_seller: false
      })
    ]);

    return {
      inquiries: inquiries.map(mapInquiryItem),
      summary: {
        unread_count
      },
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / safeLimit))
      }
    };
  }

  async createInquiry({ auth, payload }) {
    const authContext = resolveAuthContext(auth);

    const buyer_id = normalizeText(payload.buyer_id || authContext.actor_id);
    const seller_id = normalizeText(payload.seller_id);
    const subject = normalizeText(payload.subject);
    const message_content = normalizeText(payload.message_content);
    const status = normalizeText(payload.status || 'open').toLowerCase();
    const priority = normalizeText(payload.priority || 'medium').toLowerCase();

    if (!buyer_id || !seller_id) {
      throw new AppError(400, 'buyer_id and seller_id are required');
    }

    if (buyer_id === seller_id) {
      throw new AppError(400, 'buyer_id and seller_id must be different');
    }

    if (!subject) {
      throw new AppError(400, 'subject is required');
    }

    if (!message_content) {
      throw new AppError(400, 'message_content is required');
    }

    if (!ALLOWED_INQUIRY_STATUSES.has(status)) {
      throw new AppError(400, 'status must be one of open, in_progress, resolved, closed');
    }

    if (!ALLOWED_INQUIRY_PRIORITIES.has(priority)) {
      throw new AppError(400, 'priority must be one of low, medium, high, urgent');
    }

    const inquiry = await CustomerInquiry.create({
      buyer_id,
      seller_id,
      shop_id: normalizeText(payload.shop_id || authContext.shop_id),
      target_type: normalizeText(payload.target_type || 'generic'),
      target_id: normalizeText(payload.target_id || ''),
      subject,
      message_content,
      status,
      priority,
      is_read_by_seller: false,
      is_read_by_buyer: true,
      buyer_profile: sanitizeParticipantProfile(payload.buyer_profile, 'customer') || { role: 'customer' },
      seller_profile: sanitizeParticipantProfile(payload.seller_profile, 'seller') || { role: 'seller' },
      replies: [],
      last_message_at: new Date(),
      metadata: sanitizeMetadata(payload.metadata)
    });

    await Notification.create({
      notification_recipient_id: seller_id,
      actor_id: buyer_id,
      notification_type: 'inquiry',
      notification_title: 'New customer inquiry',
      notification_content: buildNotificationBodyPreview(subject),
      entity_type: 'inquiry',
      entity_id: String(inquiry._id),
      notification_metadata: {
        inquiry_id: String(inquiry._id),
        buyer_id,
        seller_id
      }
    });

    const mappedInquiry = mapInquiryItem(inquiry);
    dispatchMessageSyncToBuyer({
      event: 'inquiry:created',
      inquiry: mappedInquiry
    });

    return {
      message: 'Inquiry created successfully',
      inquiry: mappedInquiry
    };
  }

  async replyInquiry({ auth, inquiry_id, payload }) {
    const authContext = resolveAuthContext(auth);
    const objectId = toObjectIdOrNull(inquiry_id);

    if (!objectId) {
      throw new AppError(400, 'Invalid inquiry_id');
    }

    const inquiry = await CustomerInquiry.findById(objectId);
    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found');
    }

    const inqSellerId = inquiry.seller_id;
    const inqBuyerId = inquiry.buyer_id;

    const isSeller = inqSellerId === authContext.actor_id;
    const isCustomer = inqBuyerId === authContext.actor_id;

    if (!isSeller && !isCustomer) {
      throw new AppError(403, 'You are not allowed to reply to this inquiry');
    }

    const message_content = normalizeText(payload.message_content);
    if (!message_content) {
      throw new AppError(400, 'message_content is required');
    }

    inquiry.replies.push({
      message_sender_id: authContext.actor_id,
      sender_role: isSeller ? 'seller' : 'customer',
      message_content,
      message_created_at: new Date()
    });

    if (isSeller) {
      inquiry.is_read_by_seller = true;
      if (inquiry.status === 'open') {
        inquiry.status = 'in_progress';
      }
    } else {
      inquiry.is_read_by_seller = false;
      if (inquiry.status === 'resolved' || inquiry.status === 'closed') {
        inquiry.status = 'in_progress';
      }
    }

    if (payload.status) {
      const nextStatus = normalizeText(payload.status).toLowerCase();
      if (!ALLOWED_INQUIRY_STATUSES.has(nextStatus)) {
        throw new AppError(400, 'status must be one of open, in_progress, resolved, closed');
      }
      inquiry.status = nextStatus;
    }

    inquiry.last_message_at = new Date();
    await inquiry.save();

    const recipient_id = isSeller ? inqBuyerId : inqSellerId;

    await Notification.create({
      notification_recipient_id: recipient_id,
      actor_id: authContext.actor_id,
      notification_type: 'inquiry',
      notification_title: isSeller ? 'Reply from seller' : 'Customer replied to inquiry',
      notification_content: buildNotificationBodyPreview(message_content),
      entity_type: 'inquiry',
      entity_id: String(inquiry._id),
      notification_metadata: {
        inquiry_id: String(inquiry._id),
        sender_role: isSeller ? 'seller' : 'customer'
      }
    });

    const mappedInquiry = mapInquiryItem(inquiry);
    dispatchMessageSyncToBuyer({
      event: 'inquiry:replied',
      inquiry_id: String(inquiry._id),
      reply: {
        message_sender_id: authContext.actor_id,
        sender_role: isSeller ? 'seller' : 'customer',
        message_content,
        message_created_at: new Date().toISOString()
      },
      status: inquiry.status
    });

    return {
      message: 'Inquiry reply sent successfully',
      inquiry: mappedInquiry
    };
  }

  async updateInquiryStatus({ auth, inquiry_id, status }) {
    const authContext = resolveAuthContext(auth);
    const objectId = toObjectIdOrNull(inquiry_id);

    if (!objectId) {
      throw new AppError(400, 'Invalid inquiry_id');
    }

    const nextStatus = normalizeText(status).toLowerCase();
    if (!ALLOWED_INQUIRY_STATUSES.has(nextStatus)) {
      throw new AppError(400, 'status must be one of open, in_progress, resolved, closed');
    }

    const inquiry = await CustomerInquiry.findById(objectId);
    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found');
    }

    const inqSellerId = inquiry.seller_id;
    if (inqSellerId !== authContext.actor_id) {
      throw new AppError(403, 'Only seller can update inquiry status');
    }

    inquiry.status = nextStatus;
    if (nextStatus === 'resolved' || nextStatus === 'closed') {
      inquiry.is_read_by_seller = true;
    }

    await inquiry.save();

    const inqBuyerId = inquiry.buyer_id;
    await Notification.create({
      notification_recipient_id: inqBuyerId,
      actor_id: authContext.actor_id,
      notification_type: 'inquiry',
      notification_title: 'Inquiry status updated',
      notification_content: `Your inquiry "${inquiry.subject}" status is now ${nextStatus.replace('_', ' ')}.`,
      entity_type: 'inquiry',
      entity_id: String(inquiry._id),
      notification_metadata: {
        inquiry_id: String(inquiry._id),
        status: nextStatus
      }
    });

    const mappedInquiry = mapInquiryItem(inquiry);
    dispatchMessageSyncToBuyer({
      event: 'inquiry:status_updated',
      inquiry_id: String(inquiry._id),
      status: nextStatus
    });

    return {
      message: 'Inquiry status updated successfully',
      inquiry: mappedInquiry
    };
  }

  async markInquiryRead({ auth, inquiry_id }) {
    const authContext = resolveAuthContext(auth);
    const objectId = toObjectIdOrNull(inquiry_id);

    if (!objectId) {
      throw new AppError(400, 'Invalid inquiry_id');
    }

    const inquiry = await CustomerInquiry.findById(objectId);
    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found');
    }

    const inqSellerId = inquiry.seller_id;
    const inqBuyerId = inquiry.buyer_id;

    if (inqSellerId !== authContext.actor_id && inqBuyerId !== authContext.actor_id) {
      throw new AppError(403, 'You are not allowed to access this inquiry');
    }

    if (inqSellerId === authContext.actor_id) {
      inquiry.is_read_by_seller = true;
      await inquiry.save();
    }

    await Notification.updateMany(
      {
        notification_recipient_id: authContext.actor_id,
        entity_type: 'inquiry',
        entity_id: String(inquiry._id),
        notification_is_read: false
      },
      {
        $set: {
          notification_is_read: true,
          updatedAt: new Date()
        }
      }
    );

    return {
      message: 'Inquiry marked as read',
      inquiry: mapInquiryItem(inquiry)
    };
  }
}
