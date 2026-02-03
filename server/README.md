# Multiplayer Server

This is the Socket.io server for the Three of Spades multiplayer mode.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   npm run server
   # or
   node server/local-server.js
   ```

## Server Details

- **Port**: 8080 (configurable via `PORT` environment variable)
- **Health Check**: `GET /health` - Returns server status
- **WebSocket**: Socket.io server for real-time communication

## Development

The server runs on port 8080 by default. Make sure this port is available or set the `PORT` environment variable to use a different port.

## Testing

1. **Health Check**:
   ```bash
   curl http://localhost:8080/health
   ```

2. **WebSocket Connection** (in browser console):
   ```javascript
   const socket = io('http://localhost:8080');
   socket.on('connect', () => {
     console.log('Connected:', socket.id);
   });
   ```
