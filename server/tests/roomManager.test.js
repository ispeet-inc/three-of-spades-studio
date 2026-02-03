import assert from 'node:assert';
import { test } from 'node:test';
import { generateRoomId, getDefaultRoomConfig, roomManager } from '../roomManager.js';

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
