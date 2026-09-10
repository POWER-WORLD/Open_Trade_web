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

const toBoolean = (value, fallback = undefined) => {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const lowered = value.trim().toLowerCase();
    if (lowered === 'true') return true;
    if (lowered === 'false') return false;
  }

  return fallback;
};

const sanitizeMetadata = (metadata) => {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }

  return metadata;
};

const buildParticipantsKey = (firstId, secondId) => {
  const normalized = [normalizeIdentity(firstId), normalizeIdentity(secondId)].filter(Boolean);
  const uniqueParticipants = Array.from(new Set(normalized)).sort();

  if (uniqueParticipants.length !== 2) {
    throw new AppError(400, 'senderId and receiverId must be different');
  }

  return {
    participants: uniqueParticipants,
    participantsKey: uniqueParticipants.join('::')
  };
};

const buildParticipantsKeyFromPair = (firstId, secondId) => {
  const participants = [normalizeIdentity(firstId), normalizeIdentity(secondId)]
    .filter(Boolean)
    .sort();

  if (participants.length !== 2 || participants[0] === participants[1]) {
    return '';
  }

  return `${participants[0]}::${participants[1]}`;
};

const buildPairConversationId = (participantsKey) => `pair:${participantsKey}`;

const extractParticipantsFromPairConversationId = (conversationId) => {
  const normalized = normalizeIdentity(conversationId);
  if (!normalized) return null;

  const participantsKey = normalized.startsWith('PAIR:')
    ? normalizeIdentity(normalized.slice(5))
    : normalized;

  if (!participantsKey.includes('::')) {
    return null;
  }

  const participants = participantsKey
    .split('::')
    .map((item) => normalizeIdentity(item))
    .filter(Boolean)
    .sort();

  if (participants.length !== 2 || participants[0] === participants[1]) {
    return null;
  }

  return {
    participants,
    participantsKey: participants.join('::')
  };
};

const toObjectIdOrNull = (value) => {
  const normalized = normalizeText(value);
  if (!mongoose.Types.ObjectId.isValid(normalized)) {
    return null;
  }

  return new mongoose.Types.ObjectId(normalized);
};

const normalizeProfilesMap = (participantProfiles) => {
  if (!participantProfiles) {
    return {};
  }

  if (Array.isArray(participantProfiles)) {
    const normalizedProfiles = {};

    participantProfiles.forEach((entry) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return;
      }

      const participantId = normalizeText(
        entry.userId ||
        entry.user_id ||
        entry.userld ||
        entry.participantId ||
        entry.id
      );

      if (!participantId) {
        return;
      }

      normalizedProfiles[participantId] = {
        displayName: normalizeText(entry.displayName).slice(0, 120),
        avatar: normalizeText(entry.avatar || entry.avatarUrl).slice(0, 500),
        role: normalizeText(entry.role || 'user').slice(0, 60) || 'user',
        statusText: normalizeText(entry.statusText).slice(0, 180)
      };
    });

    return normalizedProfiles;
  }

  if (participantProfiles instanceof Map) {
    return Object.fromEntries(participantProfiles.entries());
  }

  if (typeof participantProfiles === 'object' && !Array.isArray(participantProfiles)) {
    return participantProfiles;
  }

  return {};
};

const sanitizeParticipantProfile = (profile, fallbackRole = 'user') => {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    return null;
  }

  return {
    displayName: normalizeText(profile.displayName).slice(0, 120),
    avatar: normalizeText(profile.avatar || profile.avatarUrl).slice(0, 500),
    role: normalizeText(profile.role || fallbackRole).slice(0, 60) || fallbackRole,
    statusText: normalizeText(profile.statusText).slice(0, 180)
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
    publicId: normalizeText(media.publicId).slice(0, 300),
    mimeType: normalizeText(media.mimeType).slice(0, 180),
    size: Math.max(0, Number(media.size) || 0),
    originalName: normalizeText(media.originalName).slice(0, 260),
    resourceType: normalizeText(media.resourceType).slice(0, 80)
  };
};

const buildMessagePreview = ({ messageType, messageText, media }) => {
  const normalizedText = normalizeText(messageText);
  if (normalizedText) {
    return normalizedText;
  }

  if (messageType === 'image') {
    return '[Image]';
  }

  if (messageType === 'file') {
    return media?.originalName ? `[File] ${media.originalName}` : '[File]';
  }

  return '[Message]';
};

const sanitizeContextPayload = (context) => {
  if (!context || typeof context !== 'object' || Array.isArray(context)) {
    return null;
  }

  const entityType = normalizeText(context.entityType).toLowerCase() || 'generic';
  const entityId = normalizeText(context.entityId).slice(0, 180);
  const title = normalizeText(context.title).slice(0, 220);
  const subtitle = normalizeText(context.subtitle).slice(0, 500);
  const imageUrl = normalizeText(context.imageUrl).slice(0, 2000);
  const url = normalizeText(context.url).slice(0, 2000);

  if (!entityId && !title) {
    return null;
  }

  return {
    entityType: ['product', 'service', 'shop', 'provider', 'generic'].includes(entityType)
      ? entityType
      : 'generic',
    entityId,
    title,
    subtitle,
    imageUrl,
    url
  };
};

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
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.warn(`[Message Sync -> Buyer] Warning: Sync failed (${response.status}): ${errText}`);
    }
  } catch (error) {
    console.warn(`[Message Sync -> Buyer] Sync to buyer backend failed: ${error?.message || error}`);
  }
};

const mapMessageItem = (message) => ({
  id: String(message._id),
  conversationId: String(message.conversationId),
  senderId: message.senderId,
  receiverId: message.receiverId,
  clientMessageId: message.clientMessageId || null,
  messageText: message.messageText,
  messageType: message.messageType,
  media: message.media || null,
  context: message.context || null,
  isRead: Boolean(message.isRead),
  createdAt: message.createdAt,
  updatedAt: message.updatedAt
});

const mapNotificationItem = (notification) => ({
  id: String(notification._id),
  recipientId: notification.recipientId,
  actorId: notification.actorId,
  type: notification.type,
  title: notification.title,
  body: notification.body,
  entityType: notification.entityType,
  entityId: notification.entityId,
  isRead: Boolean(notification.isRead),
  metadata: notification.metadata || {},
  createdAt: notification.createdAt,
  updatedAt: notification.updatedAt
});

const mapInquiryItem = (inquiry) => ({
  id: String(inquiry._id),
  customerId: inquiry.customerId,
  sellerId: inquiry.sellerId,
  shopId: inquiry.shopId,
  subject: inquiry.subject,
  message: inquiry.message,
  status: inquiry.status,
  priority: inquiry.priority,
  targetType: inquiry.targetType || 'generic',
  targetId: inquiry.targetId || '',
  isReadBySeller: Boolean(inquiry.isReadBySeller),
  isReadByCustomer: Boolean(inquiry.isReadByCustomer),
  customerProfile: inquiry.customerProfile || {},
  sellerProfile: inquiry.sellerProfile || {},
  replies: Array.isArray(inquiry.replies) ? inquiry.replies : [],
  lastMessageAt: inquiry.lastMessageAt,
  createdAt: inquiry.createdAt,
  updatedAt: inquiry.updatedAt
});

const mapConversationSummary = ({
  conversation,
  requesterId,
  requesterIds = [],
  unreadCount = 0,
  conversationIdOverride
}) => {
  const participantProfiles = normalizeProfilesMap(conversation.participantProfiles);
  const identitySet = new Set([
    ...requesterIds.map((id) => normalizeIdentity(id)).filter(Boolean),
    normalizeIdentity(requesterId)
  ]);
  const counterpart =
    conversation.participants.find((participantId) => !identitySet.has(normalizeIdentity(participantId))) ||
    conversation.participants.find((participantId) => normalizeIdentity(participantId) !== normalizeIdentity(requesterId)) ||
    '';

  return {
    conversationId: normalizeText(conversationIdOverride || conversation._id),
    participants: conversation.participants,
    participantProfiles,
    counterpart: {
      id: counterpart,
      ...(participantProfiles[counterpart] || {})
    },
    lastMessage: conversation.lastMessage || '',
    lastMessageAt: conversation.lastMessageAt,
    unreadCount
  };
};

const resolveAuthContext = (auth) => {
  const userIdRaw = normalizeText(auth?.user_id);
  const sellerIdRaw = normalizeText(auth?.seller_id);
  const userId = normalizeIdentity(userIdRaw);
  const sellerId = normalizeIdentity(sellerIdRaw);
  const shopId = normalizeIdentity(auth?.shop_id || auth?.shopId);
  const actorId = sellerId || userId;

  if (!actorId) {
    throw new AppError(401, 'Unauthorized: identity not found in token');
  }

  return {
    actorId,
    userId,
    sellerId,
    shopId,
    actorIds: new Set([actorId, userId, sellerId, userIdRaw, sellerIdRaw].filter(Boolean))
  };
};

const resolveMessageIdentityIds = (authContext, requestedUserId) => {
  const preferredUserId = normalizeIdentity(requestedUserId || authContext?.userId);

  if (preferredUserId) {
    if (!authContext?.actorIds?.has(preferredUserId)) {
      throw new AppError(403, 'You can only read your own conversations');
    }

    return Array.from(authContext?.actorIds || []).filter(Boolean);
  }

  return Array.from(authContext?.actorIds || []).filter(Boolean);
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
  async listConversations({ auth, requestedUserId }) {
    const authContext = resolveAuthContext(auth);
    const targetUserId = normalizeIdentity(requestedUserId);
    const identityIds = resolveMessageIdentityIds(authContext, requestedUserId);
    const identitySet = new Set(identityIds.map((id) => normalizeIdentity(id)));

    if (!targetUserId && !authContext.userId) {
      throw new AppError(400, 'userId is required');
    }

    const messageDerivedConversations = await BuyerMessage.aggregate([
      {
        $addFields: {
          senderIdNormalized: { $toUpper: '$senderId' },
          receiverIdNormalized: { $toUpper: '$receiverId' }
        }
      },
      {
        $match: {
          $or: [
            { senderIdNormalized: { $in: identityIds } },
            { receiverIdNormalized: { $in: identityIds } }
          ]
        }
      },
      {
        $addFields: {
          participantsKey: {
            $cond: [
              { $lt: ['$senderIdNormalized', '$receiverIdNormalized'] },
              { $concat: ['$senderIdNormalized', '::', '$receiverIdNormalized'] },
              { $concat: ['$receiverIdNormalized', '::', '$senderIdNormalized'] }
            ]
          },
          counterpartId: {
            $cond: [{ $in: ['$senderIdNormalized', identityIds] }, '$receiverIdNormalized', '$senderIdNormalized']
          },
          participants: {
            $cond: [
              { $lt: ['$senderIdNormalized', '$receiverIdNormalized'] },
              ['$senderIdNormalized', '$receiverIdNormalized'],
              ['$receiverIdNormalized', '$senderIdNormalized']
            ]
          },
          isUnreadForRequester: {
            $and: [
              { $in: ['$receiverIdNormalized', identityIds] },
              { $eq: ['$isRead', false] }
            ]
          }
        }
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$counterpartId',
          counterpartId: { $first: '$counterpartId' },
          participants: { $first: '$participants' },
          conversationId: { $first: '$conversationId' },
          allConversationIds: { $addToSet: '$conversationId' },
          participantsKey: { $first: '$participantsKey' },
          allParticipantsKeys: { $addToSet: '$participantsKey' },
          lastMessageText: { $first: '$messageText' },
          lastMessageType: { $first: '$messageType' },
          lastMediaOriginalName: { $first: '$media.originalName' },
          lastMessageAt: { $first: '$createdAt' },
          unreadCount: {
            $sum: {
              $cond: [{ $eq: ['$isUnreadForRequester', true] }, 1, 0]
            }
          }
        }
      },
      { $sort: { lastMessageAt: -1 } }
    ]);

    if (messageDerivedConversations.length === 0) {
      return { conversations: [] };
    }

    const allKeys = Array.from(
      new Set(
        messageDerivedConversations.flatMap((item) =>
          Array.isArray(item.allParticipantsKeys) ? item.allParticipantsKeys : [item.participantsKey]
        )
      )
    ).filter(Boolean);

    const counterpartIds = messageDerivedConversations
      .map((item) => normalizeIdentity(item.counterpartId))
      .filter(Boolean);

    const conversationDocs = await Conversation.find({
      $or: [
        { participantsKey: { $in: allKeys } },
        { participants: { $in: counterpartIds } }
      ]
    }).sort({ updatedAt: -1, createdAt: -1 }).lean();

    const conversations = [];

    for (const item of messageDerivedConversations) {
      const counterpartId = normalizeIdentity(item.counterpartId);
      const allItemKeys = new Set(
        (Array.isArray(item.allParticipantsKeys) ? item.allParticipantsKeys : [item.participantsKey]).map(normalizeIdentity)
      );

      // Find all conversation documents matching this counterpart
      const matchedConvs = conversationDocs.filter((c) => {
        const cKey = normalizeIdentity(c.participantsKey);
        const cHasCounterpart = Array.isArray(c.participants) && c.participants.map(normalizeIdentity).includes(counterpartId);
        return allItemKeys.has(cKey) || cHasCounterpart;
      });

      let primaryConvDoc = matchedConvs[0] || null;

      // If duplicate conversation records exist for the same customer, consolidate them
      if (matchedConvs.length > 1) {
        primaryConvDoc = matchedConvs[0];
        const duplicateIds = matchedConvs.slice(1).map((c) => c._id);

        // Re-parent messages to primary conversation and delete duplicates
        BuyerMessage.updateMany(
          { conversationId: { $in: duplicateIds } },
          { $set: { conversationId: primaryConvDoc._id } }
        ).catch(() => {});

        Conversation.deleteMany({ _id: { $in: duplicateIds } }).catch(() => {});
      }

      // Merge participant profiles across all matched conversation docs
      const mergedProfiles = {};
      matchedConvs.forEach((c) => {
        Object.assign(mergedProfiles, normalizeProfilesMap(c?.participantProfiles));
      });

      const participants = Array.isArray(primaryConvDoc?.participants)
        ? primaryConvDoc.participants.map(normalizeIdentity).filter(Boolean)
        : Array.isArray(item.participants)
        ? item.participants.map(normalizeIdentity).filter(Boolean)
        : [authContext.sellerId || authContext.userId || identityIds[0], counterpartId].filter(Boolean);

      const fallbackConversationId = primaryConvDoc?._id
        ? String(primaryConvDoc._id)
        : item.conversationId
        ? String(item.conversationId)
        : buildPairConversationId(item.participantsKey || `${participants[0]}::${participants[1]}`);

      conversations.push({
        conversationId: normalizeText(primaryConvDoc?._id || fallbackConversationId),
        participants,
        participantProfiles: mergedProfiles,
        counterpart: {
          id: counterpartId,
          ...(mergedProfiles[counterpartId] || {})
        },
        lastMessage: buildMessagePreview({
          messageType: normalizeText(item.lastMessageType).toLowerCase() || 'text',
          messageText: item.lastMessageText,
          media: {
            originalName: normalizeText(item.lastMediaOriginalName)
          }
        }),
        lastMessageAt: item.lastMessageAt,
        unreadCount: Number(item.unreadCount) || 0
      });
    }

    return { conversations };
  }

  async getConversationMessages({ auth, conversationId, page, limit }) {
    const authContext = resolveAuthContext(auth);
    const normalizedConversationId = normalizeIdentity(conversationId);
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

        const counterpartId = conversation.participants.find((participant) =>
          !identitySet.has(normalizeIdentity(participant))
        );

        if (counterpartId) {
          messageQuery = {
            $or: [
              { senderId: { $in: identityIds }, receiverId: counterpartId },
              { senderId: counterpartId, receiverId: { $in: identityIds } },
              { conversationId: conversation._id }
            ]
          };

          // Re-parent split messages to this canonical conversation
          BuyerMessage.updateMany(
            {
              $or: [
                { senderId: { $in: identityIds }, receiverId: counterpartId },
                { senderId: counterpartId, receiverId: { $in: identityIds } }
              ],
              conversationId: { $ne: conversation._id }
            },
            { $set: { conversationId: conversation._id } }
          ).catch(() => {});

          // Clean up duplicate conversation documents for the same counterpart
          Conversation.deleteMany({
            _id: { $ne: conversation._id },
            participants: counterpartId,
            $or: [{ participants: { $in: identityIds } }]
          }).catch(() => {});
        } else {
          messageQuery = { conversationId: conversation._id };
        }

        conversationResponse = mapConversationSummary({
          conversation,
          requesterId: authContext.actorId,
          requesterIds: identityIds,
          unreadCount: 0
        });
      } else {
        const latestMessage = await BuyerMessage.findOne({ conversationId: conversationIdObject })
          .sort({ createdAt: -1 })
          .lean();

        if (!latestMessage) {
          throw new AppError(404, 'Conversation not found');
        }

        const participants = [latestMessage.senderId, latestMessage.receiverId]
          .map((item) => normalizeIdentity(item))
          .filter(Boolean)
          .sort();

        const canAccessParticipants = participants.some((participant) =>
          identitySet.has(normalizeIdentity(participant))
        );
        if (!canAccessParticipants) {
          throw new AppError(403, 'You are not a participant in this conversation');
        }

        const counterpartId = participants.find((participant) => !identitySet.has(normalizeText(participant))) || '';

        if (counterpartId) {
          messageQuery = {
            $or: [
              { senderId: { $in: identityIds }, receiverId: counterpartId },
              { senderId: counterpartId, receiverId: { $in: identityIds } },
              { conversationId: conversationIdObject }
            ]
          };
        } else {
          messageQuery = { conversationId: conversationIdObject };
        }

        conversationResponse = {
          conversationId: normalizedConversationId,
          participants,
          participantProfiles: {},
          counterpart: {
            id: counterpartId
          },
          lastMessage: normalizeText(latestMessage.messageText),
          lastMessageAt: latestMessage.createdAt,
          unreadCount: 0
        };
      }
    } else if (pairInfo) {
      const canAccessPair = pairInfo.participants.some((participant) =>
        identitySet.has(normalizeIdentity(participant))
      );
      if (!canAccessPair) {
        throw new AppError(403, 'You are not a participant in this conversation');
      }

      const counterpartId = pairInfo.participants.find((participant) => !identitySet.has(normalizeIdentity(participant))) || '';

      const conversation = await Conversation.findOne({
        $or: [
          { participantsKey: pairInfo.participantsKey },
          ...(counterpartId ? [{ participants: counterpartId, $or: [{ participants: { $in: identityIds } }] }] : [])
        ]
      }).lean();

      messageQuery = counterpartId
        ? {
            $or: [
              { senderId: { $in: identityIds }, receiverId: counterpartId },
              { senderId: counterpartId, receiverId: { $in: identityIds } },
              ...(conversation ? [{ conversationId: conversation._id }] : [])
            ]
          }
        : {
            $or: [
              { senderId: pairInfo.participants[0], receiverId: pairInfo.participants[1] },
              { senderId: pairInfo.participants[1], receiverId: pairInfo.participants[0] }
            ]
          };

      conversationResponse = conversation
        ? mapConversationSummary({
            conversation,
            requesterId: authContext.actorId,
            requesterIds: identityIds,
            unreadCount: 0,
            conversationIdOverride: normalizedConversationId
          })
        : {
            conversationId: normalizedConversationId,
            participants: pairInfo.participants,
            participantProfiles: {},
            counterpart: {
              id: counterpartId
            },
            lastMessage: '',
            lastMessageAt: null,
            unreadCount: 0
          };
    } else {
      throw new AppError(400, 'Invalid conversationId');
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
        lastMessage: normalizeText(latestMessage?.messageText || conversationResponse.lastMessage),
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

    const senderId = normalizeIdentity(payload.senderId);
    const receiverId = normalizeIdentity(payload.receiverId);
    const messageText = normalizeText(payload.messageText);
    const messageType = normalizeText(payload.messageType || 'text').toLowerCase();
    const media = sanitizeMediaPayload(payload.media);
    const context = sanitizeContextPayload(payload.context);
    const clientMessageId = normalizeText(payload.clientMessageId);

    if (!senderId || !receiverId) {
      throw new AppError(400, 'senderId and receiverId are required');
    }

    if (!authContext.actorIds.has(senderId)) {
      throw new AppError(403, 'senderId does not match authenticated user');
    }

    if (senderId === receiverId) {
      throw new AppError(400, 'sender and receiver must be different');
    }

    if (messageText.length > 4000) {
      throw new AppError(400, 'messageText cannot exceed 4000 characters');
    }

    if (!ALLOWED_MESSAGE_TYPES.has(messageType)) {
      throw new AppError(400, 'messageType must be one of text, image, file, system');
    }

    if (!messageText && !media?.url && !context?.title) {
      throw new AppError(400, 'messageText, media, or product context is required');
    }

    if ((messageType === 'image' || messageType === 'file') && !media?.url) {
      throw new AppError(400, 'media is required for image/file messages');
    }

    if (messageType === 'text' && !messageText && media?.url) {
      throw new AppError(400, 'Set messageType to image or file when sending media');
    }

    const now = new Date();
    const { participants, participantsKey } = buildParticipantsKey(senderId, receiverId);

    let conversation = await Conversation.findOne({ participantsKey });

    if (!conversation) {
      // Check if conversation already exists between this receiver and any of the seller's identities
      conversation = await Conversation.findOne({
        participants: receiverId,
        $or: [
          { participants: { $in: Array.from(authContext.actorIds) } },
          {
            participantsKey: {
              $in: Array.from(authContext.actorIds)
                .map((id) => buildParticipantsKeyFromPair(id, receiverId))
                .filter(Boolean)
            }
          }
        ]
      });
    }

    // Determine canonical senderId (preserve established conversation seller participant if possible)
    const establishedSellerParticipant = conversation?.participants?.find((p) =>
      authContext.actorIds.has(normalizeIdentity(p))
    );
    const canonicalSenderId = establishedSellerParticipant || authContext.sellerId || authContext.userId || senderId;

    if (!conversation) {
      const canonicalParticipants = [canonicalSenderId, receiverId].sort();
      const canonicalKey = buildParticipantsKeyFromPair(canonicalSenderId, receiverId) || participantsKey;

      conversation = await Conversation.create({
        participants: canonicalParticipants,
        participantsKey: canonicalKey,
        participantProfiles: {},
        lastMessage: messageText || (context?.title ? `[Inquiry: ${context.title}]` : ''),
        lastMessageAt: now
      });
    }

    if (clientMessageId) {
      const existingMessage = await BuyerMessage.findOne({
        conversationId: conversation._id,
        $or: [{ senderId: canonicalSenderId }, { senderId }],
        clientMessageId
      });
      if (existingMessage) {
        return {
          message: 'Message sent successfully',
          conversation: mapConversationSummary({
            conversation: conversation.toObject ? conversation.toObject() : conversation,
            requesterId: canonicalSenderId,
            unreadCount: 0
          }),
          messageItem: mapMessageItem(existingMessage)
        };
      }
    }

    conversation.lastMessage = buildMessagePreview({
      messageType,
      messageText: messageText || (context?.title ? `[Inquiry: ${context.title}]` : ''),
      media
    });
    conversation.lastMessageAt = now;

    const senderProfile = sanitizeParticipantProfile(payload.senderProfile, 'seller');
    const receiverProfile = sanitizeParticipantProfile(payload.receiverProfile, 'customer');

    const nextParticipantProfiles = normalizeProfilesMap(conversation.participantProfiles);

    if (senderProfile) {
      nextParticipantProfiles[canonicalSenderId] = senderProfile;
      if (senderId !== canonicalSenderId) {
        nextParticipantProfiles[senderId] = senderProfile;
      }
    }

    if (receiverProfile) {
      nextParticipantProfiles[receiverId] = receiverProfile;
    }

    conversation.participantProfiles = nextParticipantProfiles;

    await conversation.save();

    const message = await BuyerMessage.create({
      conversationId: conversation._id,
      senderId: canonicalSenderId,
      receiverId,
      clientMessageId: clientMessageId || undefined,
      messageText,
      messageType,
      media: media || undefined,
      context: context || undefined,
      isRead: false
    });

    await Notification.create({
      recipientId: receiverId,
      actorId: canonicalSenderId,
      type: 'message',
      title: 'New message',
      body: buildNotificationBodyPreview(
        buildMessagePreview({
          messageType,
          messageText: messageText || (context?.title ? `Inquiry: ${context.title}` : ''),
          media
        })
      ),
      entityType: 'conversation',
      entityId: String(conversation._id),
      metadata: {
        conversationId: String(conversation._id),
        messageId: String(message._id)
      }
    });

    const conversationSummary = mapConversationSummary({
      conversation: conversation.toObject(),
      requesterId: canonicalSenderId,
      unreadCount: 0
    });
    const messageRecord = mapMessageItem(message);

    void dispatchMessageSyncToBuyer({
      event: 'message:created',
      message: messageRecord,
      conversation: conversationSummary
    });

    return {
      message: 'Message sent successfully',
      conversation: conversationSummary,
      messageItem: messageRecord
    };
  }

  async markConversationRead({ auth, conversationId }) {
    const authContext = resolveAuthContext(auth);
    const normalizedConversationId = normalizeIdentity(conversationId);
    const identityIds = resolveMessageIdentityIds(authContext);
    const identitySet = new Set(identityIds.map((id) => normalizeIdentity(id)));

    const pairInfo = extractParticipantsFromPairConversationId(normalizedConversationId);
    let messageReadQuery = null;
    let notificationEntityId = null;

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

        messageReadQuery = {
          conversationId: conversation._id,
          receiverId: { $in: identityIds },
          isRead: false
        };
        notificationEntityId = String(conversation._id);
      } else {
        const canAccess = await BuyerMessage.exists({
          conversationId: conversationIdObject,
          $or: [
            { senderId: { $in: identityIds } },
            { receiverId: { $in: identityIds } }
          ]
        });

        if (!canAccess) {
          throw new AppError(404, 'Conversation not found');
        }

        messageReadQuery = {
          conversationId: conversationIdObject,
          receiverId: { $in: identityIds },
          isRead: false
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

      messageReadQuery = {
        $or: [
          { senderId: pairInfo.participants[0], receiverId: pairInfo.participants[1] },
          { senderId: pairInfo.participants[1], receiverId: pairInfo.participants[0] }
        ],
        receiverId: { $in: identityIds },
        isRead: false
      };

      const conversation = await Conversation.findOne({ participantsKey: pairInfo.participantsKey }).lean();
      notificationEntityId = conversation ? String(conversation._id) : null;
    } else {
      throw new AppError(400, 'Invalid conversationId');
    }

    const updateResult = await BuyerMessage.updateMany(
      messageReadQuery,
      {
        $set: {
          isRead: true,
          updatedAt: new Date()
        }
      }
    );

    if (notificationEntityId) {
      await Notification.updateMany(
        {
          recipientId: { $in: identityIds },
          type: 'message',
          entityType: 'conversation',
          entityId: notificationEntityId,
          isRead: false
        },
        {
          $set: {
            isRead: true,
            updatedAt: new Date()
          }
        }
      );
    }

    void dispatchMessageSyncToBuyer({
      event: 'message:read',
      conversationId: normalizedConversationId,
      readerId: authContext.actorId
    });

    return {
      message: 'Conversation marked as read',
      updatedCount: Number(updateResult.modifiedCount) || 0
    };
  }

  async deleteConversation({ auth, conversationId }) {
    const authContext = resolveAuthContext(auth);
    const normalizedConversationId = normalizeIdentity(conversationId);
    const identityIds = resolveMessageIdentityIds(authContext);
    const identitySet = new Set(identityIds.map((id) => normalizeIdentity(id)));

    const pairInfo = extractParticipantsFromPairConversationId(normalizedConversationId);

    let messageDeleteQuery = null;
    let conversationObjectId = null;
    const notificationEntityIds = new Set();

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

        messageDeleteQuery = { conversationId: conversation._id };
        conversationObjectId = conversation._id;
        notificationEntityIds.add(String(conversation._id));
      } else {
        const latestMessage = await BuyerMessage.findOne({ conversationId: conversationIdObject })
          .sort({ createdAt: -1 })
          .lean();

        if (!latestMessage) {
          throw new AppError(404, 'Conversation not found');
        }

        const participants = [latestMessage.senderId, latestMessage.receiverId]
          .map((item) => normalizeIdentity(item))
          .filter(Boolean)
          .sort();

        const canAccessParticipants = participants.some((participant) =>
          identitySet.has(normalizeIdentity(participant))
        );
        if (!canAccessParticipants) {
          throw new AppError(403, 'You are not a participant in this conversation');
        }

        messageDeleteQuery = { conversationId: conversationIdObject };
        conversationObjectId = conversationIdObject;
        notificationEntityIds.add(normalizedConversationId);
      }
    } else if (pairInfo) {
      const canAccessPair = pairInfo.participants.some((participant) =>
        identitySet.has(normalizeIdentity(participant))
      );
      if (!canAccessPair) {
        throw new AppError(403, 'You are not a participant in this conversation');
      }

      const conversation = await Conversation.findOne({ participantsKey: pairInfo.participantsKey }).lean();

      messageDeleteQuery = {
        $or: [
          { senderId: pairInfo.participants[0], receiverId: pairInfo.participants[1] },
          { senderId: pairInfo.participants[1], receiverId: pairInfo.participants[0] }
        ]
      };

      if (conversation) {
        conversationObjectId = conversation._id;
        notificationEntityIds.add(String(conversation._id));
      }
    } else {
      throw new AppError(400, 'Invalid conversationId');
    }

    const [deletedMessagesResult, deletedConversationResult] = await Promise.all([
      BuyerMessage.deleteMany(messageDeleteQuery),
      conversationObjectId
        ? Conversation.deleteOne({ _id: conversationObjectId })
        : Promise.resolve({ deletedCount: 0 })
    ]);

    const notificationIds = Array.from(notificationEntityIds).filter(Boolean);
    if (notificationIds.length > 0) {
      await Notification.deleteMany({
        type: 'message',
        entityType: 'conversation',
        entityId: { $in: notificationIds }
      });
    }

    return {
      message: 'Conversation deleted successfully',
      conversationId: normalizedConversationId,
      deletedMessages: Number(deletedMessagesResult.deletedCount) || 0,
      deletedConversation: Number(deletedConversationResult.deletedCount) || 0
    };
  }

  async listNotifications({ auth, filters = {} }) {
    const authContext = resolveAuthContext(auth);

    const safePage = Math.max(1, toSafeInteger(filters.page, 1));
    const safeLimit = Math.min(100, Math.max(1, toSafeInteger(filters.limit, 20)));
    const skip = (safePage - 1) * safeLimit;

    const query = {
      recipientId: authContext.actorId
    };

    const type = normalizeText(filters.type).toLowerCase();
    if (type) {
      query.type = type;
    }

    const isRead = toBoolean(filters.isRead);
    if (isRead === true || isRead === false) {
      query.isRead = isRead;
    }

    const search = normalizeText(filters.search);
    if (search) {
      const escaped = escapeRegex(search);
      query.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { body: { $regex: escaped, $options: 'i' } }
      ];
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
      Notification.countDocuments(query),
      Notification.countDocuments({ recipientId: authContext.actorId, isRead: false })
    ]);

    return {
      notifications: notifications.map(mapNotificationItem),
      summary: {
        unreadCount
      },
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / safeLimit))
      }
    };
  }

  async markNotificationRead({ auth, notificationId }) {
    const authContext = resolveAuthContext(auth);
    const objectId = toObjectIdOrNull(notificationId);

    if (!objectId) {
      throw new AppError(400, 'Invalid notificationId');
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: objectId,
        recipientId: authContext.actorId
      },
      {
        $set: {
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

  async markAllNotificationsRead({ auth, type }) {
    const authContext = resolveAuthContext(auth);
    const notificationType = normalizeText(type).toLowerCase();

    const query = {
      recipientId: authContext.actorId,
      isRead: false
    };

    if (notificationType) {
      query.type = notificationType;
    }

    const result = await Notification.updateMany(query, {
      $set: {
        isRead: true,
        updatedAt: new Date()
      }
    });

    return {
      message: 'Notifications marked as read',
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
      ? { customerId: authContext.actorId }
      : { sellerId: authContext.actorId };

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
        { message: { $regex: escaped, $options: 'i' } },
        { customerId: { $regex: escaped, $options: 'i' } }
      ];
    }

    const [inquiries, total, unreadCount] = await Promise.all([
      CustomerInquiry.find(query).sort({ updatedAt: -1 }).skip(skip).limit(safeLimit).lean(),
      CustomerInquiry.countDocuments(query),
      CustomerInquiry.countDocuments({ sellerId: authContext.actorId, isReadBySeller: false })
    ]);

    return {
      inquiries: inquiries.map(mapInquiryItem),
      summary: {
        unreadCount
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

    const customerId = normalizeText(payload.customerId || authContext.actorId);
    const sellerId = normalizeText(payload.sellerId);
    const subject = normalizeText(payload.subject);
    const message = normalizeText(payload.message);
    const status = normalizeText(payload.status || 'open').toLowerCase();
    const priority = normalizeText(payload.priority || 'medium').toLowerCase();

    if (!customerId || !sellerId) {
      throw new AppError(400, 'customerId and sellerId are required');
    }

    if (customerId === sellerId) {
      throw new AppError(400, 'customerId and sellerId must be different');
    }

    if (!subject) {
      throw new AppError(400, 'subject is required');
    }

    if (!message) {
      throw new AppError(400, 'message is required');
    }

    if (!ALLOWED_INQUIRY_STATUSES.has(status)) {
      throw new AppError(400, 'status must be one of open, in_progress, resolved, closed');
    }

    if (!ALLOWED_INQUIRY_PRIORITIES.has(priority)) {
      throw new AppError(400, 'priority must be one of low, medium, high, urgent');
    }

    const inquiry = await CustomerInquiry.create({
      customerId,
      sellerId,
      shopId: normalizeText(payload.shopId || authContext.shopId),
      targetType: normalizeText(payload.targetType || 'generic'),
      targetId: normalizeText(payload.targetId || ''),
      subject,
      message,
      status,
      priority,
      isReadBySeller: false,
      isReadByCustomer: true,
      customerProfile: sanitizeParticipantProfile(payload.customerProfile, 'customer') || { role: 'customer' },
      sellerProfile: sanitizeParticipantProfile(payload.sellerProfile, 'seller') || { role: 'seller' },
      replies: [],
      lastMessageAt: new Date(),
      metadata: sanitizeMetadata(payload.metadata)
    });

    await Notification.create({
      recipientId: sellerId,
      actorId: customerId,
      type: 'inquiry',
      title: 'New customer inquiry',
      body: buildNotificationBodyPreview(subject),
      entityType: 'inquiry',
      entityId: String(inquiry._id),
      metadata: {
        inquiryId: String(inquiry._id),
        customerId,
        sellerId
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

  async replyInquiry({ auth, inquiryId, payload }) {
    const authContext = resolveAuthContext(auth);
    const objectId = toObjectIdOrNull(inquiryId);

    if (!objectId) {
      throw new AppError(400, 'Invalid inquiryId');
    }

    const inquiry = await CustomerInquiry.findById(objectId);
    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found');
    }

    const isSeller = inquiry.sellerId === authContext.actorId;
    const isCustomer = inquiry.customerId === authContext.actorId;

    if (!isSeller && !isCustomer) {
      throw new AppError(403, 'You are not allowed to reply to this inquiry');
    }

    const message = normalizeText(payload.message);
    if (!message) {
      throw new AppError(400, 'message is required');
    }

    inquiry.replies.push({
      senderId: authContext.actorId,
      senderRole: isSeller ? 'seller' : 'customer',
      message,
      createdAt: new Date()
    });

    if (isSeller) {
      inquiry.isReadBySeller = true;
      if (inquiry.status === 'open') {
        inquiry.status = 'in_progress';
      }
    } else {
      inquiry.isReadBySeller = false;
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

    inquiry.lastMessageAt = new Date();
    await inquiry.save();

    const recipientId = isSeller ? inquiry.customerId : inquiry.sellerId;

    await Notification.create({
      recipientId,
      actorId: authContext.actorId,
      type: 'inquiry',
      title: isSeller ? 'Reply from seller' : 'Customer replied to inquiry',
      body: buildNotificationBodyPreview(message),
      entityType: 'inquiry',
      entityId: String(inquiry._id),
      metadata: {
        inquiryId: String(inquiry._id),
        senderRole: isSeller ? 'seller' : 'customer'
      }
    });

    const mappedInquiry = mapInquiryItem(inquiry);
    dispatchMessageSyncToBuyer({
      event: 'inquiry:replied',
      inquiryId: String(inquiry._id),
      reply: {
        senderId: authContext.actorId,
        senderRole: isSeller ? 'seller' : 'customer',
        message,
        createdAt: new Date().toISOString()
      },
      status: inquiry.status
    });

    return {
      message: 'Inquiry reply sent successfully',
      inquiry: mappedInquiry
    };
  }

  async updateInquiryStatus({ auth, inquiryId, status }) {
    const authContext = resolveAuthContext(auth);
    const objectId = toObjectIdOrNull(inquiryId);

    if (!objectId) {
      throw new AppError(400, 'Invalid inquiryId');
    }

    const nextStatus = normalizeText(status).toLowerCase();
    if (!ALLOWED_INQUIRY_STATUSES.has(nextStatus)) {
      throw new AppError(400, 'status must be one of open, in_progress, resolved, closed');
    }

    const inquiry = await CustomerInquiry.findById(objectId);
    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found');
    }

    if (inquiry.sellerId !== authContext.actorId) {
      throw new AppError(403, 'Only seller can update inquiry status');
    }

    inquiry.status = nextStatus;
    if (nextStatus === 'resolved' || nextStatus === 'closed') {
      inquiry.isReadBySeller = true;
    }

    await inquiry.save();

    await Notification.create({
      recipientId: inquiry.customerId,
      actorId: authContext.actorId,
      type: 'inquiry',
      title: 'Inquiry status updated',
      body: `Your inquiry "${inquiry.subject}" status is now ${nextStatus.replace('_', ' ')}.`,
      entityType: 'inquiry',
      entityId: String(inquiry._id),
      metadata: {
        inquiryId: String(inquiry._id),
        status: nextStatus
      }
    });

    const mappedInquiry = mapInquiryItem(inquiry);
    dispatchMessageSyncToBuyer({
      event: 'inquiry:status_updated',
      inquiryId: String(inquiry._id),
      status: nextStatus
    });

    return {
      message: 'Inquiry status updated successfully',
      inquiry: mappedInquiry
    };
  }

  async markInquiryRead({ auth, inquiryId }) {
    const authContext = resolveAuthContext(auth);
    const objectId = toObjectIdOrNull(inquiryId);

    if (!objectId) {
      throw new AppError(400, 'Invalid inquiryId');
    }

    const inquiry = await CustomerInquiry.findById(objectId);
    if (!inquiry) {
      throw new AppError(404, 'Inquiry not found');
    }

    if (inquiry.sellerId !== authContext.actorId && inquiry.customerId !== authContext.actorId) {
      throw new AppError(403, 'You are not allowed to access this inquiry');
    }

    if (inquiry.sellerId === authContext.actorId) {
      inquiry.isReadBySeller = true;
      await inquiry.save();
    }

    await Notification.updateMany(
      {
        recipientId: authContext.actorId,
        entityType: 'inquiry',
        entityId: String(inquiry._id),
        isRead: false
      },
      {
        $set: {
          isRead: true,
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
