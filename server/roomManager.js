import { RoomStatus, WORDS } from './constants.js';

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
    const hostPlayer = {
      id: hostProfile.id,
      name: hostProfile.name,
      socketId: hostSocketId,
      isHost: true,
      position: 0,
      isReady: false,
      isConnected: true,
    };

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
}

// Export singleton instance
export const roomManager = new RoomManager();
