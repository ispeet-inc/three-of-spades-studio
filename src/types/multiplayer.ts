/**
 * Multiplayer types for local network multiplayer functionality
 */

export interface RoomConfig {
  seriesLength: number; // 4+ (custom range)
  minStartingBid: number; // 165+ (configurable)
  timePerTurn: number; // 90 seconds default
  botCount: number; // 0-3 bots
  maxPlayers: number; // 4 total
}
