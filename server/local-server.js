import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { roomManager } from './roomManager.js';
import {
  validateRoomCreateData,
  validateRoomJoinData,
} from './utils.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*', // In production, specify allowed origins
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 8080;

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Room creation handler
  socket.on('room:create', (data) => {
    try {
      // Validate input
      const validation = validateRoomCreateData(data);
      if (!validation.valid) {
        socket.emit('error', {
          message: validation.error || 'Invalid request data',
        });
        return;
      }

      const { playerId, playerName } = data;

      const room = roomManager.createRoom(socket.id, {
        id: playerId,
        name: playerName.trim(),
      });

      // Join the socket.io room for broadcasting
      socket.join(room.id);

      // Emit room:created to the creator
      socket.emit('room:created', {
        roomId: room.id,
        hostSocketId: socket.id,
      });

      // Emit room:joined with full room state
      const players = roomManager.getPlayersArray(room.id);
      socket.emit('room:joined', {
        roomId: room.id,
        players: players,
        bots: Array.from(room.bots.values()),
        config: room.config,
        host: room.host,
      });

      console.log(`Room created: ${room.id} by ${socket.id}`);
    } catch (error) {
      console.error('Error creating room:', error);
      socket.emit('error', {
        message: error.message || 'Failed to create room',
      });
    }
  });

  // Room join handler
  socket.on('room:join', (data) => {
    try {
      // Validate input
      const validation = validateRoomJoinData(data);
      if (!validation.valid) {
        socket.emit('error', {
          message: validation.error || 'Invalid request data',
        });
        return;
      }

      const { roomId, playerId, playerName } = data;

      const room = roomManager.joinRoom(roomId, socket.id, {
        id: playerId,
        name: playerName.trim(),
      });

      // Join the socket.io room for broadcasting
      socket.join(roomId);

      // Emit room:joined to the joining player
      const players = roomManager.getPlayersArray(roomId);
      socket.emit('room:joined', {
        roomId: room.id,
        players: players,
        bots: Array.from(room.bots.values()),
        config: room.config,
        host: room.host,
      });

      // Emit player:joined to all other players in the room
      const newPlayer = room.players.get(socket.id);
      socket.to(roomId).emit('player:joined', {
        player: newPlayer,
        players: players,
        socketId: socket.id,
      });

      console.log(`Player ${socket.id} joined room ${roomId}`);
    } catch (error) {
      console.error('Error joining room:', error);
      socket.emit('error', {
        message: error.message || 'Failed to join room',
      });
    }
  });

  // Room leave handler
  socket.on('room:leave', (data) => {
    try {
      const { roomId } = data;

      if (!roomId) {
        socket.emit('error', {
          message: 'Missing roomId',
        });
        return;
      }

      const result = roomManager.leaveRoom(roomId, socket.id);

      // Leave the socket.io room
      socket.leave(roomId);

      // Emit player:left to all other players in the room
      const players = roomManager.getPlayersArray(roomId);
      socket.to(roomId).emit('player:left', {
        socketId: socket.id,
        players: players,
        newHost: result.newHost || null,
      });

      console.log(`Player ${socket.id} left room ${roomId}`);

      // If room is empty after host left, we could clean it up here
      // For now, we'll leave it for potential reconnection
    } catch (error) {
      console.error('Error leaving room:', error);
      socket.emit('error', {
        message: error.message || 'Failed to leave room',
      });
    }
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    // TODO: Handle disconnection (will be implemented in Phase 4)
  });
});

// Start server
httpServer.listen(PORT, () => {
  console.log(`🚀 Multiplayer server running on http://localhost:${PORT}`);
  console.log('📡 WebSocket server ready for connections');
});
