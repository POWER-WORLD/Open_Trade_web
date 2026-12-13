import type { Server as HttpServer } from 'node:http';

import { type Socket, Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { z } from 'zod';

import { cacheService } from '../../config/cache';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { verifyAccessToken } from '../../utils/token';
import { sendMessageBodySchema } from './messages.schema';
import { messagesService, formatIdentity, uniqueIdentifiers } from './messages.service';

import { isOriginAllowed } from '../../utils/corsHelper';

type SocketAck<T> = (response: { ok: true; data: T } | { ok: false; error: { message: string } }) => void;

type AuthenticatedSocket = Socket & {
  data: {
    identityIds: string[];
  };
};

const typingPayloadSchema = z
  .object({
    message_conversation_id: z.string().trim().min(1).optional(),
    conversation_id: z.string().trim().min(1).optional(),
    message_sender_id: z.string().trim().min(1).optional(),
    senderId: z.string().trim().min(1).optional(),
    sender_id: z.string().trim().min(1).optional(),
    message_receiver_id: z.string().trim().min(1).optional(),
    receiverId: z.string().trim().min(1).optional(),
    receiver_id: z.string().trim().min(1).optional(),
    is_typing: z.boolean().optional(),
    isTyping: z.boolean().optional(),
  })
  .transform((data) => ({
    message_conversation_id: (data.message_conversation_id || data.conversation_id || '').trim(),
    message_sender_id: (data.message_sender_id || data.senderId || data.sender_id || '').trim(),
    message_receiver_id: (data.message_receiver_id || data.receiverId || data.receiver_id || '').trim(),
    is_typing: Boolean(data.is_typing ?? data.isTyping),
  }))
  .refine(
    (data) => Boolean(data.message_conversation_id && data.message_sender_id && data.message_receiver_id),
    { message: 'message_conversation_id, message_sender_id, and message_receiver_id are required' },
  );

const presenceCheckPayloadSchema = z.object({
  participantIds: z.array(z.string().trim().min(1)).max(200).default([]),
});

const roomForParticipant = (participantId: string): string => `participant:${formatIdentity(participantId)}`;

let ioInstance: Server | null = null;
const presenceMap = new Map<string, Set<string>>();
const socketIdentitiesMap = new Map<string, string[]>();

function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Unexpected socket error.';
}

function isParticipantOnline(participantId: string): boolean {
  const key = formatIdentity(participantId);
  const sockets = presenceMap.get(key);
  return Boolean(sockets && sockets.size > 0);
}

function addSocketPresence(participantId: string, socketId: string): void {
  const key = formatIdentity(participantId);
  const sockets = presenceMap.get(key) ?? new Set<string>();
  sockets.add(socketId);
  presenceMap.set(key, sockets);
}

function removeSocketPresence(participantId: string, socketId: string): void {
  const key = formatIdentity(participantId);
  const sockets = presenceMap.get(key);

  if (!sockets) {
    return;
  }

  sockets.delete(socketId);

  if (sockets.size === 0) {
    presenceMap.delete(key);
  }
}

function authenticateSocket(socket: Socket): string[] {
  const authToken = typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : null;

  let headerToken: string | null = null;
  const headerValue = socket.handshake.headers.authorization;

  if (typeof headerValue === 'string' && headerValue.startsWith('Bearer ')) {
    headerToken = headerValue.slice('Bearer '.length).trim();
  }

  const token = authToken ?? headerToken;

  if (!token) {
    throw new Error('Authorization token is required for socket connection.');
  }

  const payload = verifyAccessToken(token);

  if (payload.type !== 'access') {
    throw new Error('Invalid token type for socket connection.');
  }

  const identities = uniqueIdentifiers([payload.buyer_id, payload.user_id]);

  if (identities.length === 0) {
    throw new Error('Authenticated socket has no valid identities.');
  }

  return identities;
}

function emitToParticipants(participantIds: string[], eventName: string, payload: Record<string, unknown>): void {
  if (!ioInstance) {
    return;
  }

  const rooms = [...new Set(participantIds.map((participantId) => roomForParticipant(participantId)))];

  for (const room of rooms) {
    ioInstance.to(room).emit(eventName, payload);
  }
}

function handleConnection(socket: AuthenticatedSocket): void {
  const identities = socket.data.identityIds;
  socketIdentitiesMap.set(socket.id, identities);

  for (const participantId of identities) {
    void socket.join(roomForParticipant(participantId));
    addSocketPresence(participantId, socket.id);
  }

  socket.emit('messages:presence:snapshot', {
    onlineIds: identities.filter((id: string) => isParticipantOnline(id)),
    updatedAt: new Date().toISOString(),
  });

  socket.on('messages:send', async (rawPayload: unknown, ack?: SocketAck<unknown>) => {
    try {
      const payload = sendMessageBodySchema.parse(rawPayload);
      const result = await messagesService.sendMessage({
        payload,
        actorAliases: identities,
        isRecipientOnline: isParticipantOnline,
      });

      emitMessagesNew({
        participantIds: result.conversation.participants,
        conversation: result.conversation,
        message: result.message,
      });

      ack?.({
        ok: true,
        data: result,
      });
    } catch (error) {
      ack?.({
        ok: false,
        error: {
          message: toErrorMessage(error),
        },
      });
    }
  });

  socket.on('messages:read', async (rawPayload: unknown, ack?: SocketAck<unknown>) => {
    try {
      const payload = z
        .object({
          message_conversation_id: z.string().trim().min(1).optional(),
          conversation_id: z.string().trim().min(1).optional(),
          reader_id: z.string().trim().min(1).optional(),
          readerId: z.string().trim().min(1).optional(),
        })
        .transform((data) => ({
          message_conversation_id: (data.message_conversation_id || data.conversation_id || '').trim(),
          reader_id: (data.reader_id || data.readerId || '').trim(),
        }))
        .refine((data) => Boolean(data.message_conversation_id), {
          message: 'message_conversation_id is required',
        })
        .parse(rawPayload);

      const options: {
        conversationIdOrKey: string;
        actorAliases: string[];
        readerId?: string;
      } = {
        conversationIdOrKey: payload.message_conversation_id,
        actorAliases: identities,
      };

      if (payload.reader_id) {
        options.readerId = payload.reader_id;
      }

      const result = await messagesService.markConversationRead(options);

      emitMessagesRead(result);

      ack?.({
        ok: true,
        data: result,
      });
    } catch (error) {
      ack?.({
        ok: false,
        error: {
          message: toErrorMessage(error),
        },
      });
    }
  });

  socket.on('messages:typing', async (rawPayload: unknown, ack?: SocketAck<unknown>) => {
    try {
      const payload = typingPayloadSchema.parse(rawPayload);
      const senderId = formatIdentity(payload.message_sender_id);
      const receiverId = formatIdentity(payload.message_receiver_id);

      if (!identities.includes(senderId)) {
        throw new Error('message_sender_id must match your authenticated identity.');
      }

      emitToParticipants([receiverId], 'messages:typing', {
        message_conversation_id: payload.message_conversation_id,
        conversation_id: payload.message_conversation_id,
        message_sender_id: senderId,
        sender_id: senderId,
        senderId: senderId,
        message_receiver_id: receiverId,
        receiver_id: receiverId,
        receiverId: receiverId,
        is_typing: payload.is_typing,
        isTyping: payload.is_typing,
        updated_at: new Date().toISOString(),
      });

      ack?.({
        ok: true,
        data: {
          sent: true,
        },
      });
    } catch (error) {
      ack?.({
        ok: false,
        error: {
          message: toErrorMessage(error),
        },
      });
    }
  });

  socket.on('messages:presence:check', async (rawPayload: unknown, ack?: SocketAck<unknown>) => {
    try {
      const payload = presenceCheckPayloadSchema.parse(rawPayload);
      const participant_ids = uniqueIdentifiers(payload.participantIds);
      const onlineIds = participant_ids.filter((participantId) => isParticipantOnline(participantId));

      socket.emit('messages:presence:snapshot', {
        onlineIds,
        online_ids: onlineIds,
        updatedAt: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      ack?.({
        ok: true,
        data: {
          onlineIds,
          online_ids: onlineIds,
        },
      });
    } catch (error) {
      ack?.({
        ok: false,
        error: {
          message: toErrorMessage(error),
        },
      });
    }
  });

  socket.on('disconnect', () => {
    const ids = socketIdentitiesMap.get(socket.id) ?? [];

    for (const participantId of ids) {
      removeSocketPresence(participantId, socket.id);
    }

    socketIdentitiesMap.delete(socket.id);
  });
}

export function emitMessagesNew(payload: {
  participantIds: string[];
  conversation: Record<string, unknown>;
  message: Record<string, unknown>;
}): void {
  emitToParticipants(payload.participantIds, 'messages:new', {
    conversation: payload.conversation,
    message: payload.message,
  });
}

export function emitMessagesRead(payload: {
  participantIds: string[];
  conversationId: string;
  readerId: string;
  updatedCount: number;
  updatedAt: string;
}): void {
  emitToParticipants(payload.participantIds, 'messages:read', {
    message_conversation_id: payload.conversationId,
    conversation_id: payload.conversationId,
    reader_id: payload.readerId,
    readerId: payload.readerId,
    updated_count: payload.updatedCount,
    updatedCount: payload.updatedCount,
    updated_at: payload.updatedAt,
    updatedAt: payload.updatedAt,
  });
}

export function emitOrderStatusUpdated(payload: {
  buyer_id: string;
  order_id: string;
  order_number?: string;
  status: string;
  shipping_status?: string;
  payment_status?: string;
  delivery_id?: string | null;
  agent_name?: string | null;
  delivery_otp?: string | null;
  message?: string | null;
  updated_at?: string;
}): void {
  emitToParticipants([payload.buyer_id], 'order:status_updated', {
    ...payload,
    updated_at: payload.updated_at || new Date().toISOString(),
  });
}

export function emitBookingStatusUpdated(payload: {
  buyer_id: string;
  booking_id: string;
  status: string;
  completion_status?: string;
  payment_status?: string;
  executor_id?: string | null;
  executor_name?: string | null;
  workflow_step?: string | null;
  service_otp?: string | null;
  message?: string | null;
  updated_at?: string;
}): void {
  emitToParticipants([payload.buyer_id], 'booking:status_updated', {
    ...payload,
    updated_at: payload.updated_at || new Date().toISOString(),
  });
}

export function emitNotificationNew(
  notification: Record<string, unknown> & { notification_recipient_id: string },
): void {
  emitToParticipants([notification.notification_recipient_id], 'notifications:new', {
    notification,
    created_at: notification.notification_created_at || new Date().toISOString(),
  });
}

export function initializeMessagesSocket(httpServer: HttpServer): Server {
  if (ioInstance) {
    return ioInstance;
  }

  const defaultAllowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:3003',
    'http://localhost:3004',
    'https://openedtrade.com',
    'https://www.openedtrade.com',
    'https://openedtrade.in',
    'https://www.openedtrade.in',
    'https://openedtrade.vercel.app',
    'https://open-trade-web2.vercel.app',
    'https://*.vercel.app',
  ];
  const socketOrigins = [...new Set([...defaultAllowedOrigins, ...env.corsOrigins])];

  const socketCorsConfig = {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || isOriginAllowed(origin, socketOrigins)) {
        return callback(null, true);
      }
      try {
        const parsedOrigin = new URL(origin);
        if (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1') {
          return callback(null, true);
        }
      } catch {
        // ignore malformed origin
      }
      return callback(new Error('CORS not allowed'));
    },
    credentials: true,
  };

  ioInstance = new Server(httpServer, {
    path: env.socketPath,
    cors: socketCorsConfig,
  });

  const redisClient = cacheService.getRedisClient();
  if (redisClient && cacheService.isRedisReady()) {
    try {
      const pubClient = redisClient.duplicate();
      const subClient = redisClient.duplicate();
      ioInstance.adapter(createAdapter(pubClient, subClient));
      logger.info('[Socket] Configured Redis adapter for Socket.IO.');
    } catch (err) {
      logger.warn({ err: err instanceof Error ? err.message : String(err) }, '[Socket] Redis adapter init skipped, using in-memory adapter.');
    }
  }

  ioInstance.use((socket, next) => {
    try {
      const identities = authenticateSocket(socket);
      (socket as AuthenticatedSocket).data.identityIds = identities;
      next();
    } catch (error) {
      next(new Error(toErrorMessage(error)));
    }
  });

  ioInstance.on('connection', (socket) => {
    const castSocket = socket as AuthenticatedSocket;

    logger.info(
      {
        socketId: castSocket.id,
        identityIds: castSocket.data.identityIds,
      },
      'Messages socket connected',
    );

    handleConnection(castSocket);
  });

  return ioInstance;
}

export function getMessagesSocket(): Server | null {
  return ioInstance;
}
