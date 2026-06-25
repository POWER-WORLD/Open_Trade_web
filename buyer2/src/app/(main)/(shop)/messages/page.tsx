"use client";

import { useSearchParams } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';

import { AccountPageShell } from '@/components/account/AccountPageShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ResponseAlert } from '@/components/ui/ResponseAlert';
import { useAuthContext } from '@/contexts/AuthContext';
import { uploadFileDirectToCloudinary } from '@/services/cloudinaryUpload';
import { communicationService } from '@/services/communicationService';
import {
  connectSocket,
  disconnectSocket,
  emitWithAck,
  isSocketConnected,
} from '@/services/socketClient';

type LooseObject = Record<string, unknown>;

type ConversationSummary = {
  id: string;
  participants: string[];
  participantsKey: string;
  counterpartId: string;
  counterpartProfile: {
    displayName?: string;
    avatar?: string;
    role?: string;
    statusText?: string;
  };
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
};

type MessageItem = {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  clientMessageId: string | null;
  messageText: string;
  messageType: string;
  media: {
    url?: string;
    mimeType?: string;
    originalName?: string;
    resourceType?: string;
    size?: number;
  } | null;
  context: {
    entityType?: string;
    entityId?: string;
    title?: string;
    subtitle?: string;
    imageUrl?: string;
    url?: string;
  } | null;
  isRead: boolean;
  deliveryStatus: string;
  deliveredAt: string | null;
  seenAt: string | null;
  createdAt: string;
  updatedAt: string;
  temp?: boolean;
};

type UploadMedia = {
  url: string;
  publicId?: string;
  mimeType?: string;
  size?: number;
  originalName?: string;
  resourceType?: string;
};

type PendingContext = {
  entityType: string;
  entityId: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  url?: string;
};

const QUICK_REPLIES = [
  'Hello, thanks for reaching out. I am checking this for you now.',
  'Could you share your preferred delivery location so I can verify availability?',
  'I have created an inquiry ticket for your request and will update you shortly.',
  'We can proceed today. Please confirm your preferred time slot.',
];

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg', '.avif'];

function normalizeIdentity(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toUpperCase();
}

function buildParticipantsKey(left: string, right: string): string {
  return [normalizeIdentity(left), normalizeIdentity(right)].sort().join('::');
}

function buildConversationName(conversation: ConversationSummary): string {
  return (
    conversation.counterpartProfile?.displayName ||
    conversation.counterpartProfile?.role ||
    conversation.counterpartId ||
    'Conversation'
  );
}

function sortConversations(items: ConversationSummary[]): ConversationSummary[] {
  return [...items].sort((left, right) => {
    if (left.preferences?.pinned !== right.preferences?.pinned) {
      return left.preferences?.pinned ? -1 : 1;
    }

    return new Date(right.lastMessageAt).getTime() - new Date(left.lastMessageAt).getTime();
  });
}

function dedupeMessages(items: MessageItem[]): MessageItem[] {
  const seen = new Set<string>();
  const deduped: MessageItem[] = [];

  for (const item of items) {
    const key = item.id || item.clientMessageId || `${item.senderId}-${item.createdAt}`;

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    deduped.push(item);
  }

  return deduped;
}

function isLikelyImageUrl(value: string): boolean {
  const trimmed = value.trim();

  if (!trimmed) {
    return false;
  }

  try {
    const parsedUrl = new URL(trimmed);
    const lowerPath = parsedUrl.pathname.toLowerCase();

    if (IMAGE_EXTENSIONS.some((extension) => lowerPath.endsWith(extension))) {
      return true;
    }

    // Cloudinary images can be delivered without file extension in the URL path.
    if (lowerPath.includes('/image/upload/')) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

function getMessageImageUrl(message: MessageItem): string | null {
  if (message.media?.url) {
    const isImageMedia =
      message.messageType === 'image' ||
      String(message.media.mimeType || '').toLowerCase().startsWith('image/') ||
      String(message.media.resourceType || '').toLowerCase() === 'image';

    if (isImageMedia) {
      return message.media.url;
    }
  }

  const trimmedText = message.messageText.trim();

  if (isLikelyImageUrl(trimmedText)) {
    return trimmedText;
  }

  return null;
}

function toMessageItem(raw: LooseObject): MessageItem {
  return {
    id: String(raw?.id || ''),
    conversationId: String(raw?.conversationId || ''),
    senderId: normalizeIdentity(raw?.senderId),
    receiverId: normalizeIdentity(raw?.receiverId),
    clientMessageId: raw?.clientMessageId ? String(raw.clientMessageId) : null,
    messageText: String(raw?.messageText || ''),
    messageType: String(raw?.messageType || 'text'),
    media: raw?.media || null,
    context: raw?.context || null,
    isRead: Boolean(raw?.isRead),
    deliveryStatus: String(raw?.deliveryStatus || 'sent'),
    deliveredAt: raw?.deliveredAt ? String(raw.deliveredAt) : null,
    seenAt: raw?.seenAt ? String(raw.seenAt) : null,
    createdAt: String(raw?.createdAt || new Date().toISOString()),
    updatedAt: String(raw?.updatedAt || new Date().toISOString()),
  };
}

function toConversationSummary(raw: LooseObject): ConversationSummary {
  const preferences = (raw?.preferences ?? {}) as LooseObject;

  return {
    id: String(raw?.id || ''),
    participants: Array.isArray(raw?.participants)
      ? raw.participants.map((participant: unknown) => normalizeIdentity(participant))
      : [],
    participantsKey: String(raw?.participantsKey || ''),
    counterpartId: normalizeIdentity(raw?.counterpartId),
    counterpartProfile: raw?.counterpartProfile || {},
    preferences: {
      pinned: Boolean(preferences.pinned),
      muted: Boolean(preferences.muted),
      archived: Boolean(preferences.archived),
      lastReadAt: preferences.lastReadAt ? String(preferences.lastReadAt) : null,
    },
    lastMessage: String(raw?.lastMessage || ''),
    lastMessageType: String(raw?.lastMessageType || 'text'),
    lastMessageSenderId: normalizeIdentity(raw?.lastMessageSenderId),
    lastMessageAt: String(raw?.lastMessageAt || new Date().toISOString()),
    unreadCount: Number(raw?.unreadCount || 0),
  };
}

export default function MessagesPage() {
  const searchParams = useSearchParams();
  const params = searchParams ?? new URLSearchParams();
  const { token, loading, actorIds } = useAuthContext();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState('');
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [draftMessage, setDraftMessage] = useState('');
  const [attachedMedia, setAttachedMedia] = useState<UploadMedia | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [conversationSearch, setConversationSearch] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unread' | 'archived'>('all');
  const [typingByConversation, setTypingByConversation] = useState<Record<string, { senderId: string }>>({});
  const [onlineMap, setOnlineMap] = useState<Record<string, boolean>>({});
  const [socketReady, setSocketReady] = useState(false);
  const [mobilePane, setMobilePane] = useState<'list' | 'chat'>('list');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const typingTimeoutsRef = useRef<Record<string, number>>({});
  const localTypingStopRef = useRef<number | null>(null);
  const contextRef = useRef<PendingContext | null>(null);
  const conversationsRef = useRef<ConversationSummary[]>([]);
  const activeConversationIdRef = useRef('');
  const primaryActorIdRef = useRef('');
  const mergeConversationRef = useRef<((incomingRaw: LooseObject, incomingMessage?: MessageItem) => void) | null>(null);
  const markActiveConversationReadRef = useRef<((conversationId: string) => Promise<void>) | null>(null);
  const silentSyncRef = useRef<(() => Promise<void>) | null>(null);

  const directReceiverId = normalizeIdentity(params.get('receiverId'));
  const requestedConversationId = String(params.get('conversationId') || '');

  const pendingContext = useMemo<PendingContext | null>(() => {
    const entityType = String(params.get('contextType') || '').trim();
    const entityId = String(params.get('contextId') || '').trim();

    if (!entityType || !entityId) {
      return null;
    }

    return {
      entityType,
      entityId,
      title: String(params.get('contextTitle') || '').trim() || undefined,
      subtitle: String(params.get('contextSubtitle') || '').trim() || undefined,
      imageUrl: String(params.get('contextImage') || '').trim() || undefined,
      url: String(params.get('contextUrl') || '').trim() || undefined,
    };
  }, [params]);

  const primaryActorId = actorIds[0] || '';

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId) || null,
    [conversations, activeConversationId],
  );

  const filteredConversations = useMemo(() => {
    if (!conversationSearch.trim()) {
      return conversations;
    }

    const query = conversationSearch.trim().toLowerCase();

    return conversations.filter((conversation) => {
      const label = buildConversationName(conversation).toLowerCase();
      return label.includes(query) || conversation.lastMessage.toLowerCase().includes(query);
    });
  }, [conversations, conversationSearch]);

  const counterpartId = activeConversation?.counterpartId || directReceiverId;

  const resetRemoteTyping = useCallback((conversationId: string) => {
    setTypingByConversation((previous) => {
      if (!previous[conversationId]) {
        return previous;
      }

      const next = { ...previous };
      delete next[conversationId];
      return next;
    });
  }, []);

  const markActiveConversationRead = useCallback(
    async (conversationId: string) => {
      if (!conversationId || !token) {
        return;
      }

      const socketRead = socketReady
        ? await emitWithAck('messages:read', {
            conversationId,
            readerId: primaryActorId,
          })
        : { ok: false };

      if (!socketRead?.ok) {
        await communicationService.markConversationRead(conversationId);
      }

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                unreadCount: 0,
              }
            : conversation,
        ),
      );

      setMessages((previous) =>
        previous.map((message) =>
          actorIds.includes(normalizeIdentity(message.receiverId))
            ? {
                ...message,
                isRead: true,
                deliveryStatus: 'seen',
                seenAt: message.seenAt || new Date().toISOString(),
              }
            : message,
        ),
      );
    },
    [token, socketReady, primaryActorId, actorIds],
  );

  const mergeConversation = useCallback((incomingRaw: LooseObject, incomingMessage?: MessageItem) => {
    const incoming = toConversationSummary(incomingRaw);

    setConversations((previous) => {
      const index = previous.findIndex(
        (conversation) =>
          conversation.id === incoming.id || conversation.participantsKey === incoming.participantsKey,
      );

      const next = [...previous];

      if (index >= 0) {
        const current = next[index];
        const unreadIncrement =
          incomingMessage &&
          actorIds.includes(normalizeIdentity(incomingMessage.receiverId)) &&
          activeConversationId !== incoming.id
            ? 1
            : 0;

        next[index] = {
          ...current,
          ...incoming,
          unreadCount:
            activeConversationId === incoming.id
              ? 0
              : Math.max(incoming.unreadCount, (current.unreadCount || 0) + unreadIncrement),
        };
      } else {
        const unreadCount =
          incomingMessage &&
          actorIds.includes(normalizeIdentity(incomingMessage.receiverId)) &&
          activeConversationId !== incoming.id
            ? Math.max(1, incoming.unreadCount)
            : incoming.unreadCount;

        next.unshift({
          ...incoming,
          unreadCount,
        });
      }

      return sortConversations(next);
    });
  }, [activeConversationId, actorIds]);

  const loadMessages = useCallback(
    async (conversationId: string, pageNumber: number, append = false, silent = false) => {
      if (!conversationId || !token) {
        return;
      }

      if (!silent) {
        setIsLoadingMessages(true);
      }

      try {
        const response = await communicationService.getMessages(conversationId, {
          page: pageNumber,
          limit: 30,
          q: messageSearch || undefined,
        });

        const payload = response?.data;
        const incoming = Array.isArray(payload?.messages)
          ? payload.messages.map((item: unknown) => toMessageItem(item as LooseObject))
          : [];

        setMessages((previous) =>
          append ? dedupeMessages([...incoming, ...previous]) : dedupeMessages(incoming),
        );

        if (payload?.conversation) {
          mergeConversation(payload.conversation);
        }

        setHasMore(Boolean(payload?.hasMore));
        setPage(pageNumber);
      } catch (requestError) {
        if (!silent) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load messages.');
        }
      } finally {
        if (!silent) {
          setIsLoadingMessages(false);
        }
      }
    },
    [token, messageSearch, mergeConversation],
  );

  const loadConversations = useCallback(
    async (silent = false) => {
      if (!token || !primaryActorId) {
        return;
      }

      if (!silent) {
        setIsLoadingConversations(true);
      }

      try {
        const response = await communicationService.getConversations(primaryActorId, {
          search: conversationSearch || undefined,
          unreadOnly: filterMode === 'unread' ? true : undefined,
          archived: filterMode === 'archived' ? true : undefined,
        });

        const payload = response?.data;
        const incoming = Array.isArray(payload?.items)
          ? payload.items.map((item: unknown) => toConversationSummary(item as LooseObject))
          : [];

        let nextConversations = sortConversations(incoming);

        if (directReceiverId) {
          const pairKey = buildParticipantsKey(primaryActorId, directReceiverId);
          const exists = nextConversations.some(
            (conversation) =>
              conversation.counterpartId === directReceiverId || conversation.participantsKey === pairKey,
          );

          if (!exists) {
            nextConversations = sortConversations([
              {
                id: pairKey,
                participants: [primaryActorId, directReceiverId],
                participantsKey: pairKey,
                counterpartId: directReceiverId,
                counterpartProfile: {
                  displayName: directReceiverId,
                },
                preferences: {
                  pinned: false,
                  muted: false,
                  archived: false,
                  lastReadAt: null,
                },
                lastMessage: pendingContext?.title ? `Context: ${pendingContext.title}` : 'Start a new conversation',
                lastMessageType: 'system',
                lastMessageSenderId: '',
                lastMessageAt: new Date().toISOString(),
                unreadCount: 0,
              },
              ...nextConversations,
            ]);
          }
        }

        setConversations(nextConversations);

        if (nextConversations.length > 0) {
          const preferredId = requestedConversationId || activeConversationId || nextConversations[0].id;
          const resolved = nextConversations.find(
            (conversation) => conversation.id === preferredId || conversation.participantsKey === preferredId,
          );
          const nextId = resolved?.id || nextConversations[0].id;

          if (nextId !== activeConversationId) {
            setActiveConversationId(nextId);
          }
        }
      } catch (requestError) {
        if (!silent) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load conversations.');
        }
      } finally {
        if (!silent) {
          setIsLoadingConversations(false);
        }
      }
    },
    [
      token,
      primaryActorId,
      conversationSearch,
      filterMode,
      directReceiverId,
      pendingContext,
      requestedConversationId,
      activeConversationId,
    ],
  );

  const silentSync = useCallback(async () => {
    if (!token || loading) {
      return;
    }

    await loadConversations(true);

    if (activeConversationId) {
      await loadMessages(activeConversationId, 1, false, true);
      await markActiveConversationRead(activeConversationId);
    }
  }, [token, loading, loadConversations, activeConversationId, loadMessages, markActiveConversationRead]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  useEffect(() => {
    primaryActorIdRef.current = primaryActorId;
  }, [primaryActorId]);

  useEffect(() => {
    mergeConversationRef.current = mergeConversation;
  }, [mergeConversation]);

  useEffect(() => {
    markActiveConversationReadRef.current = markActiveConversationRead;
  }, [markActiveConversationRead]);

  useEffect(() => {
    silentSyncRef.current = silentSync;
  }, [silentSync]);

  useEffect(() => {
    contextRef.current = pendingContext;
  }, [pendingContext]);

  useEffect(() => {
    if (loading || !token || !primaryActorId) {
      return;
    }

    void loadConversations(false);
  }, [loading, token, primaryActorId, loadConversations]);

  useEffect(() => {
    if (!activeConversationId || !token) {
      return;
    }

    void loadMessages(activeConversationId, 1);
    void markActiveConversationRead(activeConversationId);
  }, [activeConversationId, token, loadMessages, markActiveConversationRead]);

  useEffect(() => {
    if (!token || loading) {
      return;
    }

    const socket = connectSocket(token);

    if (!socket) {
      return;
    }

    const handleConnect = () => {
      setSocketReady(true);
      const runSilentSync = silentSyncRef.current;
      if (runSilentSync) {
        void runSilentSync();
      }

      const ids = conversationsRef.current.map((conversation) => conversation.counterpartId).filter(Boolean);

      if (ids.length > 0) {
        void emitWithAck('messages:presence:check', {
          participantIds: ids,
        });
      }
    };

    const handleDisconnect = () => {
      setSocketReady(false);
    };

    const handleIncomingMessage = (payload: LooseObject) => {
      if (!payload?.message || !payload?.conversation) {
        return;
      }

      const incomingMessage = toMessageItem(payload.message as LooseObject);
      const merge = mergeConversationRef.current;
      if (merge) {
        merge(payload.conversation as LooseObject, incomingMessage);
      }

      const currentActiveConversationId = activeConversationIdRef.current;

      if (incomingMessage.conversationId === currentActiveConversationId) {
        setMessages((previous) => dedupeMessages([...previous, incomingMessage]));

        const markRead = markActiveConversationReadRef.current;
        if (markRead) {
          void markRead(currentActiveConversationId);
        }
      }
    };

    const handleReadReceipt = (payload: LooseObject) => {
      if (!payload?.conversationId) {
        return;
      }

      const currentActiveConversationId = activeConversationIdRef.current;
      const currentPrimaryActorId = primaryActorIdRef.current;

      if (payload.conversationId === currentActiveConversationId) {
        setMessages((previous) =>
          previous.map((message) => {
            if (normalizeIdentity(message.senderId) !== normalizeIdentity(currentPrimaryActorId)) {
              return message;
            }

            return {
              ...message,
              deliveryStatus: 'seen',
              isRead: true,
              seenAt: String(payload.updatedAt || message.seenAt || new Date().toISOString()),
            };
          }),
        );
      }

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === payload.conversationId
            ? {
                ...conversation,
                unreadCount: 0,
              }
            : conversation,
        ),
      );
    };

    const handleTyping = (payload: LooseObject) => {
      if (!payload?.conversationId || !payload?.senderId) {
        return;
      }

      const conversationId = String(payload.conversationId);

      if (!payload.isTyping) {
        resetRemoteTyping(conversationId);
        return;
      }

      setTypingByConversation((previous) => ({
        ...previous,
        [conversationId]: {
          senderId: normalizeIdentity(payload.senderId),
        },
      }));

      const existingTimeout = typingTimeoutsRef.current[conversationId];
      if (existingTimeout) {
        window.clearTimeout(existingTimeout);
      }

      typingTimeoutsRef.current[conversationId] = window.setTimeout(() => {
        resetRemoteTyping(conversationId);
      }, 3500);
    };

    const handlePresence = (payload: LooseObject) => {
      if (!payload?.participantId) {
        return;
      }

      const participantId = normalizeIdentity(payload.participantId);

      setOnlineMap((previous) => ({
        ...previous,
        [participantId]: Boolean(payload.online),
      }));
    };

    const handlePresenceSnapshot = (payload: LooseObject) => {
      const ids = Array.isArray(payload?.onlineIds)
        ? payload.onlineIds.map((id: unknown) => normalizeIdentity(id))
        : [];

      setOnlineMap((previous) => {
        const next = { ...previous };

        Object.keys(next).forEach((key) => {
          next[key] = ids.includes(key);
        });

        ids.forEach((id) => {
          next[id] = true;
        });

        return next;
      });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('messages:new', handleIncomingMessage);
    socket.on('messages:read', handleReadReceipt);
    socket.on('messages:typing', handleTyping);
    socket.on('messages:presence', handlePresence);
    socket.on('messages:presence:snapshot', handlePresenceSnapshot);

    setSocketReady(socket.connected);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('messages:new', handleIncomingMessage);
      socket.off('messages:read', handleReadReceipt);
      socket.off('messages:typing', handleTyping);
      socket.off('messages:presence', handlePresence);
      socket.off('messages:presence:snapshot', handlePresenceSnapshot);
      disconnectSocket();
    };
  }, [
    token,
    loading,
    resetRemoteTyping,
  ]);

  useEffect(() => {
    const onFocus = () => {
      void silentSync();
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void silentSync();
      }
    };

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void silentSync();
      }
    }, 9000);

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [silentSync]);

  const emitTypingChange = useCallback(
    (isTyping: boolean) => {
      if (!activeConversationId || !primaryActorId || !counterpartId || !isSocketConnected()) {
        return;
      }

      void emitWithAck('messages:typing', {
        conversationId: activeConversationId,
        senderId: primaryActorId,
        receiverId: counterpartId,
        isTyping,
      });
    },
    [activeConversationId, primaryActorId, counterpartId],
  );

  const handleDraftInput = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const value = event.target.value;
    setDraftMessage(value);

    if (!value.trim()) {
      emitTypingChange(false);
      if (localTypingStopRef.current) {
        window.clearTimeout(localTypingStopRef.current);
      }
      return;
    }

    emitTypingChange(true);

    if (localTypingStopRef.current) {
      window.clearTimeout(localTypingStopRef.current);
    }

    localTypingStopRef.current = window.setTimeout(() => {
      emitTypingChange(false);
    }, 1200);
  };

  const uploadAttachment = async (file: File) => {
    const resourceType = file.type.startsWith('image/') ? 'image' : 'raw';

    const uploaded = await uploadFileDirectToCloudinary({
      file,
      folder: 'openedtrade/messages',
      resourceType,
      onProgress: setUploadProgress,
    });

    setAttachedMedia({
      url: uploaded.secureUrl,
      publicId: uploaded.publicId,
      mimeType: file.type,
      size: uploaded.bytes ?? file.size,
      originalName: file.name,
      resourceType: resourceType === 'image' ? 'image' : 'file',
    });
  };

  const handleAttachmentSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setError('');
    setIsUploading(true);
    setUploadProgress(0);

    try {
      await uploadAttachment(file);
      setSuccess('Attachment uploaded.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Attachment upload failed.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      event.target.value = '';
    }
  };

  const handleSendMessage = useCallback(async () => {
    if (!primaryActorId || !counterpartId || !activeConversationId) {
      setError('Choose a conversation first.');
      return;
    }

    const trimmed = draftMessage.trim();

    if (!trimmed && !attachedMedia) {
      return;
    }

    setError('');
    setIsSending(true);

    const clientMessageId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const optimisticMessage: MessageItem = {
      id: clientMessageId,
      conversationId: activeConversationId,
      senderId: primaryActorId,
      receiverId: counterpartId,
      clientMessageId,
      messageText: trimmed,
      messageType: attachedMedia
        ? attachedMedia.mimeType?.startsWith('image/')
          ? 'image'
          : 'file'
        : 'text',
      media: attachedMedia,
      context: contextRef.current,
      isRead: false,
      deliveryStatus: 'sent',
      deliveredAt: null,
      seenAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      temp: true,
    };

    setMessages((previous) => dedupeMessages([...previous, optimisticMessage]));
    setDraftMessage('');
    setAttachedMedia(null);
    setUploadProgress(0);
    emitTypingChange(false);

    try {
      const payload = {
        senderId: primaryActorId,
        receiverId: counterpartId,
        messageText: trimmed,
        messageType: optimisticMessage.messageType,
        media: attachedMedia || undefined,
        context: contextRef.current || undefined,
        clientMessageId,
      };

      let serverResult: LooseObject | null = null;

      if (socketReady) {
        const socketResponse = (await emitWithAck('messages:send', payload)) as {
          ok?: boolean;
          data?: unknown;
        };
        if (socketResponse?.ok) {
          serverResult = (socketResponse.data as LooseObject) || null;
        }
      }

      if (!serverResult) {
        const response = await communicationService.sendMessage(payload);
        serverResult = (response?.data as LooseObject) || null;
      }

      const serverMessage = toMessageItem((serverResult?.message as LooseObject) || {});

      setMessages((previous) =>
        dedupeMessages(
          previous.map((message) =>
            message.id === optimisticMessage.id || message.clientMessageId === optimisticMessage.clientMessageId
              ? serverMessage
              : message,
          ),
        ),
      );

      if (serverResult?.conversation) {
        mergeConversation(serverResult.conversation as LooseObject, serverMessage);
      }

      setSuccess('Message sent.');
      contextRef.current = null;
    } catch (requestError) {
      setMessages((previous) =>
        previous.map((message) =>
          message.id === optimisticMessage.id
            ? {
                ...message,
                deliveryStatus: 'failed',
              }
            : message,
        ),
      );

      setError(requestError instanceof Error ? requestError.message : 'Unable to send message.');
    } finally {
      setIsSending(false);
    }
  }, [
    primaryActorId,
    counterpartId,
    activeConversationId,
    draftMessage,
    attachedMedia,
    emitTypingChange,
    socketReady,
    mergeConversation,
  ]);

  const handleDraftKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey) {
      return;
    }

    event.preventDefault();
    void handleSendMessage();
  };

  const handlePreferenceUpdate = async (field: 'pinned' | 'muted' | 'archived', value: boolean) => {
    if (!activeConversation || !primaryActorId) {
      return;
    }

    try {
      await communicationService.updateConversationPreferences(activeConversation.id, {
        actorId: primaryActorId,
        [field]: value,
      });

      setConversations((previous) =>
        sortConversations(
          previous.map((conversation) =>
            conversation.id === activeConversation.id
              ? {
                  ...conversation,
                  preferences: {
                    ...conversation.preferences,
                    [field]: value,
                  },
                }
              : conversation,
          ),
        ),
      );

      setSuccess('Conversation preference updated.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to update preference.');
    }
  };

  const handleLoadOlder = async () => {
    if (!activeConversationId || !hasMore || isLoadingMessages) {
      return;
    }

    await loadMessages(activeConversationId, page + 1, true);
  };

  const typingIndicator = typingByConversation[activeConversationId];

  return (
    <RequireAuth>
      <AccountPageShell
        title="Messages"
        subtitle="Real-time conversation center with live delivery state, quick replies, attachment sharing, and resilient socket + HTTP fallback."
      >
        <ResponseAlert message={error} variant="error" />
        <ResponseAlert message={success} variant="success" />

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col lg:flex-row">
            <aside
              className={`w-full border-b border-slate-200 lg:w-[360px] lg:border-b-0 lg:border-r ${
                mobilePane === 'chat' ? 'hidden lg:block' : 'block'
              }`}
            >
              <div className="space-y-3 border-b border-slate-200 bg-slate-50 p-4">
                <div className="relative">
                  <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
                  <input
                    value={conversationSearch}
                    onChange={(event) => setConversationSearch(event.target.value)}
                    placeholder="Search conversations"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-3 text-sm text-slate-800 outline-none focus:border-primary"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {(['all', 'unread', 'archived'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setFilterMode(mode)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition ${
                        filterMode === mode
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[70vh] overflow-y-auto">
                {isLoadingConversations ? (
                  <div className="space-y-1">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="w-full border-b border-slate-100 px-4 py-3 bg-white animate-pulse flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="h-4 w-1/2 rounded bg-slate-200" />
                          <div className="h-3.5 w-3/4 rounded bg-slate-200" />
                          <div className="h-3 w-1/4 rounded bg-slate-200" />
                        </div>
                        <div className="h-3 w-10 rounded bg-slate-200 flex-shrink-0" />
                      </div>
                    ))}
                  </div>
                ) : filteredConversations.length === 0 ? (
                  <p className="p-4 text-sm text-slate-500">No conversations found.</p>
                ) : (
                  filteredConversations.map((conversation) => {
                    const isActive = conversation.id === activeConversationId;
                    const online = Boolean(onlineMap[conversation.counterpartId]);

                    return (
                      <button
                        key={conversation.id}
                        type="button"
                        onClick={() => {
                          setActiveConversationId(conversation.id);
                          setMobilePane('chat');
                        }}
                        className={`w-full border-b border-slate-100 px-4 py-3 text-left transition ${
                          isActive ? 'bg-amber-50' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="line-clamp-1 text-sm font-semibold text-slate-900">
                              {buildConversationName(conversation)}
                            </p>
                            <p className="line-clamp-1 text-xs text-slate-500">{conversation.lastMessage || 'No messages yet'}</p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {online ? 'Online' : 'Offline'}
                              {conversation.preferences?.muted ? ' • Muted' : ''}
                              {conversation.preferences?.pinned ? ' • Pinned' : ''}
                            </p>
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            {conversation.unreadCount > 0 ? (
                              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-white">
                                {conversation.unreadCount}
                              </span>
                            ) : null}
                            <span className="text-[10px] text-slate-400">
                              {new Date(conversation.lastMessageAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            <section className={`min-h-[70vh] flex-1 ${mobilePane === 'list' ? 'hidden lg:flex' : 'flex'} flex-col`}>
              {activeConversation ? (
                <>
                  <header className="border-b border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-600 lg:hidden"
                            onClick={() => setMobilePane('list')}
                          >
                            <i className="fa-solid fa-arrow-left text-xs" />
                          </button>
                          <h2 className="text-base font-semibold text-slate-900">
                            {buildConversationName(activeConversation)}
                          </h2>
                        </div>
                        <p className="text-xs text-slate-500">
                          {onlineMap[activeConversation.counterpartId] ? 'Online now' : 'Offline'}
                          {' • '}
                          Socket {socketReady ? 'connected' : 'disconnected'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handlePreferenceUpdate(
                              'pinned',
                              !Boolean(activeConversation.preferences?.pinned),
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          {activeConversation.preferences?.pinned ? 'Unpin' : 'Pin'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handlePreferenceUpdate(
                              'muted',
                              !Boolean(activeConversation.preferences?.muted),
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          {activeConversation.preferences?.muted ? 'Unmute' : 'Mute'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handlePreferenceUpdate(
                              'archived',
                              !Boolean(activeConversation.preferences?.archived),
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          {activeConversation.preferences?.archived ? 'Unarchive' : 'Archive'}
                        </button>
                      </div>
                    </div>
                  </header>

                  <div className="border-b border-slate-200 bg-slate-50 px-4 py-2">
                    <div className="relative">
                      <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
                      <input
                        value={messageSearch}
                        onChange={(event) => setMessageSearch(event.target.value)}
                        placeholder="Search messages in this conversation"
                        className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto bg-[radial-gradient(circle_at_top_right,_#fff7e6,_#ffffff_38%,_#f8fafc)] px-4 py-4">
                    {hasMore ? (
                      <button
                        type="button"
                        onClick={() => void handleLoadOlder()}
                        className="mx-auto mb-3 block rounded-full border border-slate-300 bg-white px-4 py-1 text-xs font-medium text-slate-700"
                      >
                        Load older messages
                      </button>
                    ) : null}

                    {isLoadingMessages && messages.length === 0 ? (
                      <div className="space-y-3 pr-1 animate-pulse">
                        {[1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className={`max-w-[70%] rounded-2xl px-3 py-2 space-y-1.5 ${
                              i % 2 === 0 ? 'ml-auto rounded-br-md bg-slate-100 border border-slate-200' : 'rounded-bl-md bg-slate-100 border border-slate-200'
                            }`}
                          >
                            <div className="h-4 w-48 rounded bg-slate-200" />
                            <div className="h-3 w-12 rounded bg-slate-200" />
                          </div>
                        ))}
                      </div>
                    ) : messages.length === 0 ? (
                      <p className="text-sm text-slate-500">No messages yet. Say hello to start.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {messages.map((message) => {
                          const mine = normalizeIdentity(message.senderId) === normalizeIdentity(primaryActorId);
                          const imageUrl = getMessageImageUrl(message);
                          const hideTextUrl =
                            Boolean(imageUrl) &&
                            message.messageText.trim().toLowerCase() === String(imageUrl).trim().toLowerCase();

                          return (
                            <article
                              key={message.id}
                              className={`max-w-[82%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                                mine
                                  ? 'ml-auto rounded-br-md bg-slate-900 text-white'
                                  : 'rounded-bl-md bg-white text-slate-800'
                              }`}
                            >
                              {message.context?.title ? (
                                <div className="mb-2 rounded-xl border border-white/30 bg-white/20 p-2 text-xs">
                                  <p className="font-semibold">{message.context.title}</p>
                                  {message.context.subtitle ? <p>{message.context.subtitle}</p> : null}
                                </div>
                              ) : null}

                              {imageUrl ? (
                                <a href={imageUrl} target="_blank" rel="noreferrer" className="mt-1 block overflow-hidden rounded-xl">
                                  <img
                                    src={imageUrl}
                                    alt={message.media?.originalName || 'Shared image'}
                                    className="max-h-64 w-auto max-w-full rounded-xl object-cover"
                                    loading="lazy"
                                  />
                                </a>
                              ) : null}

                              {message.messageText && !hideTextUrl ? (
                                <p className="whitespace-pre-wrap leading-relaxed">{message.messageText}</p>
                              ) : null}

                              {message.media?.url && !imageUrl ? (
                                <a
                                  href={message.media.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`mt-2 inline-flex items-center gap-1 text-xs ${
                                    mine ? 'text-slate-200 underline' : 'text-primary underline'
                                  }`}
                                >
                                  <i className="fa-solid fa-paperclip" />
                                  {message.media.originalName || 'Open attachment'}
                                </a>
                              ) : null}

                              <footer className={`mt-1 flex items-center gap-1 text-[11px] ${mine ? 'text-slate-300' : 'text-slate-400'}`}>
                                <span>
                                  {new Date(message.createdAt).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                                {mine ? (
                                  <span>
                                    • {message.deliveryStatus === 'seen' ? 'Seen' : message.deliveryStatus === 'delivered' ? 'Delivered' : message.deliveryStatus === 'failed' ? 'Failed' : 'Sent'}
                                  </span>
                                ) : null}
                              </footer>
                            </article>
                          );
                        })}
                      </div>
                    )}

                    {typingIndicator ? (
                      <p className="mt-3 text-xs text-slate-500">{typingIndicator.senderId} is typing...</p>
                    ) : null}
                  </div>

                  <div className="border-t border-slate-200 bg-white p-4">
                    <div className="mb-2 flex flex-wrap gap-2">
                      {QUICK_REPLIES.map((reply) => (
                        <button
                          key={reply}
                          type="button"
                          onClick={() => setDraftMessage((previous) => `${previous}${previous ? '\n' : ''}${reply}`)}
                          className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600"
                        >
                          {reply}
                        </button>
                      ))}
                    </div>

                    {attachedMedia ? (
                      <div className="mb-2 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                        <span className="line-clamp-1 text-slate-700">Attached: {attachedMedia.originalName || 'File'}</span>
                        <button
                          type="button"
                          onClick={() => setAttachedMedia(null)}
                          className="text-rose-600"
                        >
                          Remove
                        </button>
                      </div>
                    ) : null}

                    {isUploading ? (
                      <p className="mb-2 text-xs text-slate-500">Uploading {uploadProgress}%</p>
                    ) : null}

                    <div className="flex items-end gap-2">
                      <label className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-300 text-slate-600">
                        <i className="fa-solid fa-paperclip text-xs" />
                        <input type="file" className="hidden" onChange={handleAttachmentSelect} />
                      </label>

                      <textarea
                        rows={2}
                        value={draftMessage}
                        onChange={handleDraftInput}
                        onKeyDown={handleDraftKeyDown}
                        placeholder="Type your message. Press Enter to send, Shift+Enter for a newline."
                        className="min-h-10 flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none focus:border-primary"
                      />

                      <button
                        type="button"
                        onClick={() => void handleSendMessage()}
                        disabled={isSending || isUploading}
                        className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSending ? 'Sending...' : 'Send'}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="m-auto rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center text-sm text-slate-500">
                  Select a conversation to start messaging.
                </div>
              )}
            </section>
          </div>
        </div>
      </AccountPageShell>
    </RequireAuth>
  );
}
