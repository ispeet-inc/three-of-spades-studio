import type {
  ErrorEvent,
  PlayerJoinedEvent,
  PlayerLeftEvent,
  RoomConfigUpdatedEvent,
  RoomCreatedEvent,
  RoomJoinedEvent,
  RoomState
} from '@/types/multiplayer';
import {
  MultiplayerActions,
  MultiplayerEventNames,
  RoomStatus,
} from '@/types/multiplayer';
import { createMultiplayerClient } from '@/utils/multiplayer';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePlayerProfile } from './usePlayerProfile';

/**
 * React hook for managing multiplayer room state
 * Handles room creation, joining, leaving, and event synchronization
 */
export function useMultiplayer() {
  const { profile } = usePlayerProfile();
  const client = useMemo(() => createMultiplayerClient(), []);

  // Connection state
  const [isConnected, setIsConnected] = useState(false);
  const [socketId, setSocketId] = useState<string | undefined>(undefined);

  // Room state
  const [roomState, setRoomState] = useState<RoomState>({
    roomId: null,
    players: [],
    bots: [],
    config: {
      seriesLength: 4,
      minStartingBid: 165,
      timePerTurn: 90,
      botCount: 0,
      maxPlayers: 4,
    },
    host: null,
    status: RoomStatus.WAITING,
  });

  // Error state
  const [error, setError] = useState<string | null>(null);

  // Update connection status
  useEffect(() => {
    const updateConnectionStatus = () => {
      setIsConnected(client.isConnected());
      setSocketId(client.getSocketId());
    };

    // Initial status
    updateConnectionStatus();

    // Listen for connection events
    const unsubConnect = client.on('connect', () => {
      updateConnectionStatus();
      setError(null);
    });

    const unsubDisconnect = client.on('disconnect', () => {
      updateConnectionStatus();
    });

    const unsubConnectError = client.on('connect_error', () => {
      updateConnectionStatus();
    });

    return () => {
      unsubConnect();
      unsubDisconnect();
      unsubConnectError();
    };
  }, [client]);

  // Listen for room events
  useEffect(() => {
    // Room created event (emitted to creator)
    const unsubRoomCreated = client.on<RoomCreatedEvent>(
      MultiplayerEventNames.ROOM_CREATED,
      (data) => {
        // Room state will be updated by room:joined event
        setError(null);
      }
    );

    // Room joined event (emitted to joining player)
    const unsubRoomJoined = client.on<RoomJoinedEvent>(
      MultiplayerEventNames.ROOM_JOINED,
      (data) => {
        setRoomState({
          roomId: data.roomId,
          players: data.players,
          bots: data.bots,
          config: data.config,
          host: data.host,
          status: RoomStatus.WAITING,
        });
        setError(null);
      }
    );

    // Player joined event (emitted to other players)
    const unsubPlayerJoined = client.on<PlayerJoinedEvent>(
      MultiplayerEventNames.PLAYER_JOINED,
      (data) => {
        setRoomState((prev) => {
          if (prev.roomId === null) return prev;
          return {
            ...prev,
            players: data.players,
          };
        });
      }
    );

    // Player left event (emitted to other players)
    const unsubPlayerLeft = client.on<PlayerLeftEvent>(
      MultiplayerEventNames.PLAYER_LEFT,
      (data) => {
        setRoomState((prev) => {
          if (prev.roomId === null) return prev;
          return {
            ...prev,
            players: data.players,
            host: data.newHost || prev.host,
          };
        });
      }
    );

    // Room config updated event
    const unsubConfigUpdated = client.on<RoomConfigUpdatedEvent>(
      MultiplayerEventNames.ROOM_CONFIG_UPDATED,
      (data) => {
        setRoomState((prev) => {
          if (prev.roomId === null) return prev;
          return {
            ...prev,
            config: data.config,
          };
        });
      }
    );

    // Error event
    const unsubError = client.on<ErrorEvent>(MultiplayerEventNames.ERROR, (data) => {
      setError(data.message);
    });

    return () => {
      unsubRoomCreated();
      unsubRoomJoined();
      unsubPlayerJoined();
      unsubPlayerLeft();
      unsubConfigUpdated();
      unsubError();
    };
  }, [client]);

  /**
   * Create a new room
   */
  const createRoom = useCallback(
    (playerId: string, playerName: string) => {
      if (!isConnected) {
        setError('Not connected to server');
        return;
      }

      if (!playerId || !playerName) {
        setError('Player ID and name are required');
        return;
      }

      setError(null);
      client.emit(MultiplayerActions.ROOM_CREATE, {
        playerId,
        playerName,
      });
    },
    [client, isConnected]
  );

  /**
   * Join an existing room
   */
  const joinRoom = useCallback(
    (roomId: string, playerId: string, playerName: string) => {
      if (!isConnected) {
        setError('Not connected to server');
        return;
      }

      if (!roomId || !playerId || !playerName) {
        setError('Room ID, player ID, and name are required');
        return;
      }

      setError(null);
      client.emit(MultiplayerActions.ROOM_JOIN, {
        roomId,
        playerId,
        playerName,
      });
    },
    [client, isConnected]
  );

  /**
   * Leave the current room
   */
  const leaveRoom = useCallback(
    (roomId: string | null) => {
      if (!roomId) {
        return;
      }

      if (!isConnected) {
        setError('Not connected to server');
        return;
      }

      setError(null);
      client.emit(MultiplayerActions.ROOM_LEAVE, { roomId });

      // Reset room state immediately
      setRoomState({
        roomId: null,
        players: [],
        bots: [],
        config: {
          seriesLength: 4,
          minStartingBid: 165,
          timePerTurn: 90,
          botCount: 0,
          maxPlayers: 4,
        },
        host: null,
        status: RoomStatus.WAITING,
      });
    },
    [client, isConnected]
  );

  /**
   * Check if current player is the host
   */
  const isHost = useMemo(() => {
    if (!socketId || !roomState.host) {
      return false;
    }
    return socketId === roomState.host;
  }, [socketId, roomState.host]);

  /**
   * Get current player from room state
   */
  const currentPlayer = useMemo(() => {
    if (!socketId) {
      return null;
    }
    return roomState.players.find((p) => p.socketId === socketId) || null;
  }, [socketId, roomState.players]);

  return {
    // Connection state
    isConnected,
    socketId,

    // Room state
    roomState,
    roomId: roomState.roomId,
    players: roomState.players,
    bots: roomState.bots,
    config: roomState.config,
    host: roomState.host,
    status: roomState.status,

    // Computed values
    isHost,
    currentPlayer,

    // Player profile
    profile,

    // Actions
    createRoom: profile ? () => createRoom(profile.id, profile.name) : undefined,
    joinRoom: profile
      ? (roomId: string) => joinRoom(roomId, profile.id, profile.name)
      : undefined,
    leaveRoom,

    // Error state
    error,

    // Client instance (for advanced usage)
    client,
  };
}
