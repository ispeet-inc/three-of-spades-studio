import { RoomStatus, WORDS } from './constants.js';
import {
  createPlayerObject,
  findNextAvailablePosition,
  getAllOccupantsSorted,
  transferHostToLowestPosition
} from './utils.js';

/**
 * Generate a unique room ID in the format: word### (3 letters + 3 numbers)
 * @returns {string} Room ID (e.g., "ant123", "dog456")
 */
export function generateRoomId() {
  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  const numbers = Math.floor(100 + Math.random() * 900); // 100-999
  return `${word}${numbers}`;
}

/**
 * Get default room configuration
 * @returns {Object} Default room config
 */
export function getDefaultRoomConfig() {
  return {
    seriesLength: 4,
    minStartingBid: 165,
    timePerTurn: 90,
    botCount: 0,
    maxPlayers: 4,
  };
}

/**
 * Room Manager class for managing game rooms
 */
class RoomManager {
  constructor() {
    this.rooms = new Map();
  }

  /**
   * Create a new room with a host player
   * @param {string} hostSocketId - Socket ID of the host
   * @param {Object} hostProfile - Host player profile { id, name }
   * @returns {Object} Created room object
   */
  createRoom(hostSocketId, hostProfile) {
    let roomId;
    let attempts = 0;
    const maxAttempts = 100;

    // Generate unique room ID
    do {
      roomId = generateRoomId();
      attempts++;
      if (attempts >= maxAttempts) {
        throw new Error('Failed to generate unique room ID');
      }
    } while (this.rooms.has(roomId));

    const room = {
      id: roomId,
      host: hostSocketId,
      players: new Map(),
      bots: new Map(),
      config: getDefaultRoomConfig(),
      createdAt: new Date().toISOString(),
      status: RoomStatus.WAITING,
    };

    // Add host as first player
    const hostPlayer = createPlayerObject(hostProfile, hostSocketId, 0, true);

    room.players.set(hostSocketId, hostPlayer);

    this.rooms.set(roomId, room);

    return room;
  }

  /**
   * Get a room by ID
   * @param {string} roomId - Room ID
   * @returns {Object|undefined} Room object or undefined if not found
   */
  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  /**
   * Join a player to an existing room
   * @param {string} roomId - Room ID to join
   * @param {string} socketId - Socket ID of the joining player
   * @param {Object} playerProfile - Player profile { id, name }
   * @returns {Object} Room object with updated player list
   * @throws {Error} If room not found, room is full, or player already in room
   */
  joinRoom(roomId, socketId, playerProfile) {
    const room = this.getRoom(roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    // Check if room is full (players + bots)
    const totalOccupants = room.players.size + room.bots.size;
    if (totalOccupants >= room.config.maxPlayers) {
      throw new Error('Room is full');
    }

    // Check if player is already in the room
    if (room.players.has(socketId)) {
      throw new Error('Player already in room');
    }

    // Find next available position
    const position = findNextAvailablePosition(
      room.players,
      room.bots,
      room.config.maxPlayers
    );

    // Add player to room
    const player = createPlayerObject(playerProfile, socketId, position, false);

    room.players.set(socketId, player);

    return room;
  }

  /**
   * Remove a player from a room
   * @param {string} roomId - Room ID
   * @param {string} socketId - Socket ID of the leaving player
   * @returns {Object} Object with room, wasHost flag, and newHost socket ID if host transferred
   * @throws {Error} If room not found or player not in room
   */
  leaveRoom(roomId, socketId) {
    const room = this.getRoom(roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    const player = room.players.get(socketId);
    if (!player) {
      throw new Error('Player not in room');
    }

    const wasHost = player.isHost;
    room.players.delete(socketId);

    let newHost = null;

    // If host left, transfer host to player with lowest position
    if (wasHost) {
      newHost = transferHostToLowestPosition(room);
    }

    return {
      room,
      wasHost,
      newHost,
    };
  }

  /**
   * Get all players in a room as an array (for sending to clients)
   * @param {string} roomId - Room ID
   * @returns {Array} Array of player objects
   */
  getPlayersArray(roomId) {
    const room = this.getRoom(roomId);
    if (!room) {
      return [];
    }

    return getAllOccupantsSorted(room.players, room.bots);
  }
}

// Export singleton instance
export const roomManager = new RoomManager();
