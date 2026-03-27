import { create } from 'zustand';
import { AppState, CallState, Message, Participant, StorageMode } from '../types/index.ts';
import { generatePeerAlias } from '../services/roomService.ts';

/** Generate a stable peer ID for this browser session. */
function initPeerId(): string {
  const existing = sessionStorage.getItem('peerId');
  if (existing) return existing;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const id = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  sessionStorage.setItem('peerId', id);
  return id;
}

export const useChatStore = create<AppState>((set) => ({
  roomId: null,
  peerId: initPeerId(),
  messages: [],
  participants: [],
  storageMode: StorageMode.Ephemeral,
  callState: CallState.Idle,
  isConnected: false,
  localStream: null,
  remoteStream: null,

  setRoomId: (id) => set({ roomId: id }),

  addMessage: (msg: Message) =>
    set((state) => ({ messages: [...state.messages, msg] })),

  setStorageMode: (mode: StorageMode) => set({ storageMode: mode }),

  setCallState: (callState: CallState) => set({ callState }),

  addParticipant: (p: Participant) =>
    set((state) => ({
      participants: [...state.participants.filter((x) => x.id !== p.id), p],
    })),

  removeParticipant: (id: string) =>
    set((state) => ({
      participants: state.participants.filter((p) => p.id !== id),
    })),

  setConnected: (isConnected: boolean) => set({ isConnected }),

  setLocalStream: (localStream: MediaStream | null) => set({ localStream }),

  setRemoteStream: (remoteStream: MediaStream | null) => set({ remoteStream }),

  clearRoom: () =>
    set({
      roomId: null,
      messages: [],
      participants: [],
      callState: CallState.Idle,
      isConnected: false,
      localStream: null,
      remoteStream: null,
    }),
}));

// Re-export alias helper so components don't need to import roomService separately
export { generatePeerAlias };
