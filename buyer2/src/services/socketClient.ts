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

let socket: Socket | null = null;
let activeToken: string | null = null;

function createSocket(token: string): Socket {
  return io(resolveSocketOrigin(), {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: {
      token,
    },
  });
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

    socket.connect();
    return socket;
  }

  if (!socket.connected) {
    socket.connect();
  }

  return socket;
}

export function disconnectSocket(): void {
  if (!socket) {
    return;
  }

  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
  activeToken = null;
}

export function onSocketEvent<T = unknown>(eventName: string, handler: (data: T) => void): () => void {
  if (!socket) {
    return () => {};
  }

  socket.on(eventName, handler as (...args: unknown[]) => void);

  return () => {
    socket?.off(eventName, handler as (...args: unknown[]) => void);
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
    const timeout = window.setTimeout(() => {
      resolve({
        ok: false,
        error: {
          message: 'Socket acknowledgment timeout.',
        },
      });
    }, timeoutMs);

    socket?.emit(eventName, payload, (response: { ok: boolean; data?: T; error?: { message: string } }) => {
      window.clearTimeout(timeout);
      resolve(response);
    });
  });
}
