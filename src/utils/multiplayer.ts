import { io, type Socket } from 'socket.io-client';

/**
 * Server URL configuration
 * In production, this should be set via environment variable
 */
const SERVER_URL = import.meta.env.VITE_MULTIPLAYER_SERVER_URL || 'http://localhost:8080';

/**
 * MultiplayerClient - WebSocket client wrapper for Socket.io
 * Provides a singleton instance for managing multiplayer connections
 */
class MultiplayerClient {
  private socket: Socket | null = null;
  private isConnecting = false;
  private eventListeners: Map<string, Set<(...args: any[]) => void>> = new Map();
  private static instance: MultiplayerClient | null = null;

  private constructor() {
    // Private constructor for singleton pattern
  }

  /**
   * Get singleton instance
   */
  static getInstance(): MultiplayerClient {
    if (!MultiplayerClient.instance) {
      MultiplayerClient.instance = new MultiplayerClient();
    }
    return MultiplayerClient.instance;
  }

  /**
   * Connect to the multiplayer server
   * @returns Promise that resolves when connected
   */
  async connect(): Promise<void> {
    if (this.socket?.connected) {
      return;
    }

    if (this.isConnecting) {
      // Wait for existing connection attempt
      return new Promise((resolve, reject) => {
        let attempts = 0;
        const maxAttempts = 50; // 5 seconds max wait
        const checkConnection = () => {
          attempts++;
          if (this.socket?.connected) {
            resolve();
          } else if (!this.isConnecting) {
            // Connection attempt finished but failed
            reject(new Error('Connection attempt failed'));
          } else if (attempts >= maxAttempts) {
            reject(new Error('Connection timeout'));
          } else {
            setTimeout(checkConnection, 100);
          }
        };
        checkConnection();
      });
    }

    this.isConnecting = true;

    return new Promise((resolve, reject) => {
      try {
        // Disconnect existing socket if any
        if (this.socket) {
          this.socket.disconnect();
        }

        // Create new socket connection
        this.socket = io(SERVER_URL, {
          autoConnect: true,
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: 5,
        });

        // Set up connection event handlers
        this.socket.on('connect', () => {
          this.isConnecting = false;
          this.emitToListeners('connect');
          resolve();
        });

        this.socket.on('connect_error', (error) => {
          this.isConnecting = false;
          this.emitToListeners('connect_error', error);
          reject(error);
        });

        this.socket.on('disconnect', (reason) => {
          this.emitToListeners('disconnect', reason);
        });

        // Forward all socket events to registered listeners
        this.setupEventForwarding();
      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  /**
   * Disconnect from the server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.isConnecting = false;
  }

  /**
   * Check if currently connected
   */
  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  /**
   * Get current socket ID
   */
  getSocketId(): string | undefined {
    return this.socket?.id;
  }

  /**
   * Register an event listener
   * @param event Event name
   * @param callback Callback function
   * @returns Unsubscribe function
   */
  on<T = any>(event: string, callback: (data: T) => void): () => void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }

    this.eventListeners.get(event)!.add(callback);

    // If socket is already connected, set up listener immediately
    if (this.socket?.connected) {
      this.socket.on(event, callback);
    }

    // Return unsubscribe function
    return () => {
      this.off(event, callback);
    };
  }

  /**
   * Remove an event listener
   * @param event Event name
   * @param callback Callback function (optional, removes all if not provided)
   */
  off(event: string, callback?: (...args: any[]) => void): void {
    if (!this.eventListeners.has(event)) {
      return;
    }

    if (callback) {
      this.eventListeners.get(event)!.delete(callback);
      if (this.socket) {
        this.socket.off(event, callback);
      }
    } else {
      // Remove all listeners for this event
      const listeners = this.eventListeners.get(event)!;
      listeners.forEach((listener) => {
        if (this.socket) {
          this.socket.off(event, listener);
        }
      });
      this.eventListeners.delete(event);
    }
  }

  /**
   * Emit an event to the server
   * @param event Event name
   * @param data Event data
   */
  emit(event: string, data?: any): void {
    if (!this.socket?.connected) {
      console.warn(`Cannot emit event "${event}": not connected`);
      return;
    }

    this.socket.emit(event, data);
  }

  /**
   * Set up event forwarding from socket to registered listeners
   * Only sets up listeners that aren't already registered on the socket
   */
  private setupEventForwarding(): void {
    if (!this.socket) return;

    // Forward all registered events
    // Note: Socket.io handles duplicate listeners gracefully, but we ensure
    // listeners are only registered once per event by checking if already connected
    if (this.socket.connected) {
      this.eventListeners.forEach((listeners, event) => {
        listeners.forEach((listener) => {
          // Only add if not already listening (Socket.io handles this, but being explicit)
          this.socket!.on(event, listener);
        });
      });
    }
  }

  /**
   * Emit to registered listeners
   */
  private emitToListeners(event: string, ...args: any[]): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach((listener) => {
        try {
          listener(...args);
        } catch (error) {
          console.error(`Error in event listener for "${event}":`, error);
        }
      });
    }
  }

  /**
   * Get the server URL
   */
  getServerUrl(): string {
    return SERVER_URL;
  }
}

/**
 * Create or get the singleton MultiplayerClient instance
 * Auto-connects on first creation
 */
export function createMultiplayerClient(): MultiplayerClient {
  const client = MultiplayerClient.getInstance();
  
  // Auto-connect if not already connected
  if (!client.isConnected()) {
    client.connect().catch((error) => {
      console.warn('Failed to auto-connect multiplayer client:', error);
    });
  }
  
  return client;
}

/**
 * Get the current MultiplayerClient instance (does not auto-connect)
 */
export function getMultiplayerClient(): MultiplayerClient {
  return MultiplayerClient.getInstance();
}

// Export the class for advanced usage
export { MultiplayerClient };
