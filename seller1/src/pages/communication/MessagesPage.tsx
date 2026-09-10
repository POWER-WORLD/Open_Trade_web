import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  ExternalLink,
  HelpCircle,
  ImagePlus,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  Package,
  Paperclip,
  RefreshCcw,
  SendHorizontal,
  Sparkles,
  Trash2,
  Wifi,
  WifiOff,
  X,
  Zap
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import { uploadFileDirectToCloudinary } from '@/services/cloudinaryUpload';
import {
  deleteConversation,
  getConversationMessages,
  getConversations,
  markConversationRead,
  sendConversationMessage
} from '@/services/communicationService';
import {
  connectMessagingSocket,
  disconnectMessagingSocket,
  emitWithAck,
  getMessagingSocket
} from '@/services/socketClient';

const formatDateTime = (value: any) => {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString([], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
};

interface PresenceResult {
  participantId?: string;
  online?: boolean;
}

interface CloudinaryResponse {
  secureUrl: string;
  publicId: string;
}

const isTempMessage = (value: any) => String(value || '').startsWith('temp-');

const SELLER_SMART_REPLIES = [
  'Yes, this item is available and ready for dispatch.',
  'We typically ship within 24 hours of order placement.',
  'Bulk pricing is available. How many units do you need?',
  'Feel free to place your order directly via the product card.'
];

const dedupeMessagesById = (items: any[] = []) => {
  const seen = new Set();
  const result = [];

  items.forEach((item) => {
    const id = String(item?.id || '');
    if (!id || seen.has(id)) {
      return;
    }

    seen.add(id);
    result.push(item);
  });

  return result;
};

const normalizeIdentity = (value: any) => String(value || '').trim().toUpperCase();

const buildParticipantsKey = (firstId: any, secondId: any) => {
  const participants = [normalizeIdentity(firstId), normalizeIdentity(secondId)]
    .filter(Boolean)
    .sort();

  if (participants.length !== 2 || participants[0] === participants[1]) {
    return '';
  }

  return `${participants[0]}::${participants[1]}`;
};

const getConversationKey = (conversation: any, actorId: any) => {
  const counterpartId = normalizeIdentity(conversation?.counterpart?.id);
  if (counterpartId) {
    return `counterpart::${counterpartId}`;
  }

  const participants = Array.isArray(conversation?.participants)
    ? conversation.participants.map((participant: string) => normalizeIdentity(participant)).filter(Boolean).sort()
    : [];

  if (participants.length === 2 && participants[0] !== participants[1]) {
    return `${participants[0]}::${participants[1]}`;
  }

  const normalizedConversationId = normalizeIdentity(conversation?.conversationId);
  if (normalizedConversationId.startsWith('PAIR:')) {
    const pairKey = normalizeIdentity(normalizedConversationId.slice(5));
    const pairParticipants = pairKey.split('::').map((participant: string) => normalizeIdentity(participant)).filter(Boolean).sort();

    if (pairParticipants.length === 2 && pairParticipants[0] !== pairParticipants[1]) {
      return `${pairParticipants[0]}::${pairParticipants[1]}`;
    }
  }

  return buildParticipantsKey(actorId, conversation?.counterpart?.id);
};

const getInitials = (value: any) => {
  const clean = String(value || '').trim();
  if (!clean) return 'NA';

  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
};

const TypingDots: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 ${className}`}>
    {[0, 1, 2].map((index) => (
      <span
        key={index}
        className="h-2 w-2 rounded-full bg-slate-400 animate-bounce"
        style={{ animationDelay: `${index * 0.15}s`, animationDuration: '0.9s' }}
      />
    ))}
  </div>
);

const MessagesPage: React.FC = () => {
  const location = useLocation();
  const { currentUser, token, loading: authLoading } = useAuth();
  const messageUserId = useMemo(() => currentUser?.user_id || '', [currentUser]);
  const actorId = useMemo(() => currentUser?.seller_id || currentUser?.user_id || '', [currentUser]);
  const actorIdentitySet = useMemo(
    () => new Set([currentUser?.user_id, currentUser?.seller_id, actorId].map((value) => normalizeIdentity(value)).filter(Boolean)),
    [actorId, currentUser]
  );

  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConversationId, setActiveConversationId] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [draftMessage, setDraftMessage] = useState('');
  const [directReceiverId, setDirectReceiverId] = useState('');
  const [attachedMedia, setAttachedMedia] = useState<any>(null);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const queryReceiverId = (searchParams.get('receiverId') as string) || '';
    const querySubject = (searchParams.get('subject') as string) || '';
    const queryInquiryId = ((searchParams.get('inquiryId') || searchParams.get('id')) as string) || '';
    const queryInquiryNumber = (searchParams.get('inquiryNumber') as string) || '';

    if (queryReceiverId) {
      setDirectReceiverId(queryReceiverId);
      setIsMobileChatOpen(true);
      const matched = conversations.find(
        (c) => normalizeIdentity(c?.counterpart?.id) === normalizeIdentity(queryReceiverId)
      );
      if (matched) {
        setActiveConversationId(matched.conversationId);
      }
    }

    if (queryInquiryId || querySubject) {
      const initialText = queryInquiryNumber
        ? `Re: Inquiry #${queryInquiryNumber} - ${querySubject}`
        : (querySubject ? `Re: Inquiry - ${querySubject}` : '');
      if (initialText) {
        setDraftMessage((prev) => (prev ? prev : initialText));
      }
    }
  }, [location.search, conversations]);

  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deletingConversationId, setDeletingConversationId] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [typingIndicatorByUser, setTypingIndicatorByUser] = useState<Record<string, boolean>>({});
  const [onlinePresenceByUser, setOnlinePresenceByUser] = useState<Record<string, boolean>>({});
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingStopTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const typingIndicatorTimeoutsRef = useRef<Record<string, NodeJS.Timeout>>({});
  const isTypingRef = useRef(false);
  const isBackgroundSyncingRef = useRef(false);

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.conversationId === activeConversationId) || null,
    [conversations, activeConversationId]
  );
  const activeConversationKey = useMemo(
    () => getConversationKey(activeConversation, actorId),
    [activeConversation, actorId]
  );

  const activeReceiverId = activeConversation?.counterpart?.id || directReceiverId.trim();
  const normalizedActiveCounterpartId = normalizeIdentity(activeConversation?.counterpart?.id);
  const activeConversationTyping = Boolean(
    normalizedActiveCounterpartId && typingIndicatorByUser[normalizedActiveCounterpartId]
  );
  const activeConversationPresenceOnline = Boolean(
    normalizedActiveCounterpartId && onlinePresenceByUser[normalizedActiveCounterpartId]
  );

  const setRemoteTypingIndicator = useCallback((participantId: string, isTyping: boolean) => {
    const normalizedId = normalizeIdentity(participantId);
    if (!normalizedId) {
      return;
    }

    const activeTimeout = typingIndicatorTimeoutsRef.current[normalizedId];
    if (activeTimeout) {
      clearTimeout(activeTimeout);
      delete typingIndicatorTimeoutsRef.current[normalizedId];
    }

    setTypingIndicatorByUser((previous) => ({
      ...previous,
      [normalizedId]: Boolean(isTyping)
    }));

    if (isTyping) {
      typingIndicatorTimeoutsRef.current[normalizedId] = setTimeout(() => {
        setTypingIndicatorByUser((previous) => ({
          ...previous,
          [normalizedId]: false
        }));
        delete typingIndicatorTimeoutsRef.current[normalizedId];
      }, 3500);
    }
  }, []);

  const sendTypingSignal = useCallback((isTyping: boolean) => {
    const receiverId = normalizeIdentity(activeReceiverId);
    const senderId = normalizeIdentity(actorId);
    if (!actorId || !receiverId) {
      return;
    }

    const pairConversationId = activeConversationId || `pair:${[senderId, receiverId].sort().join('::')}`;

    emitWithAck('messages:typing', {
      conversationId: pairConversationId,
      senderId,
      receiverId,
      isTyping
    }).catch(() => {
      // No-op. Typing indicator failures should not break chat flow.
    });
  }, [activeConversationId, activeReceiverId, actorId]);

  const loadConversations = useCallback(async ({ showLoading = true, showError = true } = {}) => {
    const requestedUserId = messageUserId || actorId;

    if (!token || !requestedUserId) {
      if (showLoading) {
        setIsLoadingConversations(false);
      }
      return {
        ok: false,
        selectedConversationId: '',
        didChangeSelection: false
      };
    }

    if (showLoading) {
      setIsLoadingConversations(true);
    }
    try {
      const response = await getConversations({ token, userId: requestedUserId });
      const rawConversations = Array.isArray(response?.conversations) ? response.conversations : [];
      const nextConversations: any[] = [];
      const seenCounterparts = new Set<string>();

      rawConversations.forEach((conv: any) => {
        const cId = normalizeIdentity(conv?.counterpart?.id);
        if (cId && seenCounterparts.has(cId)) {
          return;
        }
        if (cId) {
          seenCounterparts.add(cId);
        }
        nextConversations.push(conv);
      });

      let selectedConversationId = '';
      let didChangeSelection = false;

      setConversations(nextConversations);

      if (nextConversations.length === 0) {
        setActiveConversationId((previousId) => {
          didChangeSelection = Boolean(previousId);
          return '';
        });
        setMessages([]);
        return {
          ok: true,
          selectedConversationId: '',
          didChangeSelection
        };
      }

      setActiveConversationId((previousId) => {
        const stillExists = nextConversations.some((conversation) => conversation.conversationId === previousId);
        selectedConversationId = stillExists ? previousId : nextConversations[0].conversationId;
        didChangeSelection = selectedConversationId !== previousId;
        return selectedConversationId;
      });

      return {
        ok: true,
        selectedConversationId,
        didChangeSelection
      };
    } catch (error) {
      if (showError) {
        toast.error((error as Error).message || 'Failed to load conversations');
      }
      return {
        ok: false,
        selectedConversationId: '',
        didChangeSelection: false
      };
    } finally {
      if (showLoading) {
        setIsLoadingConversations(false);
      }
    }
  }, [actorId, messageUserId, token]);

  const loadMessages = useCallback(async (conversationId: string, { showLoading = true, showError = true, markRead = true } = {}) => {
    if (!token || !conversationId) {
      setMessages([]);
      return;
    }

    if (showLoading) {
      setIsLoadingMessages(true);
    }
    try {
      const response = await getConversationMessages({
        token,
        conversationId,
        page: 1,
        limit: 50
      });

      const nextMessages = Array.isArray(response?.messages) ? response.messages : [];
      setMessages(nextMessages);

      if (markRead) {
        try {
          await emitWithAck('messages:read', { conversationId });
        } catch {
          await markConversationRead({ token, conversationId });
        }
      }

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.conversationId === conversationId
            ? { ...conversation, unreadCount: 0 }
            : conversation
        )
      );
    } catch (error) {
      if (showError) {
        toast.error((error as Error).message || 'Failed to load messages');
      }
    } finally {
      if (showLoading) {
        setIsLoadingMessages(false);
      }
    }
  }, [token]);

  const runBackgroundSync = useCallback(async () => {
    const requestedUserId = messageUserId || actorId;
    if (authLoading || !token || !requestedUserId || isBackgroundSyncingRef.current) {
      return;
    }

    isBackgroundSyncingRef.current = true;
    try {
      const syncResult = await loadConversations({ showLoading: false, showError: false });
      if (!syncResult?.ok) {
        return;
      }

      const conversationIdToRefresh = activeConversationId || syncResult.selectedConversationId;
      if (conversationIdToRefresh) {
        await loadMessages(conversationIdToRefresh, {
          showLoading: false,
          showError: false,
          markRead: false
        });
      }
    } finally {
      isBackgroundSyncingRef.current = false;
    }
  }, [activeConversationId, actorId, authLoading, loadConversations, loadMessages, messageUserId, token]);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!token) {
      setConversations([]);
      setMessages([]);
      setActiveConversationId('');
      setIsLoadingConversations(false);
      return;
    }

    const initializeMessagesPage = async () => {
      const initialResult = await loadConversations();
      if (!initialResult?.ok) {
        return;
      }

      if (initialResult.selectedConversationId) {
        await loadMessages(initialResult.selectedConversationId);
      }
    };

    initializeMessagesPage();
  }, [authLoading, loadConversations, loadMessages, token]);

  const handleRefreshAllData = useCallback(async () => {
    if (isRefreshing) {
      return;
    }

    setIsRefreshing(true);
    try {
      const refreshResult = await loadConversations();
      if (!refreshResult?.ok) {
        return;
      }

      const selectedConversationId = refreshResult?.selectedConversationId || '';

      if (selectedConversationId) {
        await loadMessages(selectedConversationId);
      }

      toast.success('Messages refreshed');
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, loadConversations, loadMessages]);

  useEffect(() => {
    if (!activeConversationId) {
      return;
    }

    loadMessages(activeConversationId);
  }, [activeConversationId, loadMessages]);

  useEffect(() => {
    if (authLoading || !token) {
      return;
    }

    const handleFocusSync = () => {
      runBackgroundSync();
    };

    const handleVisibilitySync = () => {
      if (document.visibilityState === 'visible') {
        runBackgroundSync();
      }
    };

    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleVisibilitySync);

    const syncInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        runBackgroundSync();
      }
    }, 9000);

    return () => {
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleVisibilitySync);
      window.clearInterval(syncInterval);
    };
  }, [authLoading, runBackgroundSync, token]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  useEffect(() => () => {
    if (typingStopTimeoutRef.current) {
      clearTimeout(typingStopTimeoutRef.current);
    }

    Object.values(typingIndicatorTimeoutsRef.current).forEach((timeoutId) => {
      clearTimeout(timeoutId);
    });
    typingIndicatorTimeoutsRef.current = {};
  }, []);

  useEffect(() => {
    if (!token) {
      setIsSocketConnected(false);
      setOnlinePresenceByUser({});
      setTypingIndicatorByUser({});
      disconnectMessagingSocket();
      return;
    }

    const socket = connectMessagingSocket(token);
    if (!socket) return;

    const handleConnect = () => {
      setIsSocketConnected(true);
      runBackgroundSync();
    };
    const handleDisconnect = () => setIsSocketConnected(false);

    const handlePresenceSnapshot = (payload: any) => {
      const onlineIds = Array.isArray(payload?.onlineIds) ? payload.onlineIds : [];
      const nextPresence: Record<string, boolean> = {};
      onlineIds.forEach((id) => {
        const normalizedId = normalizeIdentity(id);
        if (normalizedId) {
          nextPresence[normalizedId] = true;
        }
      });
      setOnlinePresenceByUser(nextPresence);
    };

    const handlePresenceUpdate = (payload: any) => {
      const participantId = normalizeIdentity(payload?.participantId);
      if (!participantId) return;

      setOnlinePresenceByUser((previous) => ({
        ...previous,
        [participantId]: Boolean(payload?.online)
      }));
    };

    const handleTyping = (payload: any) => {
      const senderId = normalizeIdentity(payload?.senderId);
      if (!senderId || actorIdentitySet.has(senderId)) {
        return;
      }

      setRemoteTypingIndicator(senderId, Boolean(payload?.isTyping));
    };

    const handleReadReceipt = (payload: any) => {
      if (!payload?.conversationId || actorIdentitySet.has(normalizeIdentity(payload.readerId))) {
        return;
      }

      setMessages((previous) =>
        previous.map((message) =>
          actorIdentitySet.has(normalizeIdentity(message.senderId))
            ? { ...message, isRead: true }
            : message
        )
      );
    };

    const handleNewMessage = (payload: any) => {
      const incomingConversation = payload?.conversation;
      const incomingMessage = payload?.message;
      if (!incomingConversation || !incomingMessage) {
        return;
      }

      const incomingConversationKey = getConversationKey(incomingConversation, actorId);
      const isIncomingActive =
        incomingConversation.conversationId === activeConversationId ||
        (Boolean(activeConversationKey) && Boolean(incomingConversationKey) && activeConversationKey === incomingConversationKey);

      setConversations((previous) => {
        const remaining = previous.filter((conversation) => {
          if (conversation.conversationId === incomingConversation.conversationId) {
            return false;
          }

          if (!incomingConversationKey) {
            return true;
          }

          return getConversationKey(conversation, actorId) !== incomingConversationKey;
        });

        const existing = previous.find((conversation) => {
          if (conversation.conversationId === incomingConversation.conversationId) {
            return true;
          }

          if (!incomingConversationKey) {
            return false;
          }

          return getConversationKey(conversation, actorId) === incomingConversationKey;
        });

        const shouldIncrementUnread =
          actorIdentitySet.has(normalizeIdentity(incomingMessage.receiverId)) &&
          !isIncomingActive;

        const unreadCount = shouldIncrementUnread
          ? (Number(existing?.unreadCount || 0) + 1)
          : (isIncomingActive ? 0 : Number(existing?.unreadCount || 0));

        const mergedConversation = {
          ...existing,
          ...incomingConversation,
          unreadCount
        };

        return [mergedConversation, ...remaining];
      });

      if (isIncomingActive) {
        if (incomingConversation.conversationId && incomingConversation.conversationId !== activeConversationId) {
          setActiveConversationId(incomingConversation.conversationId);
        }

        setMessages((previous) => {
          const exists = previous.some((message) => message.id === incomingMessage.id);
          if (exists) {
            return previous;
          }

          const tempMessageIndex = previous.findIndex((message) =>
            isTempMessage(message.id) &&
            message.senderId === incomingMessage.senderId &&
            message.receiverId === incomingMessage.receiverId &&
            message.messageText === incomingMessage.messageText &&
            message.messageType === incomingMessage.messageType
          );

          if (tempMessageIndex >= 0) {
            const nextMessages = [...previous];
            nextMessages[tempMessageIndex] = incomingMessage;
            return dedupeMessagesById(nextMessages);
          }

          return dedupeMessagesById([...previous, incomingMessage]);
        });

        if (actorIdentitySet.has(normalizeIdentity(incomingMessage.receiverId))) {
          emitWithAck('messages:read', { conversationId: incomingConversation.conversationId }).catch(() => {
            markConversationRead({ token, conversationId: incomingConversation.conversationId }).catch(() => {
              // silent fallback failure
            });
          });
        }
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('messages:presence:snapshot', handlePresenceSnapshot);
    socket.on('messages:presence', handlePresenceUpdate);
    socket.on('messages:typing', handleTyping);
    socket.on('messages:read', handleReadReceipt);
    socket.on('messages:new', handleNewMessage);

    if (socket.connected) {
      setIsSocketConnected(true);
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('messages:presence:snapshot', handlePresenceSnapshot);
      socket.off('messages:presence', handlePresenceUpdate);
      socket.off('messages:typing', handleTyping);
      socket.off('messages:read', handleReadReceipt);
      socket.off('messages:new', handleNewMessage);
    };
  }, [actorId, activeConversationId, activeConversationKey, actorIdentitySet, runBackgroundSync, setRemoteTypingIndicator, token]);

  useEffect(() => {
    if (!isSocketConnected || !token || conversations.length === 0) {
      return;
    }

    const counterpartIds = Array.from(new Set(
      conversations
        .map((conversation) => normalizeIdentity(conversation?.counterpart?.id))
        .filter(Boolean)
    ));

    if (counterpartIds.length === 0) {
      return;
    }

    let isCancelled = false;

    Promise.allSettled(
      counterpartIds.map((participantId) =>
        emitWithAck('messages:presence:check', { participantId }).then((res) => {
          const result = res as PresenceResult; // Cast here
          return {
            participantId: normalizeIdentity(result?.participantId || participantId),
            online: Boolean(result?.online)
          };
        })
      )
    ).then((results) => {
      if (isCancelled) {
        return;
      }

      setOnlinePresenceByUser((previous) => {
        const nextPresence = { ...previous };

        results.forEach((result) => {
          if (result.status !== 'fulfilled') {
            return;
          }

          const participantId = normalizeIdentity(result.value?.participantId);
          if (!participantId) {
            return;
          }

          nextPresence[participantId] = Boolean(result.value?.online);
        });

        return nextPresence;
      });
    }).catch(() => {
      // Ignore presence check failures; live updates may still arrive via socket events.
    });

    return () => {
      isCancelled = true;
    };
  }, [conversations, isSocketConnected, token]);

  const handleStartNewChat = () => {
    setIsMobileChatOpen(true);
    setActiveConversationId('');
    setMessages([]);
    setDraftMessage('');
    setDirectReceiverId('');
    setAttachedMedia(null);
  };

  const handleConversationSelect = useCallback((conversationId: string) => {
    setDirectReceiverId('');
    setActiveConversationId(conversationId);
    setIsMobileChatOpen(true);

    if (conversationId === activeConversationId) {
      loadMessages(conversationId);
    }
  }, [activeConversationId, loadMessages]);

  const handleDeleteConversation = useCallback(async (conversation: any) => {
    const conversationId = conversation?.conversationId;
    if (!token || !conversationId) {
      return;
    }

    const counterpartLabel =
      conversation?.counterpart?.displayName ||
      conversation?.counterpart?.id ||
      'this participant';

    const shouldDelete = window.confirm(
      `Delete chat with ${counterpartLabel}? This will permanently remove all messages in this conversation.`
    );

    if (!shouldDelete) {
      return;
    }

    setDeletingConversationId(conversationId);
    try {
      await deleteConversation({ token, conversationId });

      const remainingConversations = conversations.filter(
        (item) => item.conversationId !== conversationId
      );

      setConversations(remainingConversations);

      if (activeConversationId === conversationId) {
        const nextConversationId = remainingConversations[0]?.conversationId || '';
        setActiveConversationId(nextConversationId);
        if (!nextConversationId) {
          setIsMobileChatOpen(false);
        }
        setMessages([]);
        setDraftMessage('');
        setAttachedMedia(null);
      }

      toast.success('Conversation deleted');
    } catch (error) {
      toast.error((error as Error).message || 'Failed to delete conversation');
    } finally {
      setDeletingConversationId('');
    }
  }, [activeConversationId, conversations, token]);

  const handleOpenAttachmentPicker = () => {
    fileInputRef.current?.click();
  };

  const handleAttachmentSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);

      const resourceType = file.type.startsWith('image/') ? 'image' : 'raw';
      const uploaded = await uploadFileDirectToCloudinary({
        file,
        folder: 'openedtrade/messages',
        resourceType,
        onProgress: setUploadProgress
      }) as CloudinaryResponse;

      setAttachedMedia({
        url: uploaded.secureUrl,
        publicId: uploaded.publicId,
        mimeType: file.type || '',
        size: file.size,
        originalName: file.name,
        resourceType: resourceType === 'image' ? 'image' : 'file'
      });
    } catch (error) {
      toast.error((error as Error).message || 'Failed to upload attachment');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  const handleSendMessage = async (event?: React.FormEvent) => {
    if (event) {
      event.preventDefault();
    }

    if (!token || !actorId) {
      return;
    }

    const cleanMessage = draftMessage.trim();
    let receiverId = activeReceiverId;

    const normalizedReceiverId = normalizeIdentity(receiverId);
    const existingConversationForReceiver = conversations.find(
      (conversation) => normalizeIdentity(conversation?.counterpart?.id) === normalizedReceiverId
    );

    if (!activeConversationId && existingConversationForReceiver?.conversationId) {
      receiverId = existingConversationForReceiver.counterpart?.id || receiverId;
      setActiveConversationId(existingConversationForReceiver.conversationId);
      setDirectReceiverId('');
    }

    if (!receiverId) {
      toast.error('Receiver ID is required to start a conversation');
      return;
    }

    if (!cleanMessage && !attachedMedia?.url) {
      return;
    }

    const hasMedia = Boolean(attachedMedia?.url);
    const derivedType = hasMedia
      ? (attachedMedia!.resourceType === 'image' ? 'image' : 'file')
      : 'text';

    const selfSenderId =
      activeConversation?.participants?.find((p: string) => actorIdentitySet.has(normalizeIdentity(p))) ||
      currentUser?.seller_id ||
      currentUser?.user_id ||
      actorId;

    const temporaryId = `temp-${Date.now()}`;
    const optimisticMessage = {
      id: temporaryId,
      conversationId: activeConversationId || 'pending',
      senderId: selfSenderId,
      receiverId,
      messageText: cleanMessage,
      messageType: derivedType,
      media: hasMedia ? attachedMedia : null,
      isRead: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setIsSending(true);
    setDraftMessage('');
    setAttachedMedia(null);
    setMessages((previous) => [...previous, optimisticMessage]);

    try {
      const payload = {
        senderId: selfSenderId,
        receiverId,
        messageText: cleanMessage,
        messageType: derivedType,
        ...(hasMedia ? { media: attachedMedia } : {}),
        senderProfile: {
          displayName: currentUser?.fullName || selfSenderId,
          role: 'seller'
        },
        receiverProfile: {
          displayName: activeConversation?.counterpart?.displayName || receiverId,
          role: 'customer'
        }
      };

      const socket = getMessagingSocket();
      const canUseSocket = Boolean(socket?.connected);

      let response = null;
      if (canUseSocket) {
        response = await emitWithAck('messages:send', payload);
      } else {
        response = await sendConversationMessage({ token, payload });
      }

      const conversation = response?.conversation;
      const messageItem = response?.messageItem;

      if (!conversation || !messageItem) {
        throw new Error('Invalid server response');
      }

      setMessages((previous) => {
        const hasServerMessage = previous.some((message) => message.id === messageItem.id);
        const nextMessages = hasServerMessage
          ? previous.filter((message) => message.id !== temporaryId)
          : previous.map((message) => (message.id === temporaryId ? messageItem : message));

        return dedupeMessagesById(nextMessages);
      });

      setConversations((previous) => {
        const withoutCurrent = previous.filter(
          (existingConversation) => existingConversation.conversationId !== conversation.conversationId
        );

        return [{ ...conversation, unreadCount: 0 }, ...withoutCurrent];
      });

      setActiveConversationId(conversation.conversationId);
      if (!activeConversation?.counterpart?.id) {
        setDirectReceiverId(receiverId);
      }

      if (isTypingRef.current) {
        isTypingRef.current = false;
        sendTypingSignal(false);
      }
    } catch (error) {
      setMessages((previous) => previous.filter((message) => message.id !== temporaryId));
      setDraftMessage(cleanMessage);
      if (hasMedia) {
        setAttachedMedia(attachedMedia);
      }
      toast.error((error as Error).message || 'Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  const handleDraftMessageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setDraftMessage(value);

    if (!activeReceiverId || !actorId) {
      return;
    }

    if (!isTypingRef.current && value.trim()) {
      isTypingRef.current = true;
      sendTypingSignal(true);
    }

    if (!value.trim() && isTypingRef.current) {
      isTypingRef.current = false;
      sendTypingSignal(false);
    }

    if (typingStopTimeoutRef.current) {
      clearTimeout(typingStopTimeoutRef.current);
    }

    if (value.trim()) {
      typingStopTimeoutRef.current = setTimeout(() => {
        isTypingRef.current = false;
        sendTypingSignal(false);
      }, 1200);
    }
  };

  const handleDraftMessageKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!isSending && !isUploading && (draftMessage.trim() || attachedMedia?.url)) {
        handleSendMessage();
      }
    }
  };

  const renderMessageBody = (message: any, isMine: boolean) => {
    const hasImage = message?.media?.url && message.messageType === 'image';
    const hasFile = message?.media?.url && message.messageType === 'file';
    const context = message?.context;

    return (
      <>
        {context?.title && (
          <div
            className={`mb-2.5 overflow-hidden rounded-2xl border p-2.5 transition ${
              isMine
                ? 'border-white/25 bg-white/10 text-white shadow-inner'
                : 'border-slate-200 bg-slate-50/90 text-slate-900 shadow-sm'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {context.imageUrl ? (
                <img
                  src={context.imageUrl}
                  alt={context.title}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover border border-black/10 shadow-xs"
                />
              ) : (
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    isMine ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'
                  }`}
                >
                  {context.entityType === 'service' ? (
                    <Sparkles size={18} />
                  ) : context.entityType === 'inquiry' ? (
                    <HelpCircle size={18} className="text-amber-500" />
                  ) : (
                    <Package size={18} />
                  )}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      context.entityType === 'service'
                        ? isMine
                          ? 'bg-purple-400/25 text-purple-200'
                          : 'bg-purple-100 text-purple-700'
                        : context.entityType === 'inquiry'
                        ? isMine
                          ? 'bg-amber-400/25 text-amber-200'
                          : 'bg-amber-100 text-amber-800'
                        : isMine
                        ? 'bg-emerald-400/25 text-emerald-200'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {context.entityType === 'service'
                      ? 'Service Inquiry'
                      : context.entityType === 'inquiry'
                      ? 'Customer Query'
                      : 'Product Inquiry'}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs font-bold leading-tight">
                  {context.title}
                </p>
                {context.subtitle && (
                  <p
                    className={`truncate text-[11px] font-medium ${
                      isMine ? 'text-amber-200' : 'text-blue-600'
                    }`}
                  >
                    {context.subtitle}
                  </p>
                )}
              </div>
            </div>

            {context.entityId && (
              <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-1.5 dark:border-slate-200">
                <span className="text-[10px] opacity-75">
                  {context.entityType === 'inquiry' ? 'Ticket' : 'Item'} ID: {String(context.entityId).slice(-8)}
                </span>
                <Link
                  to={context.url || (context.entityType === 'inquiry' ? `/seller/inquiries?id=${context.entityId}` : '#')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium transition ${
                    isMine
                      ? 'bg-white/20 text-white hover:bg-white/30'
                      : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                  }`}
                >
                  {context.entityType === 'inquiry' ? 'View Ticket' : 'View Item'}
                  <ExternalLink size={11} />
                </Link>
              </div>
            )}
          </div>
        )}

        {hasImage && (
          <img
            src={message.media.url}
            alt={message.media.originalName || 'attachment'}
            className="rounded-lg max-h-56 object-cover mb-2"
          />
        )}
        {hasFile && (
          <a
            href={message.media.url}
            target="_blank"
            rel="noreferrer"
            className={`text-xs underline break-all mb-2 block ${isMine ? 'text-blue-100' : 'text-blue-700'}`}
          >
            {message.media.originalName || 'Download file'}
          </a>
        )}
        {message.messageText && (
          <p className="text-sm whitespace-pre-wrap break-words">{message.messageText}</p>
        )}
      </>
    );
  };

  const isOutgoingMessage = (message: any) => {
    const senderId = normalizeIdentity(message?.senderId);
    const counterpartId = normalizeIdentity(activeConversation?.counterpart?.id);

    if (counterpartId) {
      return senderId !== counterpartId;
    }

    return actorIdentitySet.has(senderId);
  };

  const activeCounterpartId = activeConversation?.counterpart?.id || '';
  const activeCounterpartLabel = activeConversation?.counterpart?.displayName || activeCounterpartId || 'New recipient';
  const activeStatusLabel = activeConversationTyping
    ? 'typing...'
    : (activeCounterpartId
      ? (activeConversationPresenceOnline ? 'online now' : 'offline')
      : 'start a conversation');
  const canSendMessage = Boolean(draftMessage.trim() || attachedMedia?.url);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <PageHeader
        title="Live Messages"
        subtitle="Communicate with customers and partners in real-time."
        variant="gradient"
        badgeText={isSocketConnected ? 'Real-time connected' : 'Offline mode (HTTP fallback)'}
        badgeIcon={isSocketConnected ? <Wifi size={14} className="text-emerald-500" /> : <WifiOff size={14} className="text-amber-500" />}
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: 'Messages' }
        ]}
      />

      {/* Tri-Pillar Communication Hub Navigation Switcher */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
        <Link
          to="/seller/messages"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
        >
          <MessageSquare size={14} />
          <span>Live Messages</span>
        </Link>

        <Link
          to="/seller/notifications"
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
        >
          <Bell size={14} className="text-amber-500" />
          <span>Notifications</span>
        </Link>

        <Link
          to="/seller/inquiries"
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
        >
          <HelpCircle size={14} className="text-purple-600" />
          <span>Customer Inquiries</span>
        </Link>
      </div>

      <div className="h-[calc(100vh-14.5rem)] min-h-[32rem] overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-blue-50 shadow-[0_24px_60px_-30px_rgba(15,23,42,0.55)] md:flex">
      <aside className={`${isMobileChatOpen ? 'hidden' : 'flex'} w-full flex-col border-r border-slate-200/80 bg-white/90 backdrop-blur md:flex md:w-[22rem]`}>
        <div className="border-b border-slate-200/80 px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">Live Messages</h1>
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                {isSocketConnected ? <Wifi size={12} className="text-emerald-600" /> : <WifiOff size={12} className="text-amber-600" />}
                {isSocketConnected ? 'Real-time connected' : 'Offline mode (HTTP fallback)'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefreshAllData}
                disabled={isRefreshing || isLoadingConversations || isLoadingMessages}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                title="Refresh"
              >
                <RefreshCcw size={16} className={isRefreshing ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={handleStartNewChat}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
                title="New chat"
              >
                <MessageSquarePlus size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {isLoadingConversations ? (
            <div className="flex justify-center p-4 text-sm text-slate-500">
              <Loader2 size={16} className="animate-spin" />
              Loading conversations...
            </div>
          ) : conversations.length === 0 ? (
            <div className="px-4 py-8 text-sm text-slate-500">
              No conversations yet. Tap the new chat button to start.
            </div>
          ) : (
            conversations.map((conversation) => {
              const isActive = conversation.conversationId === activeConversationId;
              const isDeleting = deletingConversationId === conversation.conversationId;
              const counterpartLabel =
                conversation.counterpart?.displayName || conversation.counterpart?.id || 'participant';
              const counterpartId = normalizeIdentity(conversation.counterpart?.id);
              const isCounterpartOnline = Boolean(counterpartId && onlinePresenceByUser[counterpartId]);
              const isCounterpartTyping = Boolean(counterpartId && typingIndicatorByUser[counterpartId]);

              return (
                <div
                  key={conversation.conversationId}
                  className={`group mb-1 flex items-center gap-2 rounded-2xl border px-2 py-2 transition ${isActive
                    ? 'border-blue-200 bg-blue-50/80 shadow-sm'
                    : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => handleConversationSelect(conversation.conversationId)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="relative h-11 w-11 shrink-0 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-sm font-semibold text-white shadow-sm">
                      <div className="flex h-full w-full items-center justify-center">
                        {getInitials(counterpartLabel)}
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${isCounterpartOnline ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">{counterpartLabel}</p>
                        <p className="shrink-0 text-[11px] text-slate-400">{formatDateTime(conversation.lastMessageAt)}</p>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className={`truncate text-xs ${isCounterpartTyping ? 'text-emerald-600' : 'text-slate-500'}`}>
                          {isCounterpartTyping ? 'typing...' : (conversation.lastMessage || 'No message yet')}
                        </p>
                        {conversation.unreadCount > 0 && (
                          <span className="shrink-0 rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                            {conversation.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteConversation(conversation)}
                    disabled={isDeleting}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                    title="Delete chat"
                    aria-label={`Delete chat with ${counterpartLabel}`}
                  >
                    {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      <section className={`${isMobileChatOpen ? 'flex' : 'hidden'} min-w-0 flex-1 flex-col md:flex`}>
        <header className="border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur md:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileChatOpen(false)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 md:hidden"
                aria-label="Back to conversation list"
              >
                <ArrowLeft size={16} />
              </button>

              <div className="relative h-11 w-11 shrink-0 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 text-sm font-semibold text-white">
                <div className="flex h-full w-full items-center justify-center">
                  {getInitials(activeCounterpartLabel)}
                </div>
                {activeCounterpartId && (
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${activeConversationPresenceOnline ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                  />
                )}
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-slate-900 md:text-lg">{activeCounterpartLabel}</h2>
                <div className="flex items-center gap-2">
                  {activeConversationTyping ? (
                    <TypingDots className="border-none bg-emerald-50 px-2 py-1" />
                  ) : (
                    <p className="text-xs text-slate-500">{activeStatusLabel}</p>
                  )}
                </div>
              </div>
            </div>

            {activeConversation?.conversationId && (
              <button
                type="button"
                onClick={() => handleDeleteConversation(activeConversation)}
                disabled={deletingConversationId === activeConversation.conversationId}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60 md:text-sm"
              >
                {deletingConversationId === activeConversation.conversationId
                  ? <Loader2 size={14} className="animate-spin" />
                  : <Trash2 size={14} />}
                <span className="hidden sm:inline">Delete chat</span>
              </button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-[radial-gradient(circle_at_top_left,_rgba(191,219,254,0.4),_transparent_42%),radial-gradient(circle_at_bottom_right,_rgba(209,250,229,0.35),_transparent_42%)] px-4 py-4 md:px-6 md:py-5">
          {isLoadingMessages ? (
            <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={16} className="animate-spin" />
              Loading messages...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full items-center justify-center px-8 text-center text-sm text-slate-500">
              No messages yet. Start the conversation now.
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((message) => {
                const isMine = isOutgoingMessage(message);

                return (
                  <div
                    key={message.id}
                    className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[86%] rounded-3xl px-4 py-2.5 shadow-sm md:max-w-[72%] ${isMine
                        ? 'rounded-br-md bg-gradient-to-br from-blue-600 to-blue-500 text-white'
                        : 'rounded-bl-md border border-white/70 bg-white text-slate-900'
                        }`}
                    >
                      {renderMessageBody(message, isMine)}
                      <p className={`mt-1 text-[11px] ${isMine ? 'text-blue-100' : 'text-slate-400'}`}>
                        {formatDateTime(message.createdAt)}{isMine ? ` ${message.isRead ? ' • Seen' : ' • Sent'}` : ''}
                      </p>
                    </div>
                  </div>
                );
              })}

              {activeConversationTyping && (
                <div className="flex justify-start">
                  <TypingDots />
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <footer className="space-y-3 border-t border-slate-200/80 bg-white/95 p-3 backdrop-blur md:p-4">
          {/* Smart Quick Reply Templates */}
          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 mr-1">
              <Zap size={12} className="text-amber-500" />
              Quick Reply:
            </span>
            {SELLER_SMART_REPLIES.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => setDraftMessage((prev) => (prev.trim() ? `${prev}\n${reply}` : reply))}
                className="group inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                {reply}
              </button>
            ))}
          </div>

          {!activeConversation?.counterpart?.id && (
            <input
              value={directReceiverId}
              onChange={(event) => setDirectReceiverId(event.target.value)}
              placeholder="Enter receiver ID to start chat"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-blue-400 focus:outline-none"
            />
          )}

          {attachedMedia?.url && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-700">Attachment ready</p>
                <p className="truncate text-xs text-slate-500">{attachedMedia.originalName || attachedMedia.url}</p>
              </div>
              <button
                type="button"
                onClick={() => setAttachedMedia(null)}
                className="rounded-md p-1 text-slate-500 transition hover:bg-slate-200"
                title="Remove attachment"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {isUploading && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-blue-700">Uploading attachment... {uploadProgress}%</p>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-blue-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, uploadProgress))}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleAttachmentSelected}
            />

            <button
              type="button"
              onClick={handleOpenAttachmentPicker}
              disabled={isUploading || isSending}
              className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              title="Attach image or file"
            >
              {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Paperclip size={16} />}
              <ImagePlus size={14} />
            </button>

            <textarea
              value={draftMessage}
              onChange={(event) => setDraftMessage(event.target.value)}
              onKeyDown={handleDraftMessageKeyDown}
              placeholder="Type a message"
              rows={1}
              className="min-h-[44px] max-h-32 flex-1 resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-800 focus:border-blue-400 focus:outline-none"
            />

            <button
              type="button"
              onClick={handleSendMessage}
              disabled={isSending || isUploading || !canSendMessage}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSending ? <Loader2 size={16} className="animate-spin" /> : <SendHorizontal size={16} />}
              Send
            </button>
          </div>
        </footer>
      </section>
      </div>
    </div>
  );
};

export default MessagesPage;

