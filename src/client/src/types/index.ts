// ─── Domain Types ───────────────────────────────────────────────────────────

export interface Message {
  id: string;
  senderId: string;
  senderAlias: string;
  /** Raw encrypted base64url payload as received over DataChannel */
  encryptedPayload: string;
  /** Decrypted plaintext — populated after successful decryption */
  decryptedText: string;
  timestamp: number;
  /** Unix ms — used by Temporary mode for IndexedDB TTL */
  expiresAt: number;
}

export interface Participant {
  id: string;
  alias: string;
  joinedAt: number;
}

export interface RoomInfo {
  roomId: string;
  /** Full URL including #key fragment */
  inviteUrl: string;
}

// ─── Signaling ───────────────────────────────────────────────────────────────

export enum SignalingMessageType {
  JOIN_ROOM = 'join_room',
  PEER_JOINED = 'peer_joined',
  OFFER = 'offer',
  ANSWER = 'answer',
  ICE_CANDIDATE = 'ice_candidate',
  PEER_LEFT = 'peer_left',
  ROOM_DESTROYED = 'room_destroyed',
  ERROR = 'error',
  CALL_DECLINE = 'call_decline',
  CALL_HANGUP = 'call_hangup',
}

export interface SignalingMessage {
  type: SignalingMessageType;
  roomId: string;
  fromPeerId?: string;
  toPeerId?: string;
  /** SDP string, ICE candidate JSON, peer alias, or error text */
  payload?: string;
}

// ─── Storage ─────────────────────────────────────────────────────────────────

export enum StorageMode {
  Ephemeral = 'ephemeral',
  Temporary = 'temporary',
}

// ─── Calls ───────────────────────────────────────────────────────────────────

export enum CallState {
  Idle = 'idle',
  Outgoing = 'outgoing',
  Incoming = 'incoming',
  Active = 'active',
}

// ─── App State (Zustand) ─────────────────────────────────────────────────────

export interface AppState {
  roomId: string | null;
  peerId: string;
  messages: Message[];
  participants: Participant[];
  storageMode: StorageMode;
  callState: CallState;
  isConnected: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;

  // Actions
  setRoomId: (id: string | null) => void;
  addMessage: (msg: Message) => void;
  setStorageMode: (mode: StorageMode) => void;
  setCallState: (state: CallState) => void;
  addParticipant: (p: Participant) => void;
  removeParticipant: (id: string) => void;
  setConnected: (connected: boolean) => void;
  setLocalStream: (stream: MediaStream | null) => void;
  setRemoteStream: (stream: MediaStream | null) => void;
  clearRoom: () => void;
}
