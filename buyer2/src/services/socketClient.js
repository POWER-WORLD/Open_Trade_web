import { io } from 'socket.io-client';

function resolveSocketOrigin() {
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

let socket = null;
let activeToken = null;

function createSocket(token) {
  return io(resolveSocketOrigin(), {
    path: SOCKET_PATH,
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: {
      token,
    },
  });
}

export function getSocket() {
  return socket;
}

export function isSocketConnected() {
  return Boolean(socket?.connected);
}

export function connectSocket(token) {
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

export function disconnectSocket() {
  if (!socket) {
    return;
  }

  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
  activeToken = null;
}

export function onSocketEvent(eventName, handler) {
  if (!socket) {
    return () => {};
  }

  socket.on(eventName, handler);

  return () => {
    socket?.off(eventName, handler);
  };
}

export function emitWithAck(eventName, payload, timeoutMs = 7000) {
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

    socket.emit(eventName, payload, (response) => {
      window.clearTimeout(timeout);
      resolve(response);
    });
  });
}
