import { getApiBaseUrl, getWsUrl as resolveWsUrl } from '../config/app';

/**
 * Real-time multiplayer client using WebSockets to sync rooms across remote devices.
 * Automatically reconnects and handles room creation, joining, state broadcasts, and seat updates.
 */
class MultiplayerClient {
  constructor() {
    this.ws = null;
    this.listeners = new Set();
    this.roomCode = null;
    this.playerId = null;
    this.reconnectTimer = null;
  }

  getWsUrl() {
    return resolveWsUrl();
  }

  connect() {
    return new Promise((resolve, reject) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        resolve(this.ws);
        return;
      }
      if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
        const onOpen = () => {
          this.ws.removeEventListener('open', onOpen);
          resolve(this.ws);
        };
        this.ws.addEventListener('open', onOpen);
        return;
      }

      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;

      ws.onopen = () => {
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
        this.emit({ type: 'connected' });
        if (this.roomCode && this.playerId) {
          ws.send(JSON.stringify({ type: 'reconnect', roomCode: this.roomCode, playerId: this.playerId }));
        }
        resolve(ws);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if ((data.type === 'room_state' || data.type === 'room_joined') && data.room) {
            this.roomCode = data.room.code;
          }
          this.emit(data);
        } catch (err) {
          console.error('WS parse error:', err);
        }
      };

      ws.onclose = () => {
        this.emit({ type: 'disconnected' });
        if (this.roomCode) {
          this.reconnectTimer = setTimeout(() => {
            this.connect().catch(() => {});
          }, 2000);
        }
      };

      ws.onerror = (err) => {
        this.emit({ type: 'error', message: 'Connection error' });
        reject(err);
      };
    });
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(msg) {
    this.listeners.forEach((fn) => {
      try { fn(msg); } catch (e) { console.error(e); }
    });
  }

  async send(payload) {
    await this.connect();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  async createRoom({ game, playerName, avatar, settings, playerId }) {
    this.playerId = playerId;
    await this.send({
      type: 'create_room',
      game,
      playerName,
      avatar,
      settings,
      playerId,
    });
  }

  async joinRoom({ roomCode, playerName, avatar, playerId }) {
    this.playerId = playerId;
    this.roomCode = roomCode.trim().toUpperCase();
    await this.send({
      type: 'join_room',
      roomCode: this.roomCode,
      playerName,
      avatar,
      playerId,
    });
  }

  async leaveRoom() {
    if (this.roomCode && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'leave_room', roomCode: this.roomCode, playerId: this.playerId }));
    }
    this.roomCode = null;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  async addBot() {
    if (!this.roomCode) return;
    await this.send({ type: 'add_bot', roomCode: this.roomCode, playerId: this.playerId });
  }

  async setMaxPlayers(maxPlayers) {
    if (!this.roomCode) return;
    await this.send({ type: 'set_max_players', roomCode: this.roomCode, playerId: this.playerId, maxPlayers });
  }

  async startGame(initialState) {
    if (!this.roomCode) return;
    await this.send({ type: 'start_game', roomCode: this.roomCode, playerId: this.playerId, gameState: initialState });
  }

  async sendGameState(gameState) {
    if (!this.roomCode) return;
    await this.send({ type: 'game_state', roomCode: this.roomCode, playerId: this.playerId, gameState });
  }

  async sendGameEvent(event) {
    if (!this.roomCode) return;
    await this.send({ type: 'game_event', roomCode: this.roomCode, playerId: this.playerId, event });
  }

  async sendSignal(to, signal) {
    if (!this.roomCode) return;
    await this.send({ type: 'webrtc_signal', roomCode: this.roomCode, to, signal });
  }

  async sendVoiceState({ micOn, speaking }) {
    if (!this.roomCode) return;
    await this.send({ type: 'voice_state', roomCode: this.roomCode, micOn, speaking });
  }

  async sendChat(text) {
    if (!this.roomCode) return;
    await this.send({ type: 'room_chat', roomCode: this.roomCode, text });
  }

  async saveScore(entry) {
    try {
      await fetch(`${getApiBaseUrl()}/api/leaderboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
    } catch {
      // Non-fatal
    }
  }
}

export const mp = new MultiplayerClient();
