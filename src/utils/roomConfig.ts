import type { RoomConfig } from '@/types/multiplayer';

/**
 * Default room configuration
 * Matches server defaults
 */
export const DEFAULT_ROOM_CONFIG: RoomConfig = {
  seriesLength: 4,
  minStartingBid: 165,
  timePerTurn: 90,
  botCount: 0,
  maxPlayers: 4,
};
