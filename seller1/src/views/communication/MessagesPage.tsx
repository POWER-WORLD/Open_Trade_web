'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
import ConfirmationModal from '@/components/common/ConfirmationModal';
import { isAbortError } from '@/services/apiClient';
import { buildCloudinaryUrl } from '@/services/cloudinary';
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

const formatDateTime = (value: unknown) => {
  if (!value) return '';

  const date = new Date(value as string | number | Date);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString([], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
};

interface PresenceResult {
  participant_id?: string;
  online?: boolean;
}

interface CloudinaryResponse {
  secureUrl: string;
  publicId: string;
}

interface ConversationCounterpart {
  id: string;
  display_name?: string;
  displayName?: string;
  avatar?: string;
  role?: string;
  status_text?: string;
}

interface ConversationItem {
  conversation_id: string;
  participants: string[];
  participants_key?: string;
  participant_profiles?: Record<string, unknown>;
  counterpart?: ConversationCounterpart;
  message_content?: string;
  message_created_at?: string;
  unread_count?: number;
  lastMessage?: string;
  lastMessageAt?: string;
}

interface MessageItem {
  message_id: string;
  id?: string;
  conversation_id: string;
  sender_id: string;
  receiver_id: string;
  client_message_id?: string | null;
  message_content: string;
  message_type: 'text' | 'image' | 'file' | 'system';
  media?: {
    url: string;
    publicId?: string;
    mimeType?: string;
    size?: number;
    originalName?: string;
    resourceType?: 'image' | 'file';
  } | null;
  context?: {
    entity_type?: string;
    entity_id?: string;
    title?: string;
    subtitle?: string;
    image_url?: string;
    url?: string;
  } | null;
  is_read?: boolean;
  delivery_status?: string;
  delivered_at?: string | null;
  seen_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

const isTempMessage = (value: unknown) => String(value || '').startsWith('temp-');

const SELLER_SMART_REPLIES = [
  'Yes, this item is available and ready for dispatch.',
  'We typically ship within 24 hours of order placement.',
  'Bulk pricing is available. How many units do you need?',
  'Feel free to place your order directly via the product card.'
];

const dedupeMessagesById = (items: MessageItem[] = []) => {
  const seen = new Set<string>();
  const result: MessageItem[] = [];

  items.forEach((item) => {
    const id = String(item?.message_id || item?.id || '');
    if (!id || seen.has(id)) {
      return;
    }

    seen.add(id);
    result.push(item);
  });

  return result;
};

const normalizeIdentity = (value: unknown) => String(value || '').trim().toUpperCase();

const buildParticipantsKey = (first_id: unknown, second_id: unknown) => {
  const participants = [normalizeIdentity(first_id), normalizeIdentity(second_id)]
    .filter(Boolean)
    .sort();

  if (participants.length !== 2 || participants[0] === participants[1]) {
    return '';
  }

  return `${participants[0]}::${participants[1]}`;
};

const getConversationKey = (conversation: ConversationItem | null, actor_id: string) => {
  const counterpart_id = normalizeIdentity(conversation?.counterpart?.id);
  if (counterpart_id) {
    return `counterpart::${counterpart_id}`;
  }

  const participants = Array.isArray(conversation?.participants)
    ? conversation.participants.map((participant: string) => normalizeIdentity(participant)).filter(Boolean).sort()
    : [];

  if (participants.length === 2 && participants[0] !== participants[1]) {
    return `${participants[0]}::${participants[1]}`;
  }

  const normalized_conversation_id = normalizeIdentity(conversation?.conversation_id);
  if (normalized_conversation_id.startsWith('PAIR:')) {
    const pair_key = normalizeIdentity(normalized_conversation_id.slice(5));
    const pair_participants = pair_key.split('::').map((participant: string) => normalizeIdentity(participant)).filter(Boolean).sort();

    if (pair_participants.length === 2 && pair_participants[0] !== pair_participants[1]) {
      return `${pair_participants[0]}::${pair_participants[1]}`;
    }
  }

  return buildParticipantsKey(actor_id, conversation?.counterpart?.id);
};

const getInitials = (value: unknown) => {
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

const MessagesPageContent: React.FC = () => {
  const search_params_hook = useSearchParams();
  const search_query_string = search_params_hook.toString();
  const { currentUser, token, loading: auth_loading } = useAuth();
  const message_user_id = useMemo(() => String(currentUser?.user_id || ''), [currentUser]);
  const actor_id = useMemo(() => String(currentUser?.seller_id || currentUser?.user_id || ''), [currentUser]);
  const actor_identity_set = useMemo(
    () =>
      new Set(
        [currentUser?.user_id, currentUser?.seller_id, currentUser?.shop_id, actor_id]
          .map((value) => normalizeIdentity(value))
          .filter(Boolean)
      ),
    [actor_id, currentUser]
  );

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [active_conversation_id, setActiveConversationId] = useState('');
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [draft_message, setDraftMessage] = useState('');
  const [direct_receiver_id, setDirectReceiverId] = useState('');
  const [attached_media, setAttachedMedia] = useState<MessageItem['media']>(null);

  const [is_loading_conversations, setIsLoadingConversations] = useState(true);
  const [is_loading_messages, setIsLoadingMessages] = useState(false);
  const [is_sending, setIsSending] = useState(false);
  const [is_refreshing, setIsRefreshing] = useState(false);
  const [deleting_conversation_id, setDeletingConversationId] = useState('');
  const [pending_delete_conversation, setPendingDeleteConversation] = useState<ConversationItem | null>(null);
  const [is_uploading, setIsUploading] = useState(false);
  const [upload_progress, setUploadProgress] = useState(0);
  const [typing_indicator_by_user, setTypingIndicatorByUser] = useState<Record<string, boolean>>({});
  const [online_presence_by_user, setOnlinePresenceByUser] = useState<Record<string, boolean>>({});
  const [is_socket_connected, setIsSocketConnected] = useState(false);
  const [is_mobile_chat_open, setIsMobileChatOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingStopTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const typingIndicatorTimeoutsRef = useRef<Record<string, NodeJS.Timeout>>({});
  const isTypingRef = useRef(false);
  const isBackgroundSyncingRef = useRef(false);
  const activeConversationIdRef = useRef(active_conversation_id);
  const activeConversationKeyRef = useRef('');
  const directReceiverIdRef = useRef(direct_receiver_id);
  const actorIdRef = useRef(actor_id);
  const actorIdentitySetRef = useRef(actor_identity_set);
  const loadMessagesAbortRef = useRef<AbortController | null>(null);
  const checkedPresenceIdsRef = useRef<Set<string>>(new Set());

  activeConversationIdRef.current = active_conversation_id;
  directReceiverIdRef.current = direct_receiver_id;
  actorIdRef.current = actor_id;
  actorIdentitySetRef.current = actor_identity_set;

  useEffect(() => {
    const search_params = new URLSearchParams(search_query_string);
    const query_receiver_id = (search_params.get('receiver_id') || search_params.get('receiverId')) || '';
    const query_subject = (search_params.get('subject') as string) || '';
    const query_inquiry_id = (search_params.get('inquiry_id') || search_params.get('inquiryId') || search_params.get('id')) || '';
    const query_inquiry_number = (search_params.get('inquiry_number') || search_params.get('inquiryNumber')) || '';

    if (query_receiver_id) {
      setDirectReceiverId(query_receiver_id);
      setIsMobileChatOpen(true);
      const matched = conversations.find(
        (c) => normalizeIdentity(c?.counterpart?.id) === normalizeIdentity(query_receiver_id)
      );
      if (matched) {
        setActiveConversationId(matched.conversation_id);
      }
    }

    if (query_inquiry_id || query_subject) {
      const initial_text = query_inquiry_number
        ? `Re: Inquiry #${query_inquiry_number} - ${query_subject}`
        : (query_subject ? `Re: Inquiry - ${query_subject}` : '');
      if (initial_text) {
        setDraftMessage((prev) => (prev ? prev : initial_text));
      }
    }
  }, [search_query_string, conversations]);

  const active_conversation = useMemo(
    () => conversations.find((conversation) => conversation.conversation_id === active_conversation_id) || null,
    [conversations, active_conversation_id]
  );
  const active_conversation_key = useMemo(() => {
    if (active_conversation) {
      return getConversationKey(active_conversation, actor_id);
    }
    const clean_direct = direct_receiver_id.trim();
    if (clean_direct) {
      return `counterpart::${normalizeIdentity(clean_direct)}`;
    }
    return '';
  }, [active_conversation, actor_id, direct_receiver_id]);
  activeConversationKeyRef.current = active_conversation_key;

  const active_receiver_id = active_conversation?.counterpart?.id || direct_receiver_id.trim();
  const normalized_active_counterpart_id = normalizeIdentity(active_conversation?.counterpart?.id);
  const active_conversation_typing = Boolean(
    normalized_active_counterpart_id && typing_indicator_by_user[normalized_active_counterpart_id]
  );
  const active_conversation_presence_online = Boolean(
    normalized_active_counterpart_id && online_presence_by_user[normalized_active_counterpart_id]
  );

  const setRemoteTypingIndicator = useCallback((participant_id: string, is_typing: boolean) => {
    const normalized_id = normalizeIdentity(participant_id);
    if (!normalized_id) {
      return;
    }

    const active_timeout = typingIndicatorTimeoutsRef.current[normalized_id];
    if (active_timeout) {
      clearTimeout(active_timeout);
      delete typingIndicatorTimeoutsRef.current[normalized_id];
    }

    setTypingIndicatorByUser((previous) => ({
      ...previous,
      [normalized_id]: Boolean(is_typing)
    }));

    if (is_typing) {
      typingIndicatorTimeoutsRef.current[normalized_id] = setTimeout(() => {
        setTypingIndicatorByUser((previous) => ({
          ...previous,
          [normalized_id]: false
        }));
        delete typingIndicatorTimeoutsRef.current[normalized_id];
      }, 3500);
    }
  }, []);

  const sendTypingSignal = useCallback((is_typing: boolean) => {
    const receiver_id = normalizeIdentity(active_receiver_id);
    const sender_id = normalizeIdentity(actor_id);
    if (!actor_id || !receiver_id) {
      return;
    }

    const pair_conversation_id = active_conversation_id || `pair:${[sender_id, receiver_id].sort().join('::')}`;

    emitWithAck('messages:typing', {
      conversation_id: pair_conversation_id,
      sender_id,
      receiver_id,
      is_typing
    }).catch(() => {
      // No-op. Typing indicator failures should not break chat flow.
    });
  }, [active_conversation_id, active_receiver_id, actor_id]);

  const loadConversations = useCallback(async ({ showLoading = true, showError = true, signal }: { showLoading?: boolean; showError?: boolean; signal?: AbortSignal } = {}) => {
    const requested_user_id = message_user_id || actor_id;

    if (!token || !requested_user_id) {
      if (showLoading) {
        setIsLoadingConversations(false);
      }
      return {
        ok: false,
        selected_conversation_id: '',
        did_change_selection: false
      };
    }

    if (showLoading) {
      setIsLoadingConversations(true);
    }
    try {
      const response = await getConversations({ token, user_id: requested_user_id, signal });
      if (signal?.aborted) {
        return {
          ok: false,
          selected_conversation_id: '',
          did_change_selection: false
        };
      }
      const raw_conversations = Array.isArray(response?.conversations) ? response.conversations : [];
      const next_conversations: ConversationItem[] = [];
      const seen_counterparts = new Set<string>();

      raw_conversations.forEach((conv: any) => {
        const c_id = normalizeIdentity(conv?.counterpart?.id);
        if (c_id && seen_counterparts.has(c_id)) {
          return;
        }
        if (c_id) {
          seen_counterparts.add(c_id);
        }
        const conversation_id = String(conv?.conversation_id || conv?.id || '');
        next_conversations.push({
          ...conv,
          conversation_id
        });
      });

      let selected_conversation_id = '';
      let did_change_selection = false;

      setConversations(next_conversations);

      if (next_conversations.length === 0) {
        setActiveConversationId((previous_id) => {
          did_change_selection = Boolean(previous_id);
          return '';
        });
        setMessages([]);
        return {
          ok: true,
          selected_conversation_id: '',
          did_change_selection
        };
      }

      setActiveConversationId((previous_id) => {
        const still_exists = next_conversations.some((conversation) => conversation.conversation_id === previous_id);
        selected_conversation_id = still_exists ? previous_id : next_conversations[0].conversation_id;
        did_change_selection = selected_conversation_id !== previous_id;
        return selected_conversation_id;
      });

      return {
        ok: true,
        selected_conversation_id,
        did_change_selection
      };
    } catch (error) {
      if (isAbortError(error) || signal?.aborted) {
        return {
          ok: false,
          selected_conversation_id: '',
          did_change_selection: false
        };
      }
      if (showError) {
        toast.error((error as Error).message || 'Failed to load conversations');
      }
      return {
        ok: false,
        selected_conversation_id: '',
        did_change_selection: false
      };
    } finally {
      if (showLoading && !signal?.aborted) {
        setIsLoadingConversations(false);
      }
    }
  }, [actor_id, message_user_id, token]);

  const loadMessages = useCallback(async (
    conversation_id: string,
    { showLoading = true, showError = true, markRead = true, signal }: { showLoading?: boolean; showError?: boolean; markRead?: boolean; signal?: AbortSignal } = {}
  ) => {
    if (!token || !conversation_id) {
      setMessages([]);
      return;
    }

    loadMessagesAbortRef.current?.abort();
    const internalController = signal ? null : new AbortController();
    if (internalController) {
      loadMessagesAbortRef.current = internalController;
    }
    const effectiveSignal = signal || internalController?.signal;

    if (showLoading) {
      setIsLoadingMessages(true);
    }
    try {
      const response = await getConversationMessages({
        token,
        conversation_id,
        page: 1,
        limit: 50,
        signal: effectiveSignal
      });
      if (effectiveSignal?.aborted) return;

      const next_messages = Array.isArray(response?.messages) ? response.messages : [];
      setMessages(next_messages);

      if (markRead) {
        try {
          await emitWithAck('messages:read', { conversation_id });
        } catch {
          await markConversationRead({ token, conversation_id });
        }
      }

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.conversation_id === conversation_id
            ? { ...conversation, unread_count: 0 }
            : conversation
        )
      );
    } catch (error) {
      if (isAbortError(error) || effectiveSignal?.aborted) {
        return;
      }
      if (showError) {
        toast.error((error as Error).message || 'Failed to load messages');
      }
    } finally {
      if (showLoading && !effectiveSignal?.aborted) {
        setIsLoadingMessages(false);
      }
    }
  }, [token]);

  const runBackgroundSync = useCallback(async () => {
    const requested_user_id = message_user_id || actorIdRef.current;
    if (auth_loading || !token || !requested_user_id || isBackgroundSyncingRef.current) {
      return;
    }

    isBackgroundSyncingRef.current = true;
    try {
      const sync_result = await loadConversations({ showLoading: false, showError: false });
      if (!sync_result?.ok) {
        return;
      }

      const conversation_id_to_refresh = activeConversationIdRef.current || sync_result.selected_conversation_id;
      if (conversation_id_to_refresh) {
        await loadMessages(conversation_id_to_refresh, {
          showLoading: false,
          showError: false,
          markRead: false
        });
      }
    } finally {
      isBackgroundSyncingRef.current = false;
    }
  }, [auth_loading, loadConversations, loadMessages, message_user_id, token]);

  const runBackgroundSyncRef = useRef(runBackgroundSync);
  runBackgroundSyncRef.current = runBackgroundSync;

  useEffect(() => {
    if (auth_loading) {
      return;
    }

    if (!token) {
      setConversations([]);
      setMessages([]);
      setActiveConversationId('');
      setIsLoadingConversations(false);
      return;
    }

    const controller = new AbortController();
    void loadConversations({ signal: controller.signal });
    return () => controller.abort();
  }, [auth_loading, loadConversations, token]);

  const handleRefreshAllData = useCallback(async () => {
    if (is_refreshing) {
      return;
    }

    setIsRefreshing(true);
    try {
      const refresh_result = await loadConversations();
      if (!refresh_result?.ok) {
        return;
      }

      const selected_conversation_id = refresh_result?.selected_conversation_id || '';

      if (selected_conversation_id) {
        await loadMessages(selected_conversation_id);
      }

      toast.success('Messages refreshed');
    } finally {
      setIsRefreshing(false);
    }
  }, [is_refreshing, loadConversations, loadMessages]);

  useEffect(() => {
    if (!active_conversation_id) {
      return;
    }

    const controller = new AbortController();
    void loadMessages(active_conversation_id, { signal: controller.signal });
    return () => controller.abort();
  }, [active_conversation_id, loadMessages]);

  useEffect(() => {
    if (auth_loading || !token) {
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

    return () => {
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleVisibilitySync);
    };
  }, [auth_loading, runBackgroundSync, token]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  useEffect(() => () => {
    if (typingStopTimeoutRef.current) {
      clearTimeout(typingStopTimeoutRef.current);
    }

    Object.values(typingIndicatorTimeoutsRef.current).forEach((timeout_id) => {
      clearTimeout(timeout_id);
    });
    typingIndicatorTimeoutsRef.current = {};
  }, []);

  useEffect(() => {
    if (!token) {
      checkedPresenceIdsRef.current.clear();
      setIsSocketConnected(false);
      setOnlinePresenceByUser({});
      setTypingIndicatorByUser({});
      disconnectMessagingSocket();
      return;
    }

    const socket = connectMessagingSocket(token);
    if (!socket) return;

    const handleConnect = () => {
      checkedPresenceIdsRef.current.clear();
      setIsSocketConnected(true);
      void runBackgroundSyncRef.current();
    };
    const handleDisconnect = () => setIsSocketConnected(false);

    const handlePresenceSnapshot = (payload: any) => {
      const online_ids = Array.isArray(payload?.online_ids)
        ? payload.online_ids
        : (Array.isArray(payload?.onlineIds) ? payload.onlineIds : []);
      const next_presence: Record<string, boolean> = {};
      online_ids.forEach((id: string) => {
        const normalized_id = normalizeIdentity(id);
        if (normalized_id) {
          next_presence[normalized_id] = true;
        }
      });
      setOnlinePresenceByUser(next_presence);
    };

    const handlePresenceUpdate = (payload: any) => {
      const participant_id = normalizeIdentity(payload?.participant_id || payload?.participantId);
      if (!participant_id) return;

      setOnlinePresenceByUser((previous) => ({
        ...previous,
        [participant_id]: Boolean(payload?.online)
      }));
    };

    const handleTyping = (payload: any) => {
      const sender_id = normalizeIdentity(payload?.sender_id || payload?.message_sender_id || payload?.senderId);
      if (!sender_id || actorIdentitySetRef.current.has(sender_id)) {
        return;
      }

      const is_typing = Boolean(payload?.is_typing !== undefined ? payload.is_typing : payload?.isTyping);
      setRemoteTypingIndicator(sender_id, is_typing);
    };

    const handleReadReceipt = (payload: any) => {
      const conversation_id = payload?.conversation_id || payload?.message_conversation_id;
      const reader_id = normalizeIdentity(payload?.reader_id || payload?.readerId);

      if (!conversation_id || (reader_id && actorIdentitySetRef.current.has(reader_id))) {
        return;
      }

      setMessages((previous) =>
        previous.map((message) =>
          actorIdentitySetRef.current.has(normalizeIdentity(message.sender_id))
            ? { ...message, is_read: true }
            : message
        )
      );
    };

    const handleNewMessage = (payload: any) => {
      const raw_conv = payload?.conversation;
      const raw_msg = payload?.message || payload?.message_item;
      if (!raw_conv || !raw_msg) {
        return;
      }

      const currentActorId = actorIdRef.current;
      const currentActorSet = actorIdentitySetRef.current;
      const currentActiveConvId = activeConversationIdRef.current;
      const currentActiveConvKey = activeConversationKeyRef.current;
      const currentDirectReceiverId = directReceiverIdRef.current;

      const conv_id = String(raw_conv.conversation_id || raw_conv.id || raw_conv._id || raw_msg.message_conversation_id || raw_msg.conversation_id || '');
      const counterpart_raw = raw_conv.counterpart || (raw_conv.counterpart_id ? { id: raw_conv.counterpart_id } : undefined);

      const incoming_conversation: ConversationItem = {
        conversation_id: conv_id,
        participants: Array.isArray(raw_conv.participants) ? raw_conv.participants : [],
        participants_key: raw_conv.participants_key || raw_conv.participantsKey,
        participant_profiles: raw_conv.participant_profiles || raw_conv.participantProfiles,
        counterpart: counterpart_raw,
        message_content: raw_conv.message_content || raw_conv.lastMessage || raw_conv.content || raw_msg.message_content || raw_msg.text || '',
        message_created_at: raw_conv.message_created_at || raw_conv.lastMessageAt || raw_conv.updated_at || new Date().toISOString(),
        unread_count: raw_conv.unread_count ?? raw_conv.unreadCount ?? 0,
      };

      const msg_sender_id = String(raw_msg.sender_id || raw_msg.message_sender_id || raw_msg.senderId || '');
      const msg_receiver_id = String(raw_msg.receiver_id || raw_msg.message_receiver_id || raw_msg.receiverId || '');
      const msg_id = String(raw_msg.message_id || raw_msg.id || raw_msg._id || '');

      const incoming_message: MessageItem = {
        message_id: msg_id,
        id: msg_id,
        conversation_id: conv_id,
        sender_id: msg_sender_id,
        receiver_id: msg_receiver_id,
        client_message_id: raw_msg.client_message_id || raw_msg.clientMessageId || null,
        message_content: raw_msg.message_content || raw_msg.text || raw_msg.content || '',
        message_type: raw_msg.message_type || raw_msg.messageType || 'text',
        media: raw_msg.media || raw_msg.message_media || null,
        context: raw_msg.context || null,
        is_read: Boolean(raw_msg.is_read || raw_msg.message_is_read || raw_msg.isRead),
        created_at: raw_msg.created_at || raw_msg.message_created_at || raw_msg.createdAt || new Date().toISOString(),
        updated_at: raw_msg.updated_at || raw_msg.message_updated_at || raw_msg.updatedAt || new Date().toISOString(),
      };

      const incoming_conversation_key = getConversationKey(incoming_conversation, currentActorId);
      const is_incoming_active =
        (Boolean(currentActiveConvId) && incoming_conversation.conversation_id === currentActiveConvId) ||
        (Boolean(currentActiveConvKey) && Boolean(incoming_conversation_key) && currentActiveConvKey === incoming_conversation_key) ||
        (Boolean(currentDirectReceiverId.trim()) && (
          normalizeIdentity(msg_sender_id) === normalizeIdentity(currentDirectReceiverId.trim()) ||
          normalizeIdentity(msg_receiver_id) === normalizeIdentity(currentDirectReceiverId.trim()) ||
          normalizeIdentity(incoming_conversation.counterpart?.id) === normalizeIdentity(currentDirectReceiverId.trim())
        ));

      setConversations((previous) => {
        const remaining = previous.filter((conversation) => {
          if (conversation.conversation_id === incoming_conversation.conversation_id) {
            return false;
          }

          if (!incoming_conversation_key) {
            return true;
          }

          return getConversationKey(conversation, currentActorId) !== incoming_conversation_key;
        });

        const existing = previous.find((conversation) => {
          if (conversation.conversation_id === incoming_conversation.conversation_id) {
            return true;
          }

          if (!incoming_conversation_key) {
            return false;
          }

          return getConversationKey(conversation, currentActorId) === incoming_conversation_key;
        });

        const should_increment_unread =
          currentActorSet.has(normalizeIdentity(incoming_message.receiver_id)) &&
          !is_incoming_active;

        const unread_count = should_increment_unread
          ? (Number(existing?.unread_count || 0) + 1)
          : (is_incoming_active ? 0 : Number(existing?.unread_count || 0));

        const merged_conversation: ConversationItem = {
          ...existing,
          ...incoming_conversation,
          unread_count
        };

        return [merged_conversation, ...remaining];
      });

      if (is_incoming_active) {
        if (incoming_conversation.conversation_id && incoming_conversation.conversation_id !== currentActiveConvId) {
          setActiveConversationId(incoming_conversation.conversation_id);
        }

        setMessages((previous) => {
          const exists = previous.some((message) => (message.message_id || message.id) === (incoming_message.message_id || incoming_message.id));
          if (exists) {
            return previous;
          }

          const temp_message_index = previous.findIndex((message) =>
            isTempMessage(message.message_id || message.id) &&
            message.sender_id === incoming_message.sender_id &&
            message.receiver_id === incoming_message.receiver_id &&
            message.message_content === incoming_message.message_content &&
            message.message_type === incoming_message.message_type
          );

          if (temp_message_index >= 0) {
            const next_messages = [...previous];
            next_messages[temp_message_index] = incoming_message;
            return dedupeMessagesById(next_messages);
          }

          return dedupeMessagesById([...previous, incoming_message]);
        });

        if (currentActorSet.has(normalizeIdentity(incoming_message.receiver_id))) {
          const incoming_conv_id = incoming_conversation.conversation_id;
          emitWithAck('messages:read', { conversation_id: incoming_conv_id }).catch(() => {
            markConversationRead({ token, conversation_id: incoming_conv_id }).catch(() => {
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
  }, [setRemoteTypingIndicator, token]);

  useEffect(() => {
    if (!is_socket_connected || !token || conversations.length === 0) {
      return;
    }

    const counterpart_ids = Array.from(new Set(
      conversations
        .map((conversation) => normalizeIdentity(conversation?.counterpart?.id))
        .filter((id) => Boolean(id) && !checkedPresenceIdsRef.current.has(id))
    ));

    if (counterpart_ids.length === 0) {
      return;
    }

    counterpart_ids.forEach((id) => checkedPresenceIdsRef.current.add(id));
    let is_cancelled = false;

    const timeout_id = setTimeout(() => {
      Promise.allSettled(
        counterpart_ids.map((participant_id) =>
          emitWithAck('messages:presence:check', { participant_id }).then((res) => {
            const result = res as PresenceResult;
            return {
              participant_id: normalizeIdentity(result?.participant_id || participant_id),
              online: Boolean(result?.online)
            };
          })
        )
      ).then((results) => {
        if (is_cancelled) {
          return;
        }

        setOnlinePresenceByUser((previous) => {
          const next_presence = { ...previous };

          results.forEach((result) => {
            if (result.status !== 'fulfilled') {
              return;
            }

            const participant_id = normalizeIdentity(result.value?.participant_id);
            if (!participant_id) {
              return;
            }

            next_presence[participant_id] = Boolean(result.value?.online);
          });

          return next_presence;
        });
      }).catch(() => {
        // Ignore presence check failures; live updates may still arrive via socket events.
      });
    }, 150);

    return () => {
      is_cancelled = true;
      clearTimeout(timeout_id);
    };
  }, [conversations, is_socket_connected, token]);

  const handleStartNewChat = () => {
    setIsMobileChatOpen(true);
    setActiveConversationId('');
    setMessages([]);
    setDraftMessage('');
    setDirectReceiverId('');
    setAttachedMedia(null);
  };

  const handleConversationSelect = useCallback((conversation_id: string) => {
    setDirectReceiverId('');
    setActiveConversationId(conversation_id);
    setIsMobileChatOpen(true);

    if (conversation_id === active_conversation_id) {
      loadMessages(conversation_id);
    }
  }, [active_conversation_id, loadMessages]);

  const handleConfirmDeleteConversation = useCallback(async () => {
    const conversation = pending_delete_conversation;
    const conversation_id = conversation?.conversation_id;
    if (!token || !conversation_id) {
      return;
    }

    setDeletingConversationId(conversation_id);
    try {
      await deleteConversation({ token, conversation_id });

      const remaining_conversations = conversations.filter(
        (item) => item.conversation_id !== conversation_id
      );

      setConversations(remaining_conversations);

      if (active_conversation_id === conversation_id) {
        const next_conversation_id = remaining_conversations[0]?.conversation_id || '';
        setActiveConversationId(next_conversation_id);
        if (!next_conversation_id) {
          setIsMobileChatOpen(false);
        }
        setMessages([]);
        setDraftMessage('');
        setAttachedMedia(null);
      }

      setPendingDeleteConversation(null);
      toast.success('Conversation deleted');
    } catch (error) {
      toast.error((error as Error).message || 'Failed to delete conversation');
    } finally {
      setDeletingConversationId('');
    }
  }, [active_conversation_id, conversations, pending_delete_conversation, token]);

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

      const resource_type = file.type.startsWith('image/') ? 'image' : 'raw';
      const uploaded = await uploadFileDirectToCloudinary({
        file,
        folder: 'openedtrade/messages',
        resourceType: resource_type,
        onProgress: setUploadProgress
      }) as CloudinaryResponse;

      setAttachedMedia({
        url: uploaded.secureUrl,
        publicId: uploaded.publicId,
        mimeType: file.type || '',
        size: file.size,
        originalName: file.name,
        resourceType: resource_type === 'image' ? 'image' : 'file'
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

    if (!token || !actor_id) {
      return;
    }

    const clean_message = draft_message.trim();
    let receiver_id = active_receiver_id;

    const normalized_receiver_id = normalizeIdentity(receiver_id);
    const existing_conversation_for_receiver = conversations.find(
      (conversation) => normalizeIdentity(conversation?.counterpart?.id) === normalized_receiver_id
    );

    if (!active_conversation_id && existing_conversation_for_receiver?.conversation_id) {
      receiver_id = existing_conversation_for_receiver.counterpart?.id || receiver_id;
      setActiveConversationId(existing_conversation_for_receiver.conversation_id);
      setDirectReceiverId('');
    }

    if (!receiver_id) {
      toast.error('Receiver ID is required to start a conversation');
      return;
    }

    if (!clean_message && !attached_media?.url) {
      return;
    }

    const has_media = Boolean(attached_media?.url);
    const derived_type = has_media
      ? (attached_media!.resourceType === 'image' ? 'image' : 'file')
      : 'text';

    const self_sender_id = String(
      active_conversation?.participants?.find((p: string) => actor_identity_set.has(normalizeIdentity(p))) ||
      currentUser?.seller_id ||
      currentUser?.user_id ||
      actor_id
    );

    const temporary_id = `temp-${Date.now()}`;
    const optimistic_message: MessageItem = {
      message_id: temporary_id,
      conversation_id: active_conversation_id || 'pending',
      sender_id: self_sender_id,
      receiver_id,
      message_content: clean_message,
      message_type: derived_type,
      media: has_media ? attached_media : null,
      is_read: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setIsSending(true);
    setDraftMessage('');
    setAttachedMedia(null);
    setMessages((previous) => [...previous, optimistic_message]);

    try {
      const payload = {
        message_sender_id: self_sender_id,
        sender_id: self_sender_id,
        message_receiver_id: receiver_id,
        receiver_id,
        message_content: clean_message,
        message_type: derived_type,
        ...(has_media ? { message_media: attached_media, media: attached_media } : {}),
        sender_profile: {
          display_name: currentUser?.fullName || self_sender_id,
          role: 'seller'
        },
        receiver_profile: {
          display_name: active_conversation?.counterpart?.display_name || active_conversation?.counterpart?.displayName || receiver_id,
          role: 'customer'
        }
      };

      const socket = getMessagingSocket();
      const can_use_socket = Boolean(socket?.connected);

      let response: any = null;
      if (can_use_socket) {
        response = await emitWithAck('messages:send', payload);
      } else {
        response = await sendConversationMessage({ token, payload });
      }

      const conversation = response?.conversation;
      const message_item = response?.message_item || response?.messageItem || response?.message;

      if (!conversation || !message_item) {
        throw new Error('Invalid server response');
      }

      setMessages((previous) => {
        const has_server_message = previous.some((message) => (message.message_id || message.id) === (message_item.message_id || message_item.id));
        const next_messages = has_server_message
          ? previous.filter((message) => (message.message_id || message.id) !== temporary_id)
          : previous.map((message) => ((message.message_id || message.id) === temporary_id ? message_item : message));

        return dedupeMessagesById(next_messages);
      });

      setConversations((previous) => {
        const without_current = previous.filter(
          (existing_conversation) => existing_conversation.conversation_id !== conversation.conversation_id
        );

        return [{ ...conversation, unread_count: 0 }, ...without_current];
      });

      setActiveConversationId(conversation.conversation_id);
      if (!active_conversation?.counterpart?.id) {
        setDirectReceiverId(receiver_id);
      }

      if (isTypingRef.current) {
        isTypingRef.current = false;
        sendTypingSignal(false);
      }
    } catch (error) {
      setMessages((previous) => previous.filter((message) => (message.message_id || message.id) !== temporary_id));
      setDraftMessage(clean_message);
      if (has_media) {
        setAttachedMedia(attached_media);
      }
      toast.error((error as Error).message || 'Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  const handleDraftMessageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setDraftMessage(value);

    if (!active_receiver_id || !actor_id) {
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
      if (!is_sending && !is_uploading && (draft_message.trim() || attached_media?.url)) {
        handleSendMessage();
      }
    }
  };

  const renderMessageBody = (message: MessageItem, is_mine: boolean) => {
    const has_image = message?.media?.url && message.message_type === 'image';
    const has_file = message?.media?.url && message.message_type === 'file';
    const context = message?.context;

    return (
      <>
        {context?.title && (
          <div
            className={`mb-2.5 overflow-hidden rounded-2xl border p-2.5 transition ${
              is_mine
                ? 'border-white/25 bg-white/10 text-white shadow-inner'
                : 'border-slate-200 bg-slate-50/90 text-slate-900 shadow-sm'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {context.image_url ? (
                <img
                  src={buildCloudinaryUrl(context.image_url, { width: 96, height: 96, crop: 'fill' })}
                  alt={context.title}
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-12 shrink-0 rounded-xl object-cover border border-black/10 shadow-xs"
                />
              ) : (
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    is_mine ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'
                  }`}
                >
                  {context.entity_type === 'service' ? (
                    <Sparkles size={18} />
                  ) : context.entity_type === 'inquiry' ? (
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
                      context.entity_type === 'service'
                        ? is_mine
                          ? 'bg-purple-400/25 text-purple-200'
                          : 'bg-purple-100 text-purple-700'
                        : context.entity_type === 'inquiry'
                        ? is_mine
                          ? 'bg-amber-400/25 text-amber-200'
                          : 'bg-amber-100 text-amber-800'
                        : is_mine
                        ? 'bg-emerald-400/25 text-emerald-200'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {context.entity_type === 'service'
                      ? 'Service Inquiry'
                      : context.entity_type === 'inquiry'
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
                      is_mine ? 'text-amber-200' : 'text-blue-600'
                    }`}
                  >
                    {context.subtitle}
                  </p>
                )}
              </div>
            </div>

            {context.entity_id && (
              <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-1.5 dark:border-slate-200">
                <span className="text-[10px] opacity-75">
                  {context.entity_type === 'inquiry' ? 'Ticket' : 'Item'} ID: {String(context.entity_id).slice(-8)}
                </span>
                <Link
                  href={context.url || (context.entity_type === 'inquiry' ? `/seller/inquiries?id=${context.entity_id}` : '#')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium transition ${
                    is_mine
                      ? 'bg-white/20 text-white hover:bg-white/30'
                      : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                  }`}
                >
                  {context.entity_type === 'inquiry' ? 'View Ticket' : 'View Item'}
                  <ExternalLink size={11} />
                </Link>
              </div>
            )}
          </div>
        )}

        {has_image && message.media?.url && (
          <img
            src={buildCloudinaryUrl(message.media.url, { width: 640 })}
            alt={message.media.originalName || 'attachment'}
            loading="lazy"
            decoding="async"
            className="rounded-lg max-h-56 object-cover mb-2"
          />
        )}
        {has_file && message.media?.url && (
          <a
            href={message.media.url}
            target="_blank"
            rel="noreferrer"
            className={`text-xs underline break-all mb-2 block ${is_mine ? 'text-blue-100' : 'text-blue-700'}`}
          >
            {message.media.originalName || 'Download file'}
          </a>
        )}
        {message.message_content && (
          <p className="text-sm whitespace-pre-wrap break-words">{message.message_content}</p>
        )}
      </>
    );
  };

  const isOutgoingMessage = (message: MessageItem) => {
    const sender_id = normalizeIdentity(message?.sender_id);
    const counterpart_id = normalizeIdentity(active_conversation?.counterpart?.id);

    if (counterpart_id) {
      return sender_id !== counterpart_id;
    }

    return actor_identity_set.has(sender_id);
  };

  const active_counterpart_id = active_conversation?.counterpart?.id || '';
  const active_counterpart_label = active_conversation?.counterpart?.display_name || active_conversation?.counterpart?.displayName || active_counterpart_id || 'New recipient';
  const active_status_label = active_conversation_typing
    ? 'typing...'
    : (active_counterpart_id
      ? (active_conversation_presence_online ? 'online now' : 'offline')
      : 'start a conversation');
  const can_send_message = Boolean(draft_message.trim() || attached_media?.url);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <PageHeader
        title="Live Messages"
        subtitle="Communicate with customers and partners in real-time."
        variant="gradient"
        onRefresh={() => void handleRefreshAllData()}
        isRefreshing={is_refreshing || is_loading_conversations}
      />

      {/* Tri-Pillar Communication Hub Navigation Switcher */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
        <Link
          href="/seller/messages"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
        >
          <MessageSquare size={14} />
          <span>Live Messages</span>
        </Link>

        <Link
          href="/seller/notifications"
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
        >
          <Bell size={14} className="text-amber-500" />
          <span>Notifications</span>
        </Link>

        <Link
          href="/seller/inquiries"
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
        >
          <HelpCircle size={14} className="text-purple-600" />
          <span>Customer Inquiries</span>
        </Link>
      </div>

      <div className="h-[calc(100vh-14.5rem)] min-h-[32rem] overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-blue-50 shadow-[0_24px_60px_-30px_rgba(15,23,42,0.55)] md:flex">
      <aside className={`${is_mobile_chat_open ? 'hidden' : 'flex'} w-full flex-col border-r border-slate-200/80 bg-white/90 backdrop-blur md:flex md:w-[22rem]`}>
        <div className="border-b border-slate-200/80 px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">Conversations</h2>
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                {is_socket_connected ? <Wifi size={12} className="text-emerald-600" /> : <WifiOff size={12} className="text-amber-600" />}
                {is_socket_connected ? 'Real-time connected' : 'Offline mode (HTTP fallback)'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefreshAllData}
                disabled={is_refreshing || is_loading_conversations || is_loading_messages}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                title="Refresh"
                aria-label="Refresh conversations"
              >
                <RefreshCcw size={16} className={is_refreshing ? 'animate-spin' : ''} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleStartNewChat}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
                title="New chat"
                aria-label="Start new chat"
              >
                <MessageSquarePlus size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {is_loading_conversations ? (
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
              const is_active = conversation.conversation_id === active_conversation_id;
              const is_deleting = deleting_conversation_id === conversation.conversation_id;
              const counterpart_label =
                conversation.counterpart?.display_name ||
                conversation.counterpart?.displayName ||
                conversation.counterpart?.id ||
                'participant';
              const counterpart_id = normalizeIdentity(conversation.counterpart?.id);
              const is_counterpart_online = Boolean(counterpart_id && online_presence_by_user[counterpart_id]);
              const is_counterpart_typing = Boolean(counterpart_id && typing_indicator_by_user[counterpart_id]);

              return (
                <div
                  key={conversation.conversation_id}
                  className={`group mb-1 flex items-center gap-2 rounded-2xl border px-2 py-2 transition ${is_active
                    ? 'border-blue-200 bg-blue-50/80 shadow-sm'
                    : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => handleConversationSelect(conversation.conversation_id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="relative h-11 w-11 shrink-0 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-sm font-semibold text-white shadow-sm">
                      <div className="flex h-full w-full items-center justify-center">
                        {getInitials(counterpart_label)}
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${is_counterpart_online ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">{counterpart_label}</p>
                        <p className="shrink-0 text-[11px] text-slate-400">{formatDateTime(conversation.lastMessageAt || conversation.message_created_at)}</p>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className={`truncate text-xs ${is_counterpart_typing ? 'text-emerald-600' : 'text-slate-500'}`}>
                          {is_counterpart_typing ? 'typing...' : (conversation.message_content || conversation.lastMessage || 'No message yet')}
                        </p>
                        {(conversation.unread_count || 0) > 0 && (
                          <span className="shrink-0 rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                            {conversation.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPendingDeleteConversation(conversation)}
                    disabled={is_deleting}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                    title="Delete chat"
                    aria-label={`Delete chat with ${counterpart_label}`}
                  >
                    {is_deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      <section className={`${is_mobile_chat_open ? 'flex' : 'hidden'} min-w-0 flex-1 flex-col md:flex`}>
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
                  {getInitials(active_counterpart_label)}
                </div>
                {active_counterpart_id && (
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${active_conversation_presence_online ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                  />
                )}
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-slate-900 md:text-lg">{active_counterpart_label}</h2>
                <div className="flex items-center gap-2">
                  {active_conversation_typing ? (
                    <TypingDots className="border-none bg-emerald-50 px-2 py-1" />
                  ) : (
                    <p className="text-xs text-slate-500">{active_status_label}</p>
                  )}
                </div>
              </div>
            </div>

            {active_conversation?.conversation_id && (
              <button
                type="button"
                onClick={() => setPendingDeleteConversation(active_conversation)}
                disabled={deleting_conversation_id === active_conversation.conversation_id}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60 md:text-sm"
              >
                {deleting_conversation_id === active_conversation.conversation_id
                  ? <Loader2 size={14} className="animate-spin" />
                  : <Trash2 size={14} />}
                <span className="hidden sm:inline">Delete chat</span>
              </button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-[radial-gradient(circle_at_top_left,_rgba(191,219,254,0.4),_transparent_42%),radial-gradient(circle_at_bottom_right,_rgba(209,250,229,0.35),_transparent_42%)] px-4 py-4 md:px-6 md:py-5">
          {is_loading_messages ? (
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
                const is_mine = isOutgoingMessage(message);

                return (
                  <div
                    key={message.message_id || message.id}
                    className={`flex ${is_mine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[86%] rounded-3xl px-4 py-2.5 shadow-sm md:max-w-[72%] ${is_mine
                        ? 'rounded-br-md bg-gradient-to-br from-blue-600 to-blue-500 text-white'
                        : 'rounded-bl-md border border-white/70 bg-white text-slate-900'
                        }`}
                    >
                      {renderMessageBody(message, is_mine)}
                      <p className={`mt-1 text-[11px] ${is_mine ? 'text-blue-100' : 'text-slate-400'}`}>
                        {formatDateTime(message.created_at || (message as any).createdAt)}{is_mine ? ` ${message.is_read ? ' • Seen' : ' • Sent'}` : ''}
                      </p>
                    </div>
                  </div>
                );
              })}

              {active_conversation_typing && (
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

          {!active_conversation?.counterpart?.id && (
            <input
              value={direct_receiver_id}
              onChange={(event) => setDirectReceiverId(event.target.value)}
              placeholder="Enter receiver ID to start chat"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-blue-400 focus:outline-none"
            />
          )}

          {attached_media?.url && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-700">Attachment ready</p>
                <p className="truncate text-xs text-slate-500">{attached_media.originalName || attached_media.url}</p>
              </div>
              <button
                type="button"
                onClick={() => setAttachedMedia(null)}
                className="rounded-md p-1 text-slate-500 transition hover:bg-slate-200"
                title="Remove attachment"
                aria-label="Remove attachment"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          )}

          {is_uploading && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-blue-700">Uploading attachment... {upload_progress}%</p>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-blue-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, upload_progress))}%` }}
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
              disabled={is_uploading || is_sending}
              className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              title="Attach image or file"
              aria-label="Attach image or file"
            >
              {is_uploading ? <Loader2 size={16} className="animate-spin" /> : <Paperclip size={16} />}
              <ImagePlus size={14} />
            </button>

            <textarea
              value={draft_message}
              onChange={(event) => setDraftMessage(event.target.value)}
              onKeyDown={handleDraftMessageKeyDown}
              placeholder="Type a message"
              rows={1}
              className="min-h-[44px] max-h-32 flex-1 resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-800 focus:border-blue-400 focus:outline-none"
            />

            <button
              type="button"
              onClick={handleSendMessage}
              disabled={is_sending || is_uploading || !can_send_message}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {is_sending ? <Loader2 size={16} className="animate-spin" /> : <SendHorizontal size={16} />}
              Send
            </button>
          </div>
        </footer>
      </section>
      </div>

      <ConfirmationModal
        isOpen={Boolean(pending_delete_conversation)}
        onClose={() => !deleting_conversation_id && setPendingDeleteConversation(null)}
        onConfirm={handleConfirmDeleteConversation}
        title="Delete Conversation"
        message={`Delete chat with ${
          pending_delete_conversation?.counterpart?.display_name ||
          pending_delete_conversation?.counterpart?.displayName ||
          pending_delete_conversation?.counterpart?.id ||
          'this participant'
        }? This will permanently remove all messages in this conversation.`}
        confirmText="Delete Chat"
        variant="destructive"
        submitting={Boolean(deleting_conversation_id)}
      />
    </div>
  );
};

const MessagesPage: React.FC = () => (
  <Suspense fallback={<div className="mx-auto w-full max-w-7xl py-12 text-center text-sm text-slate-500">Loading messages...</div>}>
    <MessagesPageContent />
  </Suspense>
);

export default MessagesPage;
