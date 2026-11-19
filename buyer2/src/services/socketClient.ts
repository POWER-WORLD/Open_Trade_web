import { io, type Socket } from 'socket.io-client';

function resolveSocketOrigin(): string {
  const origin =
    process.env.NEXT_PUBLIC_API_ORIGIN ||
    process.env.NEXT_PUBLIC_SOCKET_URL ||
    process.env.NEXT_PUBLIC_BUYER_API_URL;
  if (origin) return origin.replace(/\/+$/, '').replace(/\/api$/, '');
  const base = process.env.NEXT_PUBLIC_API_BASE_URL || '';
  if (base) return base.replace(/\/+$/, '').replace(/\/api$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) return window.location.origin;
  return 'http://localhost:5002';
}

const SOCKET_PATH = process.env.NEXT_PUBLIC_SOCKET_PATH || '/socket.io';

export type SocketEventHandler<T = unknown> = (data: T) => void;

let socket: Socket | null = null;
let activeToken: string | null = null;

// Registry of active listeners across reconnection cycles and late-binding instances
const registeredListeners = new Map<string, Set<SocketEventHandler<unknown>>>();

function bindRegisteredListeners(targetSocket: Socket): void {
  registeredListeners.forEach((handlers, eventName) => {
    handlers.forEach((handler) => {
      targetSocket.off(eventName, handler as (...args: unknown[]) => void);
      targetSocket.on(eventName, handler as (...args: unknown[]) => void);
    });
  });
}

function createSocket(token: string): Socket {
  const instance = io(resolveSocketOrigin(), {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: {
      token,
    },
  });

  bindRegisteredListeners(instance);
  return instance;
}

export function getSocket(): Socket | null {
  return socket;
}

export function isSocketConnected(): boolean {
  return Boolean(socket?.connected);
}

export function connectSocket(token: string): Socket | null {
  if (typeof window === 'undefined') {
    return null;
  }

  if (!token) {
    return null;
  }

  if (!socket) {
    activeToken = token;
    socket = createSocket(token);
    socket.connect();
    return socket;
  }

  if (activeToken !== token) {
    activeToken = token;
    socket.auth = {
      token,
    };

    if (socket.connected) {
      socket.disconnect();
    }

    bindRegisteredListeners(socket);
    socket.connect();
    return socket;
  }

  if (!socket.connected) {
    socket.connect();
  }

  return socket;
}

export function disconnectSocket(clearRegistry = false): void {
  if (!socket) {
    if (clearRegistry) {
      registeredListeners.clear();
    }
    return;
  }

  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
  activeToken = null;

  if (clearRegistry) {
    registeredListeners.clear();
  }
}

/**
 * Registers an event listener on the socket with reference tracking.
 * If the socket reconnects or is instantiated later, the listener is preserved.
 *
 * @returns An unsubscription function that removes the listener and cleans up references.
 */
export function onSocketEvent<T = unknown>(eventName: string, handler: SocketEventHandler<T>): () => void {
  let eventSet = registeredListeners.get(eventName);
  if (!eventSet) {
    eventSet = new Set();
    registeredListeners.set(eventName, eventSet);
  }
  eventSet.add(handler as SocketEventHandler<unknown>);

  if (socket) {
    socket.on(eventName, handler as (...args: unknown[]) => void);
  }

  return () => {
    offSocketEvent(eventName, handler);
  };
}

/**
 * Removes a specific event listener or all listeners for an event.
 */
export function offSocketEvent<T = unknown>(eventName: string, handler?: SocketEventHandler<T>): void {
  if (handler) {
    const eventSet = registeredListeners.get(eventName);
    if (eventSet) {
      eventSet.delete(handler as SocketEventHandler<unknown>);
      if (eventSet.size === 0) {
        registeredListeners.delete(eventName);
      }
    }
    socket?.off(eventName, handler as (...args: unknown[]) => void);
  } else {
    registeredListeners.delete(eventName);
    socket?.off(eventName);
  }
}

/**
 * Removes all active socket listeners from both the socket instance and internal registry.
 */
export function removeAllSocketListeners(): void {
  registeredListeners.clear();
  socket?.removeAllListeners();
}

export interface SocketSubscriptionScope {
  on<T = unknown>(eventName: string, handler: SocketEventHandler<T>): () => void;
  off<T = unknown>(eventName: string, handler?: SocketEventHandler<T>): void;
  unsubscribeAll(): void;
  dispose(): void;
}

/**
 * Creates an isolated subscription scope. All listeners registered through this scope
 * can be unsubscribed in a single call, preventing memory leaks when views unmount.
 */
export function createSocketSubscriptionScope(): SocketSubscriptionScope {
  const unsubscribers = new Set<() => void>();
  let isDisposed = false;

  return {
    on<T = unknown>(eventName: string, handler: SocketEventHandler<T>): () => void {
      if (isDisposed) {
        return () => {};
      }

      const unsubscribe = onSocketEvent(eventName, handler);
      const scopedUnsubscribe = () => {
        unsubscribers.delete(scopedUnsubscribe);
        unsubscribe();
      };

      unsubscribers.add(scopedUnsubscribe);
      return scopedUnsubscribe;
    },

    off<T = unknown>(eventName: string, handler?: SocketEventHandler<T>): void {
      offSocketEvent(eventName, handler);
    },

    unsubscribeAll(): void {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      unsubscribers.clear();
    },

    dispose(): void {
      isDisposed = true;
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      unsubscribers.clear();
    },
  };
}

export function emitWithAck<T = unknown>(
  eventName: string,
  payload: unknown,
  timeoutMs = 7000,
): Promise<{ ok: boolean; data?: T; error?: { message: string } }> {
  if (!socket || !socket.connected) {
    return Promise.resolve({
      ok: false,
      error: {
        message: 'Socket is not connected.',
      },
    });
  }

  return new Promise((resolve) => {
    let hasTimedOut = false;
    const timeout = window.setTimeout(() => {
      hasTimedOut = true;
      resolve({
        ok: false,
        error: {
          message: 'Socket acknowledgment timeout.',
        },
      });
    }, timeoutMs);

    socket?.emit(eventName, payload, (response: { ok: boolean; data?: T; error?: { message: string } }) => {
      if (hasTimedOut) return;
      window.clearTimeout(timeout);
      resolve(response);
    });
  });
}
