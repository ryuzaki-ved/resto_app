import io from 'socket.io-client';
import { APP_CONFIG } from '../config/app.config';

let socket = null;

export const initializeSocket = (businessId, userRole) => {
  if (socket && socket.connected) {
    return socket;
  }

  socket = io(APP_CONFIG.SOCKET_URL, {
    auth: {
      businessId,
      userRole,
    },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => {
  return socket;
};
