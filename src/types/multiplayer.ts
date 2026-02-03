/**
 * Multiplayer type definitions
 * These types match the server-side data structures
 */

/**
 * Player profile stored locally (in localStorage)
 */
export interface PlayerProfile {
  id: string;
  name: string;
  gamesPlayed: number;
  gamesWon: number;
  totalPoints: number;
  createdAt: string; // ISO date string
  lastSeen: string; // ISO date string
}

/**
 * Room configuration settings
 */
export interface RoomConfig {
  seriesLength: number;
  minStartingBid: number;
  timePerTurn: number;
  botCount: number;
  maxPlayers: number;
}

/**
 * Room status enum
 */
export enum RoomStatus {
  WAITING = 'waiting',
  IN_GAME = 'in-game',
  FINISHED = 'finished',
}

/**
 * Base player structure (human player)
 */
export interface Player {
  id: string;
  name: string;
  socketId: string;
  isHost: boolean;
  position: number; // 0-3
  isReady: boolean;
  isConnected: boolean;
}

/**
 * Bot player structure
 */
export interface BotPlayer {
  id: string;
  name: string;
  socketId: string | null; // Bots may not have socket IDs
  isHost: boolean;
  position: number; // 0-3
  isReady: boolean;
  isConnected: boolean;
  // Bot-specific properties
  replacingPlayerId?: string; // If bot replaced a disconnected player
  originalPlayerSocketId?: string; // Original player's socket ID
}

/**
 * Game room structure
 */
export interface GameRoom {
  id: string;
  host: string; // Socket ID of host
  players: Map<string, Player> | Player[]; // Server uses Map, client may use array
  bots: Map<string, BotPlayer> | BotPlayer[]; // Server uses Map, client may use array
  config: RoomConfig;
  createdAt: string; // ISO date string
  status: RoomStatus;
}

/**
 * Room state for client-side use (simplified structure)
 */
export interface RoomState {
  roomId: string | null;
  players: Player[];
  bots: BotPlayer[];
  config: RoomConfig;
  host: string | null;
  status: RoomStatus;
}

// ========== Socket Event Types ==========

/**
 * Room created event (emitted to room creator)
 */
export interface RoomCreatedEvent {
  roomId: string;
  hostSocketId: string;
}

/**
 * Room joined event (emitted to joining player)
 */
export interface RoomJoinedEvent {
  roomId: string;
  players: Player[];
  bots: BotPlayer[];
  config: RoomConfig;
  host: string;
}

/**
 * Player joined event (emitted to other players in room)
 */
export interface PlayerJoinedEvent {
  player: Player;
  players: Player[];
  socketId: string;
}

/**
 * Player left event (emitted to other players in room)
 */
export interface PlayerLeftEvent {
  socketId: string;
  players: Player[];
  newHost: string | null; // New host socket ID if host left
}

/**
 * Player disconnected event (emitted when connection lost)
 */
export interface PlayerDisconnectedEvent {
  socketId: string;
  player: Player;
  reconnectionToken: string;
  players: Player[];
}

/**
 * Bot takeover event (emitted when bot replaces disconnected player)
 */
export interface BotTakeoverEvent {
  socketId: string;
  bot: BotPlayer;
  bots: BotPlayer[];
  players: Player[];
}

/**
 * Player reconnected event (emitted to reconnecting player)
 */
export interface PlayerReconnectedEvent {
  roomId: string;
  player: Player;
  players: Player[];
  bots: BotPlayer[];
  config: RoomConfig;
  host: string;
}

/**
 * Player rejoined event (emitted to other players when someone reconnects)
 */
export interface PlayerRejoinedEvent {
  socketId: string;
  player: Player;
  players: Player[];
  bots: BotPlayer[];
}

/**
 * Room configuration updated event
 */
export interface RoomConfigUpdatedEvent {
  config: RoomConfig;
  updatedBy: string; // Socket ID of host who updated
}

/**
 * Player ready status changed event
 */
export interface PlayerReadyEvent {
  socketId: string;
  player: Player;
  isReady: boolean;
  allReady: boolean; // True if all players are ready
  players: Player[];
}

/**
 * Game started event
 */
export interface GameStartedEvent {
  roomId: string;
  config: RoomConfig;
  players: Player[];
  bots: BotPlayer[];
}

/**
 * Error event
 */
export interface ErrorEvent {
  message: string;
  code?: string;
}

// ========== Helper Types ==========

/**
 * Union type for all socket events
 */
export type MultiplayerEvent =
  | RoomCreatedEvent
  | RoomJoinedEvent
  | PlayerJoinedEvent
  | PlayerLeftEvent
  | PlayerDisconnectedEvent
  | BotTakeoverEvent
  | PlayerReconnectedEvent
  | PlayerRejoinedEvent
  | RoomConfigUpdatedEvent
  | PlayerReadyEvent
  | GameStartedEvent
  | ErrorEvent;

/**
 * Socket event names
 */
export enum MultiplayerEventNames {
  ROOM_CREATED = 'room:created',
  ROOM_JOINED = 'room:joined',
  PLAYER_JOINED = 'player:joined',
  PLAYER_LEFT = 'player:left',
  PLAYER_DISCONNECTED = 'player:disconnected',
  BOT_TAKEOVER = 'player:botTakeover',
  PLAYER_RECONNECTED = 'player:reconnected',
  PLAYER_REJOINED = 'player:rejoined',
  ROOM_CONFIG_UPDATED = 'room:configUpdated',
  PLAYER_READY = 'player:ready',
  GAME_STARTED = 'game:started',
  ERROR = 'error',
}

/**
 * Socket action names (client -> server)
 */
export enum MultiplayerActions {
  ROOM_CREATE = 'room:create',
  ROOM_JOIN = 'room:join',
  ROOM_LEAVE = 'room:leave',
  ROOM_UPDATE_CONFIG = 'room:updateConfig',
  PLAYER_SET_READY = 'player:setReady',
  ROOM_ADD_BOT = 'room:addBot',
  ROOM_REMOVE_BOT = 'room:removeBot',
  PLAYER_RECONNECT = 'player:reconnect',
  GAME_START = 'game:start',
}
