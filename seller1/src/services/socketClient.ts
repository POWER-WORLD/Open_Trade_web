import { io } from 'socket.io-client';
import { getApiBaseUrl } from './apiClient';

let socketInstance = null;
let socketToken = '';

const SOCKET_PATH = process.env.NEXT_PUBLIC_SOCKET_PATH || '/socket.io';
const normalizeToken = (value) => String(value || '').trim();

const resolveSocketOrigin = (): string => {
  const custom = process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_SELLER_API_URL;
  if (custom) return custom.replace(/\/+$/, '').replace(/\/api$/, '');
  const baseUrl = getApiBaseUrl() || '';
  if (baseUrl) return baseUrl.replace(/\/+$/, '').replace(/\/api$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) return window.location.origin;
  return 'http://localhost:5001';
};

export const connectMessagingSocket = (token) => {
  const normalizedToken = normalizeToken(token);
  if (!normalizedToken) {
    return null;
  }

  if (socketInstance) {
    if (socketToken !== normalizedToken) {
      socketToken = normalizedToken;
      socketInstance.auth = { token: normalizedToken };

      if (socketInstance.connected) {
        socketInstance.disconnect();
      }

      socketInstance.connect();
      return socketInstance;
    }

    if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  socketToken = normalizedToken;

  socketInstance = io(resolveSocketOrigin(), {
    path: SOCKET_PATH,
    auth: {
      token: normalizedToken
    },
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 800,
    reconnectionDelayMax: 6000,
    transports: ['websocket', 'polling']
  });

  return socketInstance;
};

export const getMessagingSocket = () => socketInstance;

export const disconnectMessagingSocket = () => {
  if (!socketInstance) return;

  socketInstance.disconnect();
  socketInstance = null;
  socketToken = '';
};

export const emitWithAck = (eventName, payload, timeoutMs = 8000) => {
  return new Promise((resolve, reject) => {
    const socket = getMessagingSocket();
    if (!socket || !socket.connected) {
      reject(new Error('Socket is not connected'));
      return;
    }

    let resolved = false;
    const timeout = setTimeout(() => {
      if (resolved) return;
      resolved = true;
      reject(new Error('Socket acknowledgment timeout'));
    }, timeoutMs);

    socket.emit(eventName, payload, (response) => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timeout);

      if (!response?.ok) {
        reject(new Error(response?.error?.message || 'Socket request failed'));
        return;
      }

      resolve(response.data);
    });
  });
};
