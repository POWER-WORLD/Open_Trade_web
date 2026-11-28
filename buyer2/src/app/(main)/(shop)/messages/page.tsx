"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  Suspense,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';

import { AccountPageShell } from '@/components/account/AccountPageShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ResponseAlert } from '@/components/ui/ResponseAlert';
import { MessagesSkeleton } from '@/components/ui/SkeletonLoader';
import { useAuthContext } from '@/contexts/AuthContext';
import { buyerApi } from '@/services/api';
import { uploadFileDirectToCloudinary } from '@/services/cloudinaryUpload';
import { communicationService } from '@/services/communicationService';
import {
  connectSocket,
  emitWithAck,
  isSocketConnected,
} from '@/services/socketClient';
import { AppIcon } from "@/components/ui/AppIcon";
import { shouldUnoptimizeImage } from "@/utils/imageSource";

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
  conversation_id: string;
  senderId: string;
  receiverId: string;
  clientMessageId: string | null;
  message_content: string;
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

const PRODUCT_QUICK_INQUIRIES = [
  '📦 Is this item currently in stock and ready to ship?',
  '🚚 When is the earliest estimated delivery date?',
  '🏷️ Do you offer discounts for volume or bulk orders?',
  '🛡️ What is the warranty and return guarantee policy?',
  '💬 Can you provide more details/specs for this item?',
];

const SERVICE_QUICK_INQUIRIES = [
  '📅 What is your earliest availability for this service?',
  '📋 What is included in this service plan/package?',
  '🛠️ Can this service be customized to my requirements?',
  '⏱️ How long does this service typically take to complete?',
  '📍 Do you cover my location for this service?',
];

const INQUIRY_QUICK_INQUIRIES = [
  '❓ Could you please share an update on this inquiry?',
  '✅ Thank you, this resolves my issue completely.',
  '📝 I would like to provide more details about this inquiry.',
  '⚡ Could we expedite this request if possible?',
];

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg', '.avif'];

function formatIdentity(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toUpperCase();
}

function buildParticipantsKey(left: string, right: string): string {
  return [formatIdentity(left), formatIdentity(right)].sort().join('::');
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

  const trimmedText = message.message_content.trim();

  if (isLikelyImageUrl(trimmedText)) {
    return trimmedText;
  }

  return null;
}

function toMessageItem(raw: LooseObject): MessageItem {
  const rawId = String(raw?.id || raw?.message_id || '');
  const rawConversationId = String(raw?.conversation_id || raw?.message_conversation_id || '');
  const rawSenderId = formatIdentity(raw?.senderId || raw?.message_sender_id || raw?.sender_id);
  const rawReceiverId = formatIdentity(raw?.receiverId || raw?.message_receiver_id || raw?.receiver_id);
  const rawClientMessageId = raw?.clientMessageId || raw?.client_message_id ? String(raw.clientMessageId || raw.client_message_id) : null;
  const rawContent = String(raw?.message_content || raw?.content || '');
  const rawType = String(raw?.messageType || raw?.message_type || 'text');
  const rawMedia = (raw?.media || raw?.message_media || null) as MessageItem['media'];
  const rawContext = (raw?.context || null) as MessageItem['context'];
  const rawIsRead = Boolean(raw?.isRead !== undefined ? raw?.isRead : (raw?.message_is_read !== undefined ? raw?.message_is_read : raw?.is_read));
  const rawDeliveryStatus = String(raw?.deliveryStatus || raw?.delivery_status || 'sent');
  const rawDeliveredAt = raw?.deliveredAt || raw?.delivered_at ? String(raw.deliveredAt || raw.delivered_at) : null;
  const rawSeenAt = raw?.seenAt || raw?.seen_at ? String(raw.seenAt || raw.seen_at) : null;
  const rawCreatedAt = String(raw?.createdAt || raw?.created_at || raw?.message_created_at || new Date().toISOString());
  const rawUpdatedAt = String(raw?.updatedAt || raw?.updated_at || raw?.message_updated_at || new Date().toISOString());

  return {
    id: rawId,
    conversation_id: rawConversationId,
    senderId: rawSenderId,
    receiverId: rawReceiverId,
    clientMessageId: rawClientMessageId,
    message_content: rawContent,
    messageType: rawType,
    media: rawMedia,
    context: rawContext,
    isRead: rawIsRead,
    deliveryStatus: rawDeliveryStatus,
    deliveredAt: rawDeliveredAt,
    seenAt: rawSeenAt,
    createdAt: rawCreatedAt,
    updatedAt: rawUpdatedAt,
  };
}

function toConversationSummary(raw: LooseObject): ConversationSummary {
  const preferences = (raw?.preferences ?? {}) as LooseObject;
  const rawId = String(raw?.id || raw?.conversation_id || raw?.message_conversation_id || '');
  const rawParticipants = Array.isArray(raw?.participants)
    ? raw.participants.map((participant: unknown) => formatIdentity(participant))
    : [];
  const rawKey = String(raw?.participantsKey || raw?.participants_key || '');
  const rawCounterpartId = formatIdentity(raw?.counterpartId || raw?.counterpart_id || (raw?.counterpart as LooseObject)?.id);
  const rawCounterpartProfile = (raw?.counterpartProfile || raw?.counterpart_profile || raw?.counterpart || {}) as LooseObject;

  return {
    id: rawId,
    participants: rawParticipants,
    participantsKey: rawKey,
    counterpartId: rawCounterpartId,
    counterpartProfile: {
      displayName: String(rawCounterpartProfile?.displayName || rawCounterpartProfile?.display_name || ''),
      avatar: String(rawCounterpartProfile?.avatar || rawCounterpartProfile?.avatarUrl || ''),
      role: String(rawCounterpartProfile?.role || 'seller'),
      statusText: String(rawCounterpartProfile?.statusText || rawCounterpartProfile?.status_text || ''),
    },
    preferences: {
      pinned: Boolean(preferences.pinned),
      muted: Boolean(preferences.muted),
      archived: Boolean(preferences.archived),
      lastReadAt: preferences.lastReadAt || preferences.last_read_at ? String(preferences.lastReadAt || preferences.last_read_at) : null,
    },
    lastMessage: String(raw?.lastMessage || raw?.message_content || raw?.content || ''),
    lastMessageType: String(raw?.lastMessageType || raw?.message_type || 'text'),
    lastMessageSenderId: formatIdentity(raw?.lastMessageSenderId || raw?.message_sender_id || raw?.sender_id),
    lastMessageAt: String(raw?.lastMessageAt || raw?.message_created_at || raw?.updatedAt || new Date().toISOString()),
    unreadCount: Number(raw?.unreadCount !== undefined ? raw.unreadCount : (raw?.unread_count !== undefined ? raw.unread_count : 0)),
  };
}

interface ConversationListItemProps {
  conversation: ConversationSummary;
  isActive: boolean;
  isOnline: boolean;
  onSelect: (id: string) => void;
}

const ConversationListItem = React.memo(function ConversationListItem({
  conversation,
  isActive,
  isOnline,
  onSelect,
}: ConversationListItemProps) {
  const handleClick = useCallback(() => {
    onSelect(conversation.id);
  }, [conversation.id, onSelect]);

  const conversationName = useMemo(() => buildConversationName(conversation), [conversation]);

  const formattedTime = useMemo(() => {
    return new Date(conversation.lastMessageAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [conversation.lastMessageAt]);

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`w-full border-b border-slate-100 px-4 py-3 text-left transition ${
        isActive ? 'bg-amber-50' : 'bg-white hover:bg-slate-50'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="line-clamp-1 text-sm font-semibold text-slate-900">
            {conversationName}
          </p>
          <p className="line-clamp-1 text-xs text-slate-500">{conversation.lastMessage || 'No messages yet'}</p>
          <p className="mt-1 text-[11px] text-slate-400">
            {isOnline ? 'Online' : 'Offline'}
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
            {formattedTime}
          </span>
        </div>
      </div>
    </button>
  );
});

function MessagesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useMemo(() => searchParams ?? new URLSearchParams(), [searchParams]);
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
  const [activeInquiryContext, setActiveInquiryContext] = useState<PendingContext | null>(null);
  const [addingToCartId, setAddingToCartId] = useState<string | null>(null);

  const typingTimeoutsRef = useRef<Record<string, number>>({});
  const localTypingStopRef = useRef<number | null>(null);
  const contextRef = useRef<PendingContext | null>(null);
  const conversationsRef = useRef<ConversationSummary[]>([]);
  const activeConversationIdRef = useRef('');
  const primaryActorIdRef = useRef('');
  const mergeConversationRef = useRef<((incomingRaw: LooseObject, incomingMessage?: MessageItem) => void) | null>(null);
  const markActiveConversationReadRef = useRef<((conversation_id: string) => Promise<void>) | null>(null);
  const silentSyncRef = useRef<(() => Promise<void>) | null>(null);
  const messagesAbortControllerRef = useRef<AbortController | null>(null);
  const conversationsAbortControllerRef = useRef<AbortController | null>(null);

  const directReceiverId = formatIdentity(params.get('receiver_id') || params.get('seller_id') || params.get('shop_id'));
  const requestedConversationId = String(params.get('conversation_id') || '');

  const pendingContext = useMemo<PendingContext | null>(() => {
    const entityType = String(params.get('context_type') || '').trim();
    const entityId = String(params.get('context_id') || params.get('inquiry_id') || params.get('shop_id') || params.get('provider_id') || '').trim();

    if (!entityType || !entityId) {
      return null;
    }

    return {
      entityType,
      entityId,
      title: String(params.get('contextTitle') || params.get('title') || '').trim() || undefined,
      subtitle: String(params.get('contextSubtitle') || params.get('subtitle') || '').trim() || undefined,
      imageUrl: String(params.get('contextImage') || params.get('imageUrl') || params.get('thumbnailUrl') || '').trim() || undefined,
      url: String(params.get('contextUrl') || params.get('url') || '').trim() || undefined,
    };
  }, [params]);

  useEffect(() => {
    if (pendingContext) {
      setActiveInquiryContext(pendingContext);
      contextRef.current = pendingContext;
    }
  }, [pendingContext]);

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
      return (
        label.includes(query) ||
        conversation.lastMessage.toLowerCase().includes(query) ||
        conversation.counterpartId.toLowerCase().includes(query)
      );
    });
  }, [conversations, conversationSearch]);

  const counterpartId = activeConversation?.counterpartId || directReceiverId;

  const handleInChatAddToCart = async (itemContext: MessageItem['context']) => {
    if (!itemContext?.entityId) return;
    setAddingToCartId(itemContext.entityId);
    setError('');
    setSuccess('');
    try {
      const priceMatch = (itemContext.subtitle || '').match(/[\d,.]+/);
      const parsedPrice = priceMatch ? parseFloat(priceMatch[0].replace(/,/g, '')) : 0;

      await buyerApi.addCartItem({
        item_type: itemContext.entityType === 'service' ? 'service' : 'product',
        item_id: itemContext.entityId,
        title: itemContext.title || 'Inquired Item',
        price: parsedPrice || 1,
        currency: 'USD',
        quantity: 1,
        thumbnail: itemContext.imageUrl || '',
      });
      setSuccess(`Added "${itemContext.title || 'item'}" to your cart.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add item to cart.');
    } finally {
      setAddingToCartId(null);
    }
  };

  const handleInChatBuyNow = (itemContext: MessageItem['context']) => {
    if (!itemContext?.entityId) return;
    const priceMatch = (itemContext.subtitle || '').match(/[\d,.]+/);
    const parsedPrice = priceMatch ? priceMatch[0].replace(/,/g, '') : '0';

    const checkoutParams = new URLSearchParams({
      buy_now: 'true',
      product_id: itemContext.entityId,
      title: itemContext.title || '',
      thumbnail: itemContext.imageUrl || '',
      price: parsedPrice,
      seller_id: counterpartId || '',
    });
    router.push(`/checkout?${checkoutParams.toString()}`);
  };

  const resetRemoteTyping = useCallback((conversation_id: string) => {
    setTypingByConversation((previous) => {
      if (!previous[conversation_id]) {
        return previous;
      }

      const next = { ...previous };
      delete next[conversation_id];
      return next;
    });
  }, []);

  const markActiveConversationRead = useCallback(
    async (conversation_id: string) => {
      if (!conversation_id || !token) {
        return;
      }

      const socketRead = socketReady
        ? await emitWithAck('messages:read', {
            message_conversation_id: conversation_id,
            conversation_id,
            reader_id: primaryActorId,
            readerId: primaryActorId,
          })
        : { ok: false };

      if (!socketRead?.ok) {
        await communicationService.markConversationRead(conversation_id);
      }

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === conversation_id
            ? {
                ...conversation,
                unreadCount: 0,
              }
            : conversation,
        ),
      );

      setMessages((previous) =>
        previous.map((message) =>
          actorIds.includes(formatIdentity(message.receiverId))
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
          conversation.id === incoming.id ||
          conversation.participantsKey === incoming.participantsKey ||
          (Boolean(incoming.counterpartId) &&
            formatIdentity(conversation.counterpartId) === formatIdentity(incoming.counterpartId)),
      );

      const next = [...previous];

      if (index >= 0) {
        const current = next[index];
        const unreadIncrement =
          incomingMessage &&
          actorIds.includes(formatIdentity(incomingMessage.receiverId)) &&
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
          actorIds.includes(formatIdentity(incomingMessage.receiverId)) &&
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
    async (conversation_id: string, pageNumber: number, append = false, silent = false) => {
      if (!conversation_id || !token) {
        return;
      }

      if (messagesAbortControllerRef.current) {
        messagesAbortControllerRef.current.abort();
      }
      const controller = new AbortController();
      messagesAbortControllerRef.current = controller;

      if (!silent) {
        setIsLoadingMessages(true);
      }

      try {
        const response = await communicationService.getMessages(
          conversation_id,
          {
            page: pageNumber,
            limit: 30,
            q: messageSearch || undefined,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) {
          return;
        }

        const payload = response?.data;
        const incoming = Array.isArray(payload?.messages)
          ? payload.messages.map((item: unknown) => toMessageItem(item as LooseObject))
          : [];

        setMessages((previous) =>
          append ? dedupeMessages([...incoming, ...previous]) : dedupeMessages(incoming),
        );

        if (payload?.conversation) {
          mergeConversation(payload.conversation as LooseObject);
        }

        setHasMore(Boolean(payload?.hasMore));
        setPage(pageNumber);
      } catch (requestError) {
        if (!silent && !controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load messages.');
        }
      } finally {
        if (!silent && !controller.signal.aborted) {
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

      if (conversationsAbortControllerRef.current) {
        conversationsAbortControllerRef.current.abort();
      }
      const controller = new AbortController();
      conversationsAbortControllerRef.current = controller;

      if (!silent) {
        setIsLoadingConversations(true);
      }

      try {
        const response = await communicationService.getConversations(
          primaryActorId,
          {
            search: conversationSearch || undefined,
            unreadOnly: filterMode === 'unread' ? true : undefined,
            archived: filterMode === 'archived' ? true : undefined,
          },
          { signal: controller.signal },
        );

        if (controller.signal.aborted) {
          return;
        }

        const payload = response?.data;
        const incoming = Array.isArray(payload?.items)
          ? payload.items.map((item: unknown) => toConversationSummary(item as LooseObject))
          : [];

        const deduplicatedIncoming: ConversationSummary[] = [];
        const seenCounterparts = new Set<string>();

        incoming.forEach((conv: ConversationSummary) => {
          const cId = formatIdentity(conv.counterpartId);
          if (cId && seenCounterparts.has(cId)) {
            return;
          }
          if (cId) {
            seenCounterparts.add(cId);
          }
          deduplicatedIncoming.push(conv);
        });

        let nextConversations = sortConversations(deduplicatedIncoming);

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
          const pairKey = directReceiverId ? buildParticipantsKey(primaryActorId, directReceiverId) : '';
          const matchByReceiver = directReceiverId
            ? nextConversations.find(
                (conversation) =>
                  conversation.counterpartId === directReceiverId ||
                  conversation.participantsKey === pairKey ||
                  conversation.id === pairKey,
              )
            : null;

          const currentActiveId = activeConversationIdRef.current;
          const preferredId =
            requestedConversationId ||
            matchByReceiver?.id ||
            currentActiveId ||
            nextConversations[0].id;

          const resolved = nextConversations.find(
            (conversation) => conversation.id === preferredId || conversation.participantsKey === preferredId,
          );
          const nextId = resolved?.id || nextConversations[0].id;

          if (nextId !== currentActiveId) {
            setActiveConversationId(nextId);
          }
        }
      } catch (requestError) {
        if (!silent && !controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load conversations.');
        }
      } finally {
        if (!silent && !controller.signal.aborted) {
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

    return () => {
      conversationsAbortControllerRef.current?.abort();
    };
  }, [loading, token, primaryActorId, loadConversations]);

  useEffect(() => {
    if (!activeConversationId || !token) {
      return;
    }

    void loadMessages(activeConversationId, 1);
    void markActiveConversationRead(activeConversationId);

    return () => {
      messagesAbortControllerRef.current?.abort();
    };
  }, [activeConversationId, token, loadMessages, markActiveConversationRead]);

  // Clean unmount of all in-flight controllers
  useEffect(() => {
    return () => {
      conversationsAbortControllerRef.current?.abort();
      messagesAbortControllerRef.current?.abort();
    };
  }, []);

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
      const currentActiveConv = conversationsRef.current.find((c) => c.id === currentActiveConversationId);
      const isForActiveThread =
        Boolean(currentActiveConversationId && incomingMessage.conversation_id === currentActiveConversationId) ||
        Boolean(
          currentActiveConv &&
            incomingMessage.senderId &&
            formatIdentity(incomingMessage.senderId) === formatIdentity(currentActiveConv.counterpartId)
        ) ||
        Boolean(
          !currentActiveConversationId &&
            directReceiverId &&
            incomingMessage.senderId &&
            formatIdentity(incomingMessage.senderId) === formatIdentity(directReceiverId)
        );

      if (isForActiveThread) {
        if (!activeConversationIdRef.current && incomingMessage.conversation_id) {
          setActiveConversationId(incomingMessage.conversation_id);
          activeConversationIdRef.current = incomingMessage.conversation_id;
        }

        setMessages((previous) => dedupeMessages([...previous, incomingMessage]));

        const markRead = markActiveConversationReadRef.current;
        if (markRead && incomingMessage.conversation_id) {
          void markRead(incomingMessage.conversation_id);
        }
      }
    };

    const handleReadReceipt = (payload: LooseObject) => {
      const conv_id = payload?.conversation_id;
      if (!conv_id) {
        return;
      }

      const currentActiveConversationId = activeConversationIdRef.current;
      const currentPrimaryActorId = primaryActorIdRef.current;

      if (conv_id === currentActiveConversationId) {
        setMessages((previous) =>
          previous.map((message) => {
            if (formatIdentity(message.senderId) !== formatIdentity(currentPrimaryActorId)) {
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
          conversation.id === conv_id
            ? {
                ...conversation,
                unreadCount: 0,
              }
            : conversation,
        ),
      );
    };

    const handleTyping = (payload: LooseObject) => {
      const conv_id = payload?.message_conversation_id || payload?.conversation_id;
      const sender_id = payload?.message_sender_id || payload?.sender_id || payload?.senderId;
      if (!conv_id || !sender_id) {
        return;
      }

      const conversation_id = String(conv_id);
      const isTypingActive = Boolean(payload?.is_typing !== undefined ? payload.is_typing : payload?.isTyping);

      if (!isTypingActive) {
        resetRemoteTyping(conversation_id);
        return;
      }

      setTypingByConversation((previous) => ({
        ...previous,
        [conversation_id]: {
          senderId: formatIdentity(sender_id),
        },
      }));

      const existingTimeout = typingTimeoutsRef.current[conversation_id];
      if (existingTimeout) {
        window.clearTimeout(existingTimeout);
      }

      typingTimeoutsRef.current[conversation_id] = window.setTimeout(() => {
        resetRemoteTyping(conversation_id);
      }, 3500);
    };

    const handlePresence = (payload: LooseObject) => {
      const pId = payload?.participant_id || payload?.participantId;
      if (!pId) {
        return;
      }

      const participantId = formatIdentity(pId);

      setOnlineMap((previous) => ({
        ...previous,
        [participantId]: Boolean(payload.online),
      }));
    };

    const handlePresenceSnapshot = (payload: LooseObject) => {
      const rawIds = payload?.online_ids || payload?.onlineIds;
      const ids = Array.isArray(rawIds)
        ? rawIds.map((id: unknown) => formatIdentity(id))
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
    };
  }, [
    token,
    loading,
    resetRemoteTyping,
    directReceiverId,
  ]);

  useEffect(() => {
    let lastSyncedAt = Date.now();
    const FOCUS_SYNC_COOLDOWN_MS = 15000;

    const triggerThrottledSync = () => {
      const now = Date.now();
      if (now - lastSyncedAt < FOCUS_SYNC_COOLDOWN_MS) {
        return;
      }
      lastSyncedAt = now;
      void silentSyncRef.current?.();
    };

    const onFocus = () => {
      triggerThrottledSync();
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerThrottledSync();
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const emitTypingChange = useCallback(
    (isTyping: boolean) => {
      if (!activeConversationId || !primaryActorId || !counterpartId || !isSocketConnected()) {
        return;
      }

      void emitWithAck('messages:typing', {
        message_conversation_id: activeConversationId,
        conversation_id: activeConversationId,
        message_sender_id: primaryActorId,
        sender_id: primaryActorId,
        senderId: primaryActorId,
        message_receiver_id: counterpartId,
        receiver_id: counterpartId,
        receiverId: counterpartId,
        is_typing: isTyping,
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
    const chosenContext = activeInquiryContext || contextRef.current || null;

    const optimisticMessage: MessageItem = {
      id: clientMessageId,
      conversation_id: activeConversationId,
      senderId: primaryActorId,
      receiverId: counterpartId,
      clientMessageId,
      message_content: trimmed,
      messageType: attachedMedia
        ? attachedMedia.mimeType?.startsWith('image/')
          ? 'image'
          : 'file'
        : 'text',
      media: attachedMedia,
      context: chosenContext,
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
        message_sender_id: primaryActorId,
        sender_id: primaryActorId,
        senderId: primaryActorId,
        message_receiver_id: counterpartId,
        receiver_id: counterpartId,
        receiverId: counterpartId,
        message_content: trimmed,
        message_type: optimisticMessage.messageType,
        messageType: optimisticMessage.messageType,
        media: attachedMedia || undefined,
        message_media: attachedMedia || undefined,
        context: chosenContext
          ? {
              entity_type: chosenContext.entityType,
              entity_id: chosenContext.entityId,
              title: chosenContext.title,
              subtitle: chosenContext.subtitle,
              imageUrl: chosenContext.imageUrl,
              url: chosenContext.url,
            }
          : undefined,
        client_message_id: clientMessageId,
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
        const convObj = serverResult.conversation as LooseObject;
        mergeConversation(convObj, serverMessage);
        const newConvId = String(convObj.id || convObj.conversation_id || '');
        if (newConvId && !activeConversationIdRef.current) {
          setActiveConversationId(newConvId);
          activeConversationIdRef.current = newConvId;
        }
      }

      setSuccess('Message sent.');
      setActiveInquiryContext(null);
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
    activeInquiryContext,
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

  const handleSelectConversation = useCallback((id: string) => {
    setActiveConversationId(id);
    setMobilePane('chat');
  }, []);

  const typingIndicator = typingByConversation[activeConversationId];

  return (
    <RequireAuth>
      <AccountPageShell
        title="Messages"
        subtitle="Real-time conversation center with live delivery state, quick replies, attachment sharing, and resilient socket + HTTP fallback."
      >
        <ResponseAlert message={error} variant="error" />
        <ResponseAlert message={success} variant="success" />

        {/* Smart Communication Tri-Pillar Switcher */}
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
          <Link
            href="/messages"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs transition"
          >
            <AppIcon name="comments" className="text-sm" />
            <span>Live Chat</span>
          </Link>

          <Link
            href="/notifications"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            <AppIcon name="bell" className="text-sm" />
            <span>Notifications</span>
          </Link>

          <Link
            href="/inquiries"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            <AppIcon name="circle-question" className="text-amber-500 text-sm" />
            <span>Customer Queries</span>
          </Link>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col lg:flex-row">
            <aside
              className={`w-full border-b border-slate-200 lg:w-[360px] lg:border-b-0 lg:border-r ${
                mobilePane === 'chat' ? 'hidden lg:block' : 'block'
              }`}
            >
              <div className="space-y-3 border-b border-slate-200 bg-slate-50 p-4">
                <div className="relative">
                  <AppIcon name="magnifying-glass" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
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
                  <div className="p-3">
                    <div className="h-64 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
                  </div>
                ) : filteredConversations.length === 0 ? (
                  <p className="p-4 text-sm text-slate-500">No conversations found.</p>
                ) : (
                  filteredConversations.map((conversation) => {
                    const isActive = conversation.id === activeConversationId;
                    const online = Boolean(onlineMap[conversation.counterpartId]);

                    return (
                      <ConversationListItem
                        key={conversation.id}
                        conversation={conversation}
                        isActive={isActive}
                        isOnline={online}
                        onSelect={handleSelectConversation}
                      />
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
                            <AppIcon name="arrow-left" className="text-xs" />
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
                      <AppIcon name="magnifying-glass" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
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
                      <div className="h-72 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
                    ) : messages.length === 0 ? (
                      <p className="text-sm text-slate-500">No messages yet. Say hello to start.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {messages.map((message) => {
                          const mine = formatIdentity(message.senderId) === formatIdentity(primaryActorId);
                          const imageUrl = getMessageImageUrl(message);
                          const hideTextUrl =
                            Boolean(imageUrl) &&
                            message.message_content.trim().toLowerCase() === String(imageUrl).trim().toLowerCase();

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
                                <div
                                  className={`mb-2.5 overflow-hidden rounded-xl border p-2.5 transition-shadow ${
                                    mine
                                      ? 'border-white/20 bg-white/10 text-white shadow-inner'
                                      : 'border-slate-200 bg-slate-50/90 text-slate-900 shadow-sm'
                                  }`}
                                >
                                  <div className="flex items-start gap-2.5">
                                    {message.context.imageUrl ? (
                                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-black/10">
                                        <Image
                                          src={message.context.imageUrl}
                                          alt={message.context.title}
                                          fill
                                          sizes="56px"
                                          className="object-cover"
                                          unoptimized
                                        />
                                      </div>
                                    ) : (
                                      <div
                                        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-lg ${
                                          mine ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                                        }`}
                                      >
                                        <AppIcon
                                          name={`fa-solid ${
                                            message.context.entityType === 'service'
                                              ? 'fa-concierge-bell'
                                              : 'fa-box-open'
                                          } text-lg`} />
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                            message.context.entityType === 'service'
                                              ? mine
                                                ? 'bg-amber-500/30 text-amber-200'
                                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                                              : message.context.entityType === 'inquiry'
                                              ? mine
                                                ? 'bg-amber-500/30 text-amber-200'
                                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                                              : mine
                                              ? 'bg-emerald-500/30 text-emerald-200'
                                              : 'bg-emerald-100 text-emerald-700'
                                          }`}
                                        >
                                          {message.context.entityType === 'service'
                                            ? 'Service'
                                            : message.context.entityType === 'inquiry'
                                            ? 'Query Ticket'
                                            : 'Product'}
                                        </span>
                                      </div>
                                      <p className="mt-0.5 line-clamp-1 text-xs font-bold leading-tight">
                                        {message.context.title}
                                      </p>
                                      {message.context.subtitle ? (
                                        <p
                                          className={`line-clamp-1 text-[11px] font-medium ${
                                            mine ? 'text-amber-300' : 'text-primary'
                                          }`}
                                        >
                                          {message.context.subtitle}
                                        </p>
                                      ) : null}
                                    </div>
                                  </div>

                                  {message.context.entityId ? (
                                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/15 dark:border-slate-200">
                                      {message.context.entityType === 'service' ? (
                                        <a
                                          href={`/services/${message.context.entityId}`}
                                          target="_blank"
                                          rel="noreferrer"
                                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                                            mine
                                              ? 'bg-white/20 text-white hover:bg-white/30'
                                              : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                                          }`}
                                        >
                                          <AppIcon name="arrow-up-right-from-square" className="text-[10px]" />
                                          View Service
                                        </a>
                                      ) : message.context.entityType === 'inquiry' ? (
                                        <a
                                          href={`/inquiries?id=${message.context.entityId}`}
                                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                                            mine
                                              ? 'bg-white/20 text-white hover:bg-white/30'
                                              : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                          }`}
                                        >
                                          <AppIcon name="circle-info" className="text-[10px]" />
                                          View Query Ticket
                                        </a>
                                      ) : (
                                        <>
                                          <a
                                            href={`/products/${message.context.entityId}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                                              mine
                                                ? 'bg-white/20 text-white hover:bg-white/30'
                                                : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                                            }`}
                                          >
                                            <AppIcon name="eye" className="text-[10px]" />
                                            View
                                          </a>
                                          <button
                                            type="button"
                                            disabled={addingToCartId === message.context.entityId}
                                            onClick={() => void handleInChatAddToCart(message.context)}
                                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                                              mine
                                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                                : 'bg-primary text-white hover:bg-primary/90'
                                            }`}
                                          >
                                            {addingToCartId === message.context.entityId ? (
                                              <AppIcon name="spinner" spin className="text-[10px]" />
                                            ) : (
                                              <AppIcon name="cart-plus" className="text-[10px]" />
                                            )}
                                            Add to Cart
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleInChatBuyNow(message.context)}
                                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                                              mine
                                                ? 'bg-emerald-500 text-white hover:bg-emerald-400'
                                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                            }`}
                                          >
                                            <AppIcon name="bolt" className="text-[10px]" />
                                            Buy Now
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  ) : null}
                                </div>
                              ) : null}

                              {imageUrl ? (
                                <a href={imageUrl} target="_blank" rel="noreferrer" className="mt-1 block overflow-hidden rounded-xl">
                                  <Image
                                    src={imageUrl}
                                    alt={message.media?.originalName || 'Shared image'}
                                    width={480}
                                    height={320}
                                    className="max-h-64 w-auto max-w-full rounded-xl object-cover"
                                    unoptimized={shouldUnoptimizeImage(imageUrl)}
                                  />
                                </a>
                              ) : null}

                              {message.message_content && !hideTextUrl ? (
                                <p className="whitespace-pre-wrap leading-relaxed">{message.message_content}</p>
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
                                  <AppIcon name="paperclip" />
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
                    {/* Floating Attached Inquiry Context Banner */}
                    {activeInquiryContext?.title ? (
                      <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-amber-50/80 p-2.5 shadow-sm">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {activeInquiryContext.imageUrl ? (
                            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-amber-200">
                              <Image
                                src={activeInquiryContext.imageUrl}
                                alt={activeInquiryContext.title}
                                fill
                                sizes="40px"
                                className="object-cover"
                                unoptimized
                              />
                            </div>
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-200 text-amber-900 text-xs">
                              <AppIcon
                                name={`fa-solid ${
                                  activeInquiryContext.entityType === 'service'
                                    ? 'fa-concierge-bell'
                                    : 'fa-box'
                                }`} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                              Attached to your next message
                            </p>
                            <p className="line-clamp-1 text-xs font-bold text-slate-800">
                              {activeInquiryContext.title}
                            </p>
                            {activeInquiryContext.subtitle ? (
                              <p className="text-[11px] font-medium text-primary">
                                {activeInquiryContext.subtitle}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveInquiryContext(null);
                            contextRef.current = null;
                          }}
                          className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          title="Detach item inquiry from next message"
                        >
                          <AppIcon name="xmark" className="mr-1 text-slate-400" />
                          Detach
                        </button>
                      </div>
                    ) : null}

                    {/* Dynamic Quick Inquiry Chips */}
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {(activeInquiryContext?.entityType === 'product'
                        ? PRODUCT_QUICK_INQUIRIES
                        : activeInquiryContext?.entityType === 'service'
                        ? SERVICE_QUICK_INQUIRIES
                        : activeInquiryContext?.entityType === 'inquiry'
                        ? INQUIRY_QUICK_INQUIRIES
                        : QUICK_REPLIES
                      ).map((reply) => (
                        <button
                          key={reply}
                          type="button"
                          onClick={() => {
                            setDraftMessage((previous) => (previous.trim() ? `${previous}\n${reply}` : reply));
                          }}
                          className="group inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-primary/40 hover:bg-amber-50 hover:text-primary transition"
                        >
                          <span className="text-[10px] opacity-60 group-hover:opacity-100">💬</span>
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
                        <AppIcon name="paperclip" className="text-xs" />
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

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <AccountPageShell
          title="Messages"
          subtitle="Real-time communication with sellers, support, and service providers."
        >
          <MessagesSkeleton />
        </AccountPageShell>
      }
    >
      <MessagesPageContent />
    </Suspense>
  );
}

