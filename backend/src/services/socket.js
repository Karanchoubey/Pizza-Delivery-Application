const jwt = require('jsonwebtoken');

const userSockets = new Map();

const initSocket = (io) => {
  io.on('connection', (socket) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userSockets.set(decoded.id, socket.id);
        socket.join(decoded.id);
      } catch (err) {
        console.warn('Socket auth failed');
      }
    }

    socket.on('disconnect', () => {
      for (const [userId, socketId] of userSockets.entries()) {
        if (socketId === socket.id) {
          userSockets.delete(userId);
        }
      }
    });
  });
};

const emitToUser = (io, userId, event, payload) => {
  if (!userId) return;
  io.to(userId.toString()).emit(event, payload);
};

module.exports = { initSocket, emitToUser };




