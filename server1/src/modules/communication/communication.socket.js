import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { env } from '../../config/env.js';
import { isOriginAllowed } from '../../shared/utils/corsHelper.js';
import { TokenService } from '../identity/services/tokenService.js';
import { CommunicationService } from './communication.service.js';

const tokenService = new TokenService();
const communicationService = new CommunicationService();

const onlinePresence = new Map();
let ioInstance = null;

const normalizeText = (value) => String(value ?? '').trim();
const normalizeIdentity = (value) => normalizeText(value).toUpperCase();

const getIdentityIdsFromAuth = (auth) => {
  const userId = normalizeIdentity(auth?.user_id);
  const sellerId = normalizeIdentity(auth?.seller_id);
  return Array.from(new Set([userId, sellerId].filter(Boolean)));
};

const markOnline = (participantId, socketId) => {
  const normalizedId = normalizeIdentity(participantId);
  if (!normalizedId) return;

  const socketSet = onlinePresence.get(normalizedId) || new Set();
  socketSet.add(socketId);
  onlinePresence.set(normalizedId, socketSet);
};

const markOffline = (participantId, socketId) => {
  const normalizedId = normalizeIdentity(participantId);
  if (!normalizedId) return false;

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

const toParticipantRoom = (participantId) => `participant:${normalizeIdentity(participantId)}`;

const emitPresenceUpdate = (participantId, online) => {
  if (!ioInstance) return;

  const normalizedParticipantId = normalizeIdentity(participantId);
  if (!normalizedParticipantId) {
    return;
  }

  ioInstance.emit('messages:presence', {
    participantId: normalizedParticipantId,
    online,
    updatedAt: new Date().toISOString()
  });
};

const emitNewMessage = ({ messageItem, conversation }) => {
  if (!ioInstance || !conversation) return;

  const participants = Array.isArray(conversation.participants) ? conversation.participants : [];
  participants.forEach((participantId) => {
    ioInstance.to(toParticipantRoom(participantId)).emit('messages:new', {
      conversation,
      message: messageItem
    });
  });
};

const emitReadReceipt = ({ conversationId, readerId, updatedCount }) => {
  if (!ioInstance) return;

  ioInstance.emit('messages:read', {
    conversationId,
    readerId,
    updatedCount,
    updatedAt: new Date().toISOString()
  });
};

const emitTyping = ({ conversationId, senderId, receiverId, isTyping }) => {
  if (!ioInstance || !receiverId) return;

  const normalizedSenderId = normalizeIdentity(senderId);
  const normalizedReceiverId = normalizeIdentity(receiverId);
  if (!normalizedReceiverId || !normalizedSenderId) {
    return;
  }

  ioInstance.to(toParticipantRoom(normalizedReceiverId)).emit('messages:typing', {
    conversationId,
    senderId: normalizedSenderId,
    receiverId: normalizedReceiverId,
    isTyping: Boolean(isTyping),
    updatedAt: new Date().toISOString()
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

    await Promise.all([pubClient.connect(), subClient.connect()]);
    ioInstance.adapter(createAdapter(pubClient, subClient));
    console.log('Socket.IO Redis adapter enabled');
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
      onlineIds: Array.from(onlinePresence.keys())
    });

    socket.on('messages:send', (payload, ack) => {
      withAck(ack, async () => {
        const result = await communicationService.sendMessage({
          auth,
          payload
        });

        emitNewMessage({
          messageItem: result.messageItem,
          conversation: result.conversation
        });

        return result;
      });
    });

    socket.on('messages:read', (payload, ack) => {
      withAck(ack, async () => {
        const result = await communicationService.markConversationRead({
          auth,
          conversationId: payload?.conversationId
        });

        emitReadReceipt({
          conversationId: payload?.conversationId,
          readerId: identityIds[0] || '',
          updatedCount: result.updatedCount
        });

        return result;
      });
    });

    socket.on('messages:typing', (payload, ack) => {
      withAck(ack, async () => {
        const senderId = normalizeIdentity(payload?.senderId || identityIds[0]);
        const receiverId = normalizeIdentity(payload?.receiverId);
        const conversationId = normalizeText(payload?.conversationId);

        if (!receiverId || !senderId || !conversationId) {
          throw new Error('conversationId, senderId and receiverId are required');
        }

        if (!identityIds.includes(senderId)) {
          throw new Error('senderId does not match authenticated identity');
        }

        emitTyping({
          conversationId,
          senderId,
          receiverId,
          isTyping: Boolean(payload?.isTyping)
        });

        return { message: 'typing updated' };
      });
    });

    socket.on('messages:presence:check', (payload, ack) => {
      withAck(ack, async () => {
        const participantId = normalizeIdentity(payload?.participantId);
        if (!participantId) {
          throw new Error('participantId is required');
        }

        return {
          participantId,
          online: isOnline(participantId)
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

export const emitMessageCreatedEvent = ({ conversation, messageItem }) => {
  emitNewMessage({ conversation, messageItem });
};

export const emitMessageReadEvent = ({ conversationId, readerId, updatedCount }) => {
  emitReadReceipt({ conversationId, readerId, updatedCount });
};
