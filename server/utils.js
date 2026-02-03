/**
 * Find the next available position in a room
 * @param {Map} players - Map of players in the room
 * @param {Map} bots - Map of bots in the room
 * @param {number} maxPlayers - Maximum number of players allowed in the room
 * @returns {number} The next available position
 * @throws {Error} If no available positions in room
 */
export function findNextAvailablePosition(players, bots, maxPlayers) {
  // Find next available position
  const usedPositions = new Set();
  for (const player of players.values()) {
    usedPositions.add(player.position);
  }
  for (const bot of bots.values()) {
    usedPositions.add(bot.position);
  }

  let position = 0;
  while (usedPositions.has(position) && position < maxPlayers) {
    position++;
  }

  if (position >= maxPlayers) {
    throw new Error('No available positions in room');
  }

  return position;
}


/**
 * Get total number of occupants (players + bots) in a room
 * @param {Map} players - Map of players in the room
 * @param {Map} bots - Map of bots in the room
 * @returns {number} Total number of occupants
 */
export function getTotalOccupants(players, bots) {
  return players.size + bots.size;
}

/**
 * Create a player object with standard structure
 * @param {Object} profile - Player profile { id, name }
 * @param {string} socketId - Socket ID of the player
 * @param {number} position - Player position in the room
 * @param {boolean} isHost - Whether the player is the host
 * @returns {Object} Player object
 */
export function createPlayerObject(profile, socketId, position, isHost = false) {
  return {
    id: profile.id,
    name: profile.name,
    socketId: socketId,
    isHost: isHost,
    position: position,
    isReady: false,
    isConnected: true,
  };
}

/**
 * Get all occupants (players and bots) sorted by position
 * @param {Map} players - Map of players in the room
 * @param {Map} bots - Map of bots in the room
 * @returns {Array} Array of all occupants sorted by position
 */
export function getAllOccupantsSorted(players, bots) {
  const playersArray = Array.from(players.values());
  const botsArray = Array.from(bots.values());
  return [...playersArray, ...botsArray].sort((a, b) => a.position - b.position);
}

/**
 * Get the player with the lowest position
 * @param {Map} players - Map of players in the room
 * @returns {Object|null} Player with lowest position, or null if no players
 */
export function getPlayerWithLowestPosition(players) {
  if (players.size === 0) {
    return null;
  }
  const playersArray = Array.from(players.values());
  playersArray.sort((a, b) => a.position - b.position);
  return playersArray[0];
}

/**
 * Transfer host to the player with the lowest position
 * @param {Object} room - Room object
 * @returns {string|null} Socket ID of the new host, or null if no players remain
 */
export function transferHostToLowestPosition(room) {
  if (room.players.size === 0) {
    room.host = null;
    return null;
  }

  const newHostPlayer = getPlayerWithLowestPosition(room.players);
  if (newHostPlayer) {
    newHostPlayer.isHost = true;
    room.host = newHostPlayer.socketId;
    return newHostPlayer.socketId;
  }

  return null;
}
