import { test } from 'node:test';
import assert from 'node:assert';
import {
  validatePlayerId,
  validatePlayerName,
  validateRoomId,
  validateRoomCreateData,
  validateRoomJoinData,
} from '../utils.js';

// ========== Player ID Validation Tests ==========

test('validatePlayerId - accepts valid player ID', () => {
  const result = validatePlayerId('player-123');
  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.error, undefined);
});

test('validatePlayerId - rejects null', () => {
  const result = validatePlayerId(null);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('required'));
});

test('validatePlayerId - rejects undefined', () => {
  const result = validatePlayerId(undefined);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('required'));
});

test('validatePlayerId - rejects non-string', () => {
  const result = validatePlayerId(123);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('string'));
});

test('validatePlayerId - rejects empty string', () => {
  const result = validatePlayerId('');
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('empty'));
});

test('validatePlayerId - rejects too long string', () => {
  const longId = 'a'.repeat(101);
  const result = validatePlayerId(longId);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('100'));
});

test('validatePlayerId - accepts maximum length', () => {
  const maxLengthId = 'a'.repeat(100);
  const result = validatePlayerId(maxLengthId);
  assert.strictEqual(result.valid, true);
});

// ========== Player Name Validation Tests ==========

test('validatePlayerName - accepts valid player name', () => {
  const result = validatePlayerName('Test Player');
  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.error, undefined);
});

test('validatePlayerName - rejects null', () => {
  const result = validatePlayerName(null);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('required'));
});

test('validatePlayerName - rejects undefined', () => {
  const result = validatePlayerName(undefined);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('required'));
});

test('validatePlayerName - rejects non-string', () => {
  const result = validatePlayerName(123);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('string'));
});

test('validatePlayerName - rejects empty string', () => {
  const result = validatePlayerName('');
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('empty'));
});

test('validatePlayerName - rejects whitespace only', () => {
  const result = validatePlayerName('   ');
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('empty'));
});

test('validatePlayerName - trims and validates', () => {
  const result = validatePlayerName('  Valid Name  ');
  assert.strictEqual(result.valid, true);
});

test('validatePlayerName - rejects too long string', () => {
  const longName = 'a'.repeat(51);
  const result = validatePlayerName(longName);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('50'));
});

test('validatePlayerName - accepts maximum length', () => {
  const maxLengthName = 'a'.repeat(50);
  const result = validatePlayerName(maxLengthName);
  assert.strictEqual(result.valid, true);
});

// ========== Room ID Validation Tests ==========

test('validateRoomId - accepts valid room ID', () => {
  const result = validateRoomId('ant123');
  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.error, undefined);
});

test('validateRoomId - accepts another valid format', () => {
  const result = validateRoomId('dog456');
  assert.strictEqual(result.valid, true);
});

test('validateRoomId - rejects null', () => {
  const result = validateRoomId(null);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('required'));
});

test('validateRoomId - rejects undefined', () => {
  const result = validateRoomId(undefined);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('required'));
});

test('validateRoomId - rejects non-string', () => {
  const result = validateRoomId(123456);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('string'));
});

test('validateRoomId - rejects wrong length (too short)', () => {
  const result = validateRoomId('ant12');
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('6 characters'));
});

test('validateRoomId - rejects wrong length (too long)', () => {
  const result = validateRoomId('ant1234');
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('6 characters'));
});

test('validateRoomId - rejects wrong pattern (numbers first)', () => {
  const result = validateRoomId('123ant');
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('format'));
});

test('validateRoomId - rejects wrong pattern (uppercase)', () => {
  const result = validateRoomId('ANT123');
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('format'));
});

test('validateRoomId - rejects wrong pattern (special chars)', () => {
  // Use 6 characters with special char to test format validation
  const result = validateRoomId('ant@12');
  assert.strictEqual(result.valid, false);
  // Error message contains "format" or "match format"
  assert.ok(result.error.includes('format') || result.error.includes('match'));
});

test('validateRoomId - rejects wrong pattern (all letters)', () => {
  const result = validateRoomId('antdog');
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('format'));
});

test('validateRoomId - rejects wrong pattern (all numbers)', () => {
  const result = validateRoomId('123456');
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('format'));
});

// ========== Room Create Data Validation Tests ==========

test('validateRoomCreateData - accepts valid data', () => {
  const data = {
    playerId: 'player-123',
    playerName: 'Test Player',
  };
  const result = validateRoomCreateData(data);
  assert.strictEqual(result.valid, true);
});

test('validateRoomCreateData - rejects null', () => {
  const result = validateRoomCreateData(null);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Invalid request data'));
});

test('validateRoomCreateData - rejects undefined', () => {
  const result = validateRoomCreateData(undefined);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Invalid request data'));
});

test('validateRoomCreateData - rejects non-object', () => {
  const result = validateRoomCreateData('string');
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Invalid request data'));
});

test('validateRoomCreateData - rejects missing playerId', () => {
  const data = {
    playerName: 'Test Player',
  };
  const result = validateRoomCreateData(data);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Player ID'));
});

test('validateRoomCreateData - rejects missing playerName', () => {
  const data = {
    playerId: 'player-123',
  };
  const result = validateRoomCreateData(data);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Player name'));
});

test('validateRoomCreateData - rejects invalid playerId', () => {
  const data = {
    playerId: null,
    playerName: 'Test Player',
  };
  const result = validateRoomCreateData(data);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Player ID'));
});

test('validateRoomCreateData - rejects invalid playerName', () => {
  const data = {
    playerId: 'player-123',
    playerName: '',
  };
  const result = validateRoomCreateData(data);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Player name'));
});

// ========== Room Join Data Validation Tests ==========

test('validateRoomJoinData - accepts valid data', () => {
  const data = {
    roomId: 'ant123',
    playerId: 'player-123',
    playerName: 'Test Player',
  };
  const result = validateRoomJoinData(data);
  assert.strictEqual(result.valid, true);
});

test('validateRoomJoinData - rejects null', () => {
  const result = validateRoomJoinData(null);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Invalid request data'));
});

test('validateRoomJoinData - rejects missing roomId', () => {
  const data = {
    playerId: 'player-123',
    playerName: 'Test Player',
  };
  const result = validateRoomJoinData(data);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Room ID'));
});

test('validateRoomJoinData - rejects missing playerId', () => {
  const data = {
    roomId: 'ant123',
    playerName: 'Test Player',
  };
  const result = validateRoomJoinData(data);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Player ID'));
});

test('validateRoomJoinData - rejects missing playerName', () => {
  const data = {
    roomId: 'ant123',
    playerId: 'player-123',
  };
  const result = validateRoomJoinData(data);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Player name'));
});

test('validateRoomJoinData - rejects invalid roomId', () => {
  const data = {
    roomId: 'invalid',
    playerId: 'player-123',
    playerName: 'Test Player',
  };
  const result = validateRoomJoinData(data);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Room ID'));
});

test('validateRoomJoinData - rejects invalid playerId', () => {
  const data = {
    roomId: 'ant123',
    playerId: 123,
    playerName: 'Test Player',
  };
  const result = validateRoomJoinData(data);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Player ID'));
});

test('validateRoomJoinData - rejects invalid playerName', () => {
  const data = {
    roomId: 'ant123',
    playerId: 'player-123',
    playerName: '   ',
  };
  const result = validateRoomJoinData(data);
  assert.strictEqual(result.valid, false);
  assert.ok(result.error.includes('Player name'));
});
