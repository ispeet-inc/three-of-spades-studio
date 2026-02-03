import assert from 'node:assert';
import { test } from 'node:test';
import { generateRoomId, getDefaultRoomConfig, roomManager } from '../roomManager.js';

// Helper to create a fresh room manager for each test
function createFreshRoomManager() {
  // Clear existing rooms
  roomManager.rooms.clear();
  return roomManager;
}

// Test room ID generation
test('generateRoomId - generates 6-character IDs', () => {
  const id1 = generateRoomId();
  const id2 = generateRoomId();
  
  // Check format: 3 letters + 3 numbers
  assert.match(id1, /^[a-z]{3}\d{3}$/, 'Room ID should match format word###');
  assert.match(id2, /^[a-z]{3}\d{3}$/, 'Room ID should match format word###');
  assert.strictEqual(id1.length, 6, 'Room ID should be 6 characters');
  assert.strictEqual(id2.length, 6, 'Room ID should be 6 characters');
  
  // IDs should be different (very unlikely to be same)
  // Note: This could theoretically fail, but probability is extremely low
  if (id1 === id2) {
    console.warn('Warning: Generated identical room IDs (unlikely but possible)');
  }
});

test('generateRoomId - generates unique IDs', () => {
  const ids = new Set();
  const iterations = 100;
  
  for (let i = 0; i < iterations; i++) {
    const id = generateRoomId();
    ids.add(id);
  }
  
  // With 100 iterations, we should have mostly unique IDs
  // Allow for some collisions but expect at least 95% uniqueness
  const uniquenessRatio = ids.size / iterations;
  assert.ok(
    uniquenessRatio >= 0.95,
    `Expected at least 95% unique IDs, got ${(uniquenessRatio * 100).toFixed(1)}%`
  );
});

// Test default config
test('getDefaultRoomConfig - returns correct default values', () => {
  const config = getDefaultRoomConfig();
  
  assert.strictEqual(config.seriesLength, 4, 'seriesLength should be 4');
  assert.strictEqual(config.minStartingBid, 165, 'minStartingBid should be 165');
  assert.strictEqual(config.timePerTurn, 90, 'timePerTurn should be 90');
  assert.strictEqual(config.botCount, 0, 'botCount should be 0');
  assert.strictEqual(config.maxPlayers, 4, 'maxPlayers should be 4');
});

// Test room creation
test('createRoom - creates room with valid ID', () => {
  const hostSocketId = 'socket-123';
  const hostProfile = { id: 'player-1', name: 'Test Player' };
  
  const room = roomManager.createRoom(hostSocketId, hostProfile);
  
  assert.ok(room, 'Room should be created');
  assert.ok(room.id, 'Room should have an ID');
  assert.match(room.id, /^[a-z]{3}\d{3}$/, 'Room ID should match format word###');
  assert.strictEqual(room.host, hostSocketId, 'Host should be set to provided socket ID');
});

test('createRoom - adds host as first player', () => {
  const hostSocketId = 'socket-456';
  const hostProfile = { id: 'player-2', name: 'Host Player' };
  
  const room = roomManager.createRoom(hostSocketId, hostProfile);
  
  assert.strictEqual(room.players.size, 1, 'Room should have 1 player (the host)');
  
  const hostPlayer = room.players.get(hostSocketId);
  assert.ok(hostPlayer, 'Host player should exist');
  assert.strictEqual(hostPlayer.id, hostProfile.id, 'Player ID should match');
  assert.strictEqual(hostPlayer.name, hostProfile.name, 'Player name should match');
  assert.strictEqual(hostPlayer.socketId, hostSocketId, 'Socket ID should match');
  assert.strictEqual(hostPlayer.isHost, true, 'Player should be marked as host');
  assert.strictEqual(hostPlayer.position, 0, 'Host should have position 0');
  assert.strictEqual(hostPlayer.isReady, false, 'Host should not be ready initially');
  assert.strictEqual(hostPlayer.isConnected, true, 'Host should be connected');
});

test('createRoom - room has correct structure', () => {
  const hostSocketId = 'socket-789';
  const hostProfile = { id: 'player-3', name: 'Another Player' };
  
  const room = roomManager.createRoom(hostSocketId, hostProfile);
  
  assert.ok(room.players instanceof Map, 'players should be a Map');
  assert.ok(room.bots instanceof Map, 'bots should be a Map');
  assert.ok(room.config, 'room should have config');
  assert.ok(room.createdAt, 'room should have createdAt timestamp');
  assert.strictEqual(room.status, 'waiting', 'room status should be waiting');
  
  // Verify config structure
  const config = room.config;
  assert.strictEqual(config.seriesLength, 4);
  assert.strictEqual(config.minStartingBid, 165);
  assert.strictEqual(config.timePerTurn, 90);
  assert.strictEqual(config.botCount, 0);
  assert.strictEqual(config.maxPlayers, 4);
});

// Test getRoom
test('getRoom - retrieves created room', () => {
  const hostSocketId = 'socket-get-test';
  const hostProfile = { id: 'player-get', name: 'Get Test Player' };
  
  const createdRoom = roomManager.createRoom(hostSocketId, hostProfile);
  const retrievedRoom = roomManager.getRoom(createdRoom.id);
  
  assert.strictEqual(retrievedRoom, createdRoom, 'Retrieved room should be the same object');
  assert.strictEqual(retrievedRoom.id, createdRoom.id, 'Room IDs should match');
});

test('getRoom - returns undefined for non-existent room', () => {
  const nonExistentRoom = roomManager.getRoom('nonexistent123');
  assert.strictEqual(nonExistentRoom, undefined, 'Should return undefined for non-existent room');
});

test('getRoom - handles multiple rooms', () => {
  const room1 = roomManager.createRoom('socket-1', { id: 'p1', name: 'Player 1' });
  const room2 = roomManager.createRoom('socket-2', { id: 'p2', name: 'Player 2' });
  const room3 = roomManager.createRoom('socket-3', { id: 'p3', name: 'Player 3' });
  
  assert.notStrictEqual(room1.id, room2.id, 'Rooms should have different IDs');
  assert.notStrictEqual(room2.id, room3.id, 'Rooms should have different IDs');
  assert.notStrictEqual(room1.id, room3.id, 'Rooms should have different IDs');
  
  const retrieved1 = roomManager.getRoom(room1.id);
  const retrieved2 = roomManager.getRoom(room2.id);
  const retrieved3 = roomManager.getRoom(room3.id);
  
  assert.strictEqual(retrieved1, room1, 'Should retrieve room 1');
  assert.strictEqual(retrieved2, room2, 'Should retrieve room 2');
  assert.strictEqual(retrieved3, room3, 'Should retrieve room 3');
});

// ========== Join Room Tests ==========

test('joinRoom - successfully joins existing room', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-host', { id: 'host-1', name: 'Host' });
  
  const joinedRoom = rm.joinRoom(room.id, 'socket-2', { id: 'player-2', name: 'Player 2' });
  
  assert.strictEqual(joinedRoom.players.size, 2, 'Room should have 2 players');
  assert.ok(joinedRoom.players.has('socket-2'), 'New player should be in room');
  
  const newPlayer = joinedRoom.players.get('socket-2');
  assert.strictEqual(newPlayer.id, 'player-2', 'Player ID should match');
  assert.strictEqual(newPlayer.name, 'Player 2', 'Player name should match');
  assert.strictEqual(newPlayer.isHost, false, 'New player should not be host');
  assert.strictEqual(newPlayer.position, 1, 'New player should have position 1');
});

test('joinRoom - throws error when room not found', () => {
  const rm = createFreshRoomManager();
  
  assert.throws(
    () => rm.joinRoom('nonexistent', 'socket-1', { id: 'p1', name: 'Player 1' }),
    /Room not found/
  );
});

test('joinRoom - throws error when room is full', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-1', { id: 'p1', name: 'Player 1' });
  
  // Fill room to capacity (4 players)
  rm.joinRoom(room.id, 'socket-2', { id: 'p2', name: 'Player 2' });
  rm.joinRoom(room.id, 'socket-3', { id: 'p3', name: 'Player 3' });
  rm.joinRoom(room.id, 'socket-4', { id: 'p4', name: 'Player 4' });
  
  // Try to join with 5th player
  assert.throws(
    () => rm.joinRoom(room.id, 'socket-5', { id: 'p5', name: 'Player 5' }),
    /Room is full/
  );
});

test('joinRoom - throws error when player already in room', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-1', { id: 'p1', name: 'Player 1' });
  
  // Try to join again with same socket ID
  assert.throws(
    () => rm.joinRoom(room.id, 'socket-1', { id: 'p1', name: 'Player 1' }),
    /Player already in room/
  );
});

test('joinRoom - assigns positions correctly (0, 1, 2, 3)', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-1', { id: 'p1', name: 'Player 1' });
  
  // Host should have position 0
  const host = room.players.get('socket-1');
  assert.strictEqual(host.position, 0, 'Host should have position 0');
  
  // Join players in order
  rm.joinRoom(room.id, 'socket-2', { id: 'p2', name: 'Player 2' });
  rm.joinRoom(room.id, 'socket-3', { id: 'p3', name: 'Player 3' });
  rm.joinRoom(room.id, 'socket-4', { id: 'p4', name: 'Player 4' });
  
  // Verify positions
  assert.strictEqual(room.players.get('socket-2').position, 1, 'Second player should have position 1');
  assert.strictEqual(room.players.get('socket-3').position, 2, 'Third player should have position 2');
  assert.strictEqual(room.players.get('socket-4').position, 3, 'Fourth player should have position 3');
});

test('joinRoom - assigns next available position when positions are not sequential', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-1', { id: 'p1', name: 'Player 1' });
  
  // Join second player (position 1)
  rm.joinRoom(room.id, 'socket-2', { id: 'p2', name: 'Player 2' });
  
  // Remove first player (position 0 becomes available)
  rm.leaveRoom(room.id, 'socket-1');
  
  // Join new player - should get position 0 (lowest available)
  rm.joinRoom(room.id, 'socket-3', { id: 'p3', name: 'Player 3' });
  
  const newPlayer = room.players.get('socket-3');
  assert.strictEqual(newPlayer.position, 0, 'New player should get lowest available position (0)');
});

// ========== Leave Room Tests ==========

test('leaveRoom - successfully removes player from room', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-1', { id: 'p1', name: 'Player 1' });
  rm.joinRoom(room.id, 'socket-2', { id: 'p2', name: 'Player 2' });
  
  assert.strictEqual(room.players.size, 2, 'Room should have 2 players before leave');
  
  const result = rm.leaveRoom(room.id, 'socket-2');
  
  assert.strictEqual(result.room.players.size, 1, 'Room should have 1 player after leave');
  assert.ok(!result.room.players.has('socket-2'), 'Player should be removed');
  assert.strictEqual(result.wasHost, false, 'Player was not host');
  assert.strictEqual(result.newHost, null, 'No new host needed');
});

test('leaveRoom - throws error when room not found', () => {
  const rm = createFreshRoomManager();
  
  assert.throws(
    () => rm.leaveRoom('nonexistent', 'socket-1'),
    /Room not found/
  );
});

test('leaveRoom - throws error when player not in room', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-1', { id: 'p1', name: 'Player 1' });
  
  assert.throws(
    () => rm.leaveRoom(room.id, 'socket-not-in-room'),
    /Player not in room/
  );
});

test('leaveRoom - transfers host when host leaves and other players exist', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-host', { id: 'host', name: 'Host' });
  rm.joinRoom(room.id, 'socket-2', { id: 'p2', name: 'Player 2' });
  rm.joinRoom(room.id, 'socket-3', { id: 'p3', name: 'Player 3' });
  
  // Verify initial host
  assert.strictEqual(room.host, 'socket-host', 'Initial host should be socket-host');
  const initialHost = room.players.get('socket-host');
  assert.strictEqual(initialHost.isHost, true, 'Initial host should be marked as host');
  
  // Host leaves
  const result = rm.leaveRoom(room.id, 'socket-host');
  
  assert.strictEqual(result.wasHost, true, 'Leaving player was host');
  assert.ok(result.newHost, 'New host should be assigned');
  
  // New host should be player with lowest position (socket-2 has position 1)
  assert.strictEqual(result.newHost, 'socket-2', 'New host should be socket-2');
  assert.strictEqual(room.host, 'socket-2', 'Room host should be updated');
  
  const newHostPlayer = room.players.get('socket-2');
  assert.strictEqual(newHostPlayer.isHost, true, 'New host should be marked as host');
});

test('leaveRoom - sets host to null when host leaves and no other players', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-host', { id: 'host', name: 'Host' });
  
  const result = rm.leaveRoom(room.id, 'socket-host');
  
  assert.strictEqual(result.wasHost, true, 'Leaving player was host');
  assert.strictEqual(result.newHost, null, 'No new host when room is empty');
  assert.strictEqual(room.host, null, 'Room host should be null');
  assert.strictEqual(room.players.size, 0, 'Room should be empty');
});

test('leaveRoom - transfers host to lowest position player', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-host', { id: 'host', name: 'Host' });
  // Join players in non-sequential order to test position-based selection
  rm.joinRoom(room.id, 'socket-3', { id: 'p3', name: 'Player 3' }); // position 1
  rm.joinRoom(room.id, 'socket-1', { id: 'p1', name: 'Player 1' }); // position 2
  rm.joinRoom(room.id, 'socket-2', { id: 'p2', name: 'Player 2' }); // position 3
  
  // Host (position 0) leaves
  const result = rm.leaveRoom(room.id, 'socket-host');
  
  // New host should be player with lowest position (socket-3 has position 1)
  assert.strictEqual(result.newHost, 'socket-3', 'New host should be player with lowest position');
  const newHost = room.players.get('socket-3');
  assert.strictEqual(newHost.isHost, true, 'New host should be marked as host');
  assert.strictEqual(newHost.position, 1, 'New host should have position 1');
});

// ========== Get Players Array Tests ==========

test('getPlayersArray - returns empty array for non-existent room', () => {
  const rm = createFreshRoomManager();
  const players = rm.getPlayersArray('nonexistent');
  assert.deepStrictEqual(players, [], 'Should return empty array for non-existent room');
});

test('getPlayersArray - returns sorted array of players by position', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-3', { id: 'p3', name: 'Player 3' }); // position 0
  rm.joinRoom(room.id, 'socket-1', { id: 'p1', name: 'Player 1' }); // position 1
  rm.joinRoom(room.id, 'socket-2', { id: 'p2', name: 'Player 2' }); // position 2
  
  const players = rm.getPlayersArray(room.id);
  
  assert.strictEqual(players.length, 3, 'Should return 3 players');
  // Verify sorted by position
  assert.strictEqual(players[0].position, 0, 'First player should have position 0');
  assert.strictEqual(players[1].position, 1, 'Second player should have position 1');
  assert.strictEqual(players[2].position, 2, 'Third player should have position 2');
  assert.strictEqual(players[0].socketId, 'socket-3', 'First player should be socket-3');
  assert.strictEqual(players[1].socketId, 'socket-1', 'Second player should be socket-1');
  assert.strictEqual(players[2].socketId, 'socket-2', 'Third player should be socket-2');
});

test('getPlayersArray - includes both players and bots sorted by position', () => {
  const rm = createFreshRoomManager();
  const room = rm.createRoom('socket-1', { id: 'p1', name: 'Player 1' });
  rm.joinRoom(room.id, 'socket-2', { id: 'p2', name: 'Player 2' });
  
  // Add a bot (simulating bot addition - we'll implement this in later steps)
  // For now, we'll just test that the function handles it correctly
  const bot = {
    id: 'bot-1',
    name: 'Bot 1',
    socketId: null,
    isHost: false,
    position: 2,
    isReady: true,
    isConnected: true,
  };
  room.bots.set('bot-1', bot);
  
  const occupants = rm.getPlayersArray(room.id);
  
  assert.strictEqual(occupants.length, 3, 'Should return 3 occupants (2 players + 1 bot)');
  assert.strictEqual(occupants[0].position, 0, 'First should be position 0');
  assert.strictEqual(occupants[1].position, 1, 'Second should be position 1');
  assert.strictEqual(occupants[2].position, 2, 'Third should be position 2');
  assert.strictEqual(occupants[2].id, 'bot-1', 'Third should be the bot');
});
