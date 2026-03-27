/**
 * signalingService — WebSocket client for WebRTC signaling.
 *
 * Responsibilities:
 *  - Connect to the ASP.NET Core signaling server
 *  - Send/receive typed SignalingMessage objects (JSON)
 *  - Typed event-emitter pattern
 *  - Exponential back-off reconnect (max 5 retries)
 *
 * The server NEVER receives message content — only SDP offers/answers and
 * ICE candidates.  The encryption key lives only in the URL fragment and
 * is never transmitted to this service.
 */

import { SignalingMessage, SignalingMessageType } from '../types/index.ts';

type SignalingHandler = (msg: SignalingMessage) => void;

const MAX_RETRIES = 5;
const BACKOFF_BASE_MS = 500;

export class SignalingService {
  private ws: WebSocket | null = null;
  private readonly listeners = new Map<SignalingMessageType | 'disconnected', Set<SignalingHandler>>();
  private retryCount = 0;
  private retryTimeout: ReturnType<typeof setTimeout> | null = null;
  private closed = false;

  constructor(
    private readonly roomId: string,
    private readonly peerId: string,
  ) {}

  /** Open the WebSocket connection. */
  connect(): void {
    this.closed = false;
    this.openSocket();
  }

  private buildUrl(): string {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    return `${proto}://${location.host}/ws?roomId=${encodeURIComponent(this.roomId)}&peerId=${encodeURIComponent(this.peerId)}`;
  }

  private openSocket(): void {
    const url = this.buildUrl();
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.retryCount = 0;
      // Announce ourselves to the room
      this.sendSignal({
        type: SignalingMessageType.JOIN_ROOM,
        roomId: this.roomId,
        fromPeerId: this.peerId,
      });
    };

    this.ws.onmessage = (event: MessageEvent<string>) => {
      try {
        const msg = JSON.parse(event.data) as SignalingMessage;
        this.emit(msg.type, msg);
      } catch {
        // Malformed message — ignore
      }
    };

    this.ws.onerror = () => {
      // onclose will fire next and handle reconnect
    };

    this.ws.onclose = () => {
      if (this.closed) return;
      this.scheduleReconnect();
    };
  }

  private scheduleReconnect(): void {
    if (this.retryCount >= MAX_RETRIES) {
      this.emitDisconnected();
      return;
    }
    const delay = BACKOFF_BASE_MS * Math.pow(2, this.retryCount);
    this.retryCount++;
    this.retryTimeout = setTimeout(() => {
      if (!this.closed) this.openSocket();
    }, delay);
  }

  private emitDisconnected(): void {
    const handlers = this.listeners.get('disconnected');
    if (handlers) {
      const fakeMsg: SignalingMessage = {
        type: SignalingMessageType.ERROR,
        roomId: this.roomId,
        payload: 'disconnected',
      };
      for (const h of handlers) h(fakeMsg);
    }
  }

  /** Send a signaling message to the server. */
  sendSignal(msg: SignalingMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  /** Register an event handler for a specific message type. */
  on(type: SignalingMessageType | 'disconnected', handler: SignalingHandler): void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(handler);
  }

  /** Unregister an event handler. */
  off(type: SignalingMessageType | 'disconnected', handler: SignalingHandler): void {
    this.listeners.get(type)?.delete(handler);
  }

  private emit(type: SignalingMessageType, msg: SignalingMessage): void {
    const handlers = this.listeners.get(type);
    if (handlers) {
      for (const h of handlers) h(msg);
    }
  }

  /** Permanently close the connection (no reconnect). */
  disconnect(): void {
    this.closed = true;
    if (this.retryTimeout !== null) {
      clearTimeout(this.retryTimeout);
      this.retryTimeout = null;
    }
    this.ws?.close(1000, 'Client disconnected');
    this.ws = null;
    this.listeners.clear();
  }
}
