import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { env } from '../../config/env.js';
import { isOriginAllowed } from '../../shared/utils/corsHelper.js';
import { TokenService } from '../identity/services/tokenService.js';
import { CommunicationService } from './communication.service.js';
import { Conversation } from './communication.model.js';

const tokenService = new TokenService();
const communicationService = new CommunicationService();

const MAX_LOCAL_PRESENCE_ENTRIES = 5000;
const PRESENCE_REDIS_TTL_SECONDS = 120;
const PRESENCE_KEY_PREFIX = 'seller1:v1:presence:';
const onlinePresence = new Map();
let ioInstance = null;
let presenceRedisClient = null;
let presenceRedisReady = false;

const normalizeText = (value) => String(value ?? '').trim();
const normalizeIdentity = (value) => normalizeText(value).toUpperCase();

const getIdentityIdsFromAuth = (auth) => {
  const user_id = normalizeIdentity(auth?.user_id);
  const seller_id = normalizeIdentity(auth?.seller_id);
  const shop_id = normalizeIdentity(auth?.shop_id);
  return Array.from(new Set([user_id, seller_id, shop_id].filter(Boolean)));
};

const markOnline = (participantId, socketId) => {
  const normalizedId = normalizeIdentity(participantId);
  if (!normalizedId) return;

  if (!onlinePresence.has(normalizedId) && onlinePresence.size >= MAX_LOCAL_PRESENCE_ENTRIES) {
    const oldestId = onlinePresence.keys().next().value;
    if (oldestId !== undefined) {
      onlinePresence.delete(oldestId);
    }
  }

  const socketSet = onlinePresence.get(normalizedId) || new Set();
  socketSet.add(socketId);
  onlinePresence.set(normalizedId, socketSet);

  if (presenceRedisClient && presenceRedisReady) {
    presenceRedisClient
      .sAdd(`${PRESENCE_KEY_PREFIX}${normalizedId}`, socketId)
      .then(() => presenceRedisClient.expire(`${PRESENCE_KEY_PREFIX}${normalizedId}`, PRESENCE_REDIS_TTL_SECONDS))
      .catch(() => {});
  }
};

const markOffline = (participantId, socketId) => {
  const normalizedId = normalizeIdentity(participantId);
  if (!normalizedId) return false;

  if (presenceRedisClient && presenceRedisReady) {
    presenceRedisClient
      .sRem(`${PRESENCE_KEY_PREFIX}${normalizedId}`, socketId)
      .catch(() => {});
  }

  const socketSet = onlinePresence.get(normalizedId);
  if (!socketSet) return false;

  socketSet.delete(socketId);
  if (socketSet.size === 0) {
    onlinePresence.delete(normalizedId);
    return true;
  }

  return false;
};

const isOnline = (participantId) => {
  return onlinePresence.has(normalizeIdentity(participantId));
};

const isOnlineDistributed = async (participantId) => {
  const normalizedId = normalizeIdentity(participantId);
  if (!normalizedId) return false;
  if (onlinePresence.has(normalizedId)) return true;

  if (presenceRedisClient && presenceRedisReady) {
    try {
      const count = await presenceRedisClient.sCard(`${PRESENCE_KEY_PREFIX}${normalizedId}`);
      return Number(count) > 0;
    } catch {
      // fall back to local map
    }
  }
  return false;
};

const toParticipantRoom = (participantId) => `participant:${normalizeIdentity(participantId)}`;

const emitPresenceUpdate = (participantId, online) => {
  if (!ioInstance) return;

  const normalizedParticipantId = normalizeIdentity(participantId);
  if (!normalizedParticipantId) {
    return;
  }

  ioInstance.emit('messages:presence', {
    participant_id: normalizedParticipantId,
    online,
    updated_at: new Date().toISOString()
  });
};

const emitNewMessage = ({ message_item, conversation, recipient_aliases = [] }) => {
  if (!ioInstance || !conversation) return;

  const participants = Array.isArray(conversation.participants) ? conversation.participants : [];
  const targetRooms = new Set([
    ...participants.map((participantId) => toParticipantRoom(participantId)),
    ...recipient_aliases.map((alias) => toParticipantRoom(alias))
  ]);

  targetRooms.forEach((room) => {
    ioInstance.to(room).emit('messages:new', {
      conversation,
      message: message_item
    });
  });
};

const resolveReadReceiptRooms = async ({ conversation_id, reader_id, participants = [] }) => {
  const rooms = new Set();
  if (Array.isArray(participants)) {
    participants.map(normalizeIdentity).filter(Boolean).forEach((id) => rooms.add(toParticipantRoom(id)));
  }

  if (rooms.size === 0 && conversation_id) {
    const normalizedConv = normalizeIdentity(conversation_id);
    if (normalizedConv.startsWith('PAIR:') && normalizedConv.includes('::')) {
      normalizedConv
        .slice(5)
        .split('::')
        .map(normalizeIdentity)
        .filter(Boolean)
        .forEach((id) => rooms.add(toParticipantRoom(id)));
    } else if (/^[a-f0-9]{24}$/i.test(String(conversation_id))) {
      try {
        const conv = await Conversation.findById(conversation_id).select('participants').lean();
        if (Array.isArray(conv?.participants)) {
          conv.participants.map(normalizeIdentity).filter(Boolean).forEach((id) => rooms.add(toParticipantRoom(id)));
        }
      } catch {
        // ignore lookup failure and fall back to reader room
      }
    }
  }

  const normalizedReader = normalizeIdentity(reader_id);
  if (normalizedReader) {
    rooms.add(toParticipantRoom(normalizedReader));
  }

  return Array.from(rooms);
};

const emitReadReceipt = ({ conversation_id, reader_id, updated_count, participants = [] }) => {
  if (!ioInstance) return;

  const isoTime = new Date().toISOString();
  const payload = {
    conversation_id,
    message_conversation_id: conversation_id,
    reader_id,
    readerId: reader_id,
    updated_count,
    updatedCount: updated_count,
    updated_at: isoTime,
    updatedAt: isoTime
  };

  void resolveReadReceiptRooms({ conversation_id, reader_id, participants }).then((targetRooms) => {
    targetRooms.forEach((room) => {
      ioInstance.to(room).emit('messages:read', payload);
    });
  });
};

const emitTyping = ({ conversation_id, sender_id, receiver_id, is_typing }) => {
  if (!ioInstance || !receiver_id) return;

  const normalizedSenderId = normalizeIdentity(sender_id);
  const normalizedReceiverId = normalizeIdentity(receiver_id);
  if (!normalizedReceiverId || !normalizedSenderId) {
    return;
  }

  const isoTime = new Date().toISOString();
  ioInstance.to(toParticipantRoom(normalizedReceiverId)).emit('messages:typing', {
    conversation_id,
    message_conversation_id: conversation_id,
    sender_id: normalizedSenderId,
    senderId: normalizedSenderId,
    receiver_id: normalizedReceiverId,
    receiverId: normalizedReceiverId,
    is_typing: Boolean(is_typing),
    isTyping: Boolean(is_typing),
    updated_at: isoTime,
    updatedAt: isoTime
  });
};

const buildSocketError = (error) => ({
  message: error?.message || 'Socket action failed'
});

const parseTokenFromHandshake = (socket) => {
  const authToken = normalizeText(socket.handshake?.auth?.token);
  if (authToken) {
    return authToken.replace(/^Bearer\s+/i, '');
  }

  const headerToken = normalizeText(socket.handshake?.headers?.authorization);
  if (headerToken.toLowerCase().startsWith('bearer ')) {
    return headerToken.slice(7).trim();
  }

  return '';
};

const withAck = async (ack, action) => {
  try {
    const result = await action();
    if (typeof ack === 'function') {
      ack({ ok: true, data: result });
    }
  } catch (error) {
    if (typeof ack === 'function') {
      ack({ ok: false, error: buildSocketError(error) });
    }
  }
};

export const initializeCommunicationSocket = async (httpServer) => {
  if (ioInstance) {
    return ioInstance;
  }

  ioInstance = new Server(httpServer, {
    path: env.socketPath,
    cors: {
      origin: (origin, callback) => {
        if (!origin || isOriginAllowed(origin, env.allowedOrigins)) {
          return callback(null, true);
        }

        if (env.nodeEnv !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
          return callback(null, true);
        }

        return callback(new Error('CORS not allowed'));
      },
      credentials: true
    },
    transports: ['websocket', 'polling']
  });

  if (env.redisUrl) {
    const pubClient = createClient({ url: env.redisUrl });
    const subClient = pubClient.duplicate();
    presenceRedisClient = pubClient;

    pubClient.on('ready', () => {
      presenceRedisReady = true;
    });
    pubClient.on('end', () => {
      presenceRedisReady = false;
    });
    pubClient.on('error', () => {
      presenceRedisReady = false;
    });

    await Promise.all([pubClient.connect(), subClient.connect()]);
    presenceRedisReady = Boolean(pubClient.isReady);
    ioInstance.adapter(createAdapter(pubClient, subClient));
  }

  ioInstance.use((socket, next) => {
    try {
      const token = parseTokenFromHandshake(socket);
      if (!token) {
        return next(new Error('Unauthorized: missing token'));
      }

      const payload = tokenService.verifyAccessToken(token);
      socket.data.auth = payload;
      return next();
    } catch {
      return next(new Error('Unauthorized: invalid token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const auth = socket.data.auth || {};
    const identityIds = getIdentityIdsFromAuth(auth);

    identityIds.forEach((participantId) => {
      socket.join(toParticipantRoom(participantId));
      const wasOffline = !isOnline(participantId);
      markOnline(participantId, socket.id);
      if (wasOffline) {
        emitPresenceUpdate(participantId, true);
      }
    });

    socket.emit('messages:presence:snapshot', {
      online_ids: Array.from(onlinePresence.keys())
    });

    socket.on('messages:send', (payload, ack) => {
      withAck(ack, async () => {
        const result = await communicationService.sendMessage({
          auth,
          payload
        });

        emitNewMessage({
          message_item: result.message_item,
          conversation: result.conversation
        });

        return result;
      });
    });

    socket.on('messages:read', (payload, ack) => {
      withAck(ack, async () => {
        const conversation_id = payload?.conversation_id;
        const result = await communicationService.markConversationRead({
          auth,
          conversation_id
        });

        emitReadReceipt({
          conversation_id,
          reader_id: identityIds[0] || '',
          updated_count: result.updated_count,
          participants: result.participants
        });

        return result;
      });
    });

    socket.on('messages:typing', (payload, ack) => {
      withAck(ack, async () => {
        const sender_id = normalizeIdentity(payload?.sender_id || identityIds[0]);
        const receiver_id = normalizeIdentity(payload?.receiver_id);
        const conversation_id = normalizeText(payload?.conversation_id);

        if (!receiver_id || !sender_id || !conversation_id) {
          throw new Error('conversation_id, sender_id and receiver_id are required');
        }

        if (!identityIds.includes(sender_id)) {
          throw new Error('sender_id does not match authenticated identity');
        }

        emitTyping({
          conversation_id,
          sender_id,
          receiver_id,
          is_typing: Boolean(payload?.is_typing)
        });

        return { message: 'typing updated' };
      });
    });

    socket.on('messages:presence:check', (payload, ack) => {
      withAck(ack, async () => {
        const participant_id = normalizeIdentity(payload?.participant_id || payload?.participantId);
        const participant_ids = Array.isArray(payload?.participantIds || payload?.participant_ids)
          ? (payload.participantIds || payload.participant_ids).map(normalizeIdentity).filter(Boolean)
          : [];

        if (participant_id) {
          return {
            participant_id,
            online: await isOnlineDistributed(participant_id)
          };
        }

        if (participant_ids.length > 0) {
          const checks = await Promise.all(
            participant_ids.map(async (id) => ({ id, online: await isOnlineDistributed(id) }))
          );
          const onlineIds = checks.filter((entry) => entry.online).map((entry) => entry.id);
          socket.emit('messages:presence:snapshot', {
            online_ids: onlineIds,
            onlineIds,
            updated_at: new Date().toISOString()
          });
          return { onlineIds, online_ids: onlineIds };
        }

        return {
          online_ids: Array.from(onlinePresence.keys()),
          onlineIds: Array.from(onlinePresence.keys())
        };
      });
    });

    socket.on('disconnect', () => {
      identityIds.forEach((participantId) => {
        const becameOffline = markOffline(participantId, socket.id);
        if (becameOffline) {
          emitPresenceUpdate(participantId, false);
        }
      });
    });
  });

  return ioInstance;
};

export const emitMessageCreatedEvent = ({ conversation, message_item, recipient_aliases = [] }) => {
  emitNewMessage({ conversation, message_item, recipient_aliases });
};

export const emitMessageReadEvent = ({ conversation_id, reader_id, updated_count }) => {
  emitReadReceipt({
    conversation_id,
    reader_id,
    updated_count
  });
};
