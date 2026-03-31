/**
 * useRoom — Orchestrates signaling + WebRTC for a single room session.
 *
 * Lifecycle:
 *  1. Extract AES-GCM key from URL fragment.
 *  2. Connect to WebSocket signaling server.
 *  3. On PEER_JOINED: create WebRTC offer and begin ICE negotiation.
 *  4. On OFFER/ANSWER/ICE_CANDIDATE: handle signaling messages.
 *  5. On DataChannel open: mark connected.
 *  6. On incoming messages: decrypt and dispatch to store.
 *  7. Cleanup on unmount.
 */

import { useEffect, useRef, useCallback } from 'react';
import { SignalingService } from '../services/signalingService.ts';
import { WebRTCService } from '../services/webrtcService.ts';
import { decrypt, encrypt, SeenIVStore } from '../services/cryptoService.ts';
import { extractKeyFromFragment, generatePeerAlias } from '../services/roomService.ts';
import { saveMessage } from '../services/storageService.ts';
import { useChatStore } from '../store/useChatStore.ts';
import {
  CallState,
  Message,
  Participant,
  SignalingMessage,
  SignalingMessageType,
  StorageMode,
} from '../types/index.ts';

export function useRoom(roomId: string) {
  const sigRef = useRef<SignalingService | null>(null);
  const rtcRef = useRef<WebRTCService | null>(null);
  const keyRef = useRef<CryptoKey | null>(null);
  const seenIVs = useRef(new SeenIVStore());
  const remotePeerIdRef = useRef<string | null>(null);
  const pendingOfferRef = useRef<{ sdp: RTCSessionDescriptionInit; fromPeerId: string } | null>(null);

  const {
    peerId,
    storageMode,
    addMessage,
    addParticipant,
    removeParticipant,
    setConnected,
    setCallState,
    setLocalStream,
    setRemoteStream,
    clearRoom,
  } = useChatStore();

  const myAlias = useRef(generatePeerAlias());

  // ─── Send a text message ────────────────────────────────────────────────────

  const sendMessage = useCallback(
    async (text: string) => {
      if (!rtcRef.current || !keyRef.current) return;

      const encrypted = await encrypt(keyRef.current, text);
      rtcRef.current.sendMessage(encrypted);

      const msg: Message = {
        id: crypto.randomUUID(),
        senderId: peerId,
        senderAlias: myAlias.current,
        encryptedPayload: encrypted,
        decryptedText: text,
        timestamp: Date.now(),
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      };
      addMessage(msg);
      await saveMessage(roomId, msg, storageMode);
    },
    [peerId, storageMode, addMessage, roomId],
  );

  // ─── Start / end a call ────────────────────────────────────────────────────

  const startCall = useCallback(
    async (video: boolean) => {
      if (!rtcRef.current || !remotePeerIdRef.current) return;
      
      try {
        const stream = await rtcRef.current.startCall(video);
        setLocalStream(stream);
        setCallState(CallState.Outgoing);

        // Renegotiate after adding tracks
        const offer = await rtcRef.current.createOffer();
        sigRef.current?.sendSignal({
          type: SignalingMessageType.OFFER,
          roomId,
          fromPeerId: peerId,
          toPeerId: remotePeerIdRef.current,
          payload: JSON.stringify(offer),
        });
      } catch (err) {
        console.error('Failed to start call:', err);
        const message = err instanceof Error ? err.message : 'Failed to start call';
        alert(message);
        setCallState(CallState.Idle);
      }
    },
    [roomId, peerId, setLocalStream, setCallState],
  );

  const endCall = useCallback(() => {
    if (remotePeerIdRef.current && sigRef.current) {
      sigRef.current.sendSignal({
        type: SignalingMessageType.CALL_HANGUP,
        roomId,
        fromPeerId: peerId,
        toPeerId: remotePeerIdRef.current,
      });
    }
    rtcRef.current?.endCall();
    setLocalStream(null);
    setRemoteStream(null);
    setCallState(CallState.Idle);
  }, [roomId, peerId, setLocalStream, setRemoteStream, setCallState]);

  // ─── Accept/Decline incoming call ─────────────────────────────────────────

  const acceptCall = useCallback(async () => {
    if (!pendingOfferRef.current || !rtcRef.current || !sigRef.current) return;
    const { sdp, fromPeerId: remotePeerId } = pendingOfferRef.current;
    pendingOfferRef.current = null;
    const hasVideo = /\nm=video/.test(sdp.sdp ?? '');

    try {
      // Get camera/microphone for the receiver
      try {
        const stream = await rtcRef.current.startCall(hasVideo);
        setLocalStream(stream);
      } catch (mediaErr) {
        console.error('Failed to get media:', mediaErr);
        const message = mediaErr instanceof Error ? mediaErr.message : 'Failed to access camera/microphone';
        alert(message);
        setCallState(CallState.Idle);
        return;
      }

      // Now handle the incoming offer and send answer
      const answer = await rtcRef.current.handleOffer(sdp);
      sigRef.current.sendSignal({
        type: SignalingMessageType.ANSWER,
        roomId,
        fromPeerId: peerId,
        toPeerId: remotePeerId,
        payload: JSON.stringify(answer),
      });
      setCallState(CallState.Active);
    } catch (err) {
      console.error('Failed to accept call:', err);
      const message = err instanceof Error ? err.message : 'Failed to accept call';
      alert(message);
      setCallState(CallState.Idle);
    }
  }, [roomId, peerId, setLocalStream, setCallState]);

  const declineCall = useCallback(() => {
    if (pendingOfferRef.current && sigRef.current && remotePeerIdRef.current) {
      sigRef.current.sendSignal({
        type: SignalingMessageType.CALL_DECLINE,
        roomId,
        fromPeerId: peerId,
        toPeerId: remotePeerIdRef.current,
      });
    }
    pendingOfferRef.current = null;
    setCallState(CallState.Idle);
  }, [roomId, peerId, setCallState]);

  // ─── Signaling handlers ────────────────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const key = await extractKeyFromFragment();
      if (!key || cancelled) return;
      keyRef.current = key;

      const sig = new SignalingService(roomId, peerId);
      sigRef.current = sig;

      const rtc = new WebRTCService();
      rtcRef.current = rtc;

      // ── Incoming text messages ──
      rtc.onMessage(async (data: string) => {
        if (!keyRef.current) return;
        try {
          const plaintext = await decrypt(keyRef.current, data, seenIVs.current);
          const participantId = 'remote'; // In 1-to-1 P2P there's one remote peer
          const msg: Message = {
            id: crypto.randomUUID(),
            senderId: participantId,
            senderAlias: 'Peer',
            encryptedPayload: data,
            decryptedText: plaintext,
            timestamp: Date.now(),
            expiresAt: Date.now() + 24 * 60 * 60 * 1000,
          };
          addMessage(msg);
          await saveMessage(roomId, msg, storageMode as StorageMode);
        } catch {
          // Decryption failed or replay — silently drop
        }
      });

      // ── DataChannel open → mark connected ──
      rtc.onDataChannelOpen(() => setConnected(true));

      // ── Remote stream ──
      rtc.onRemoteStream((stream) => {
        setRemoteStream(stream);
        setCallState(CallState.Active);
      });

      // ── ICE candidates → forward via signaling ──
      rtc.onIceCandidate((candidate) => {
        sig.sendSignal({
          type: SignalingMessageType.ICE_CANDIDATE,
          roomId,
          fromPeerId: peerId,
          toPeerId: remotePeerIdRef.current ?? undefined,
          payload: JSON.stringify(candidate),
        });
      });

      // ── Peer joined → create datachannel offer ──
      sig.on(SignalingMessageType.PEER_JOINED, async (msg: SignalingMessage) => {
        const remoteId = msg.fromPeerId ?? 'unknown';
        remotePeerIdRef.current = remoteId;
        const peer: Participant = {
          id: remoteId,
          alias: msg.payload ?? 'Peer',
          joinedAt: Date.now(),
        };
        addParticipant(peer);

        // Create offer for datachannel (messaging) connection
        const offer = await rtcRef.current!.createOffer();
        sig.sendSignal({
          type: SignalingMessageType.OFFER,
          roomId,
          fromPeerId: peerId,
          toPeerId: remoteId,
          payload: JSON.stringify(offer),
        });
      });

      // ── Offer received → check if it's a media call or just datachannel ──
      sig.on(SignalingMessageType.OFFER, async (msg: SignalingMessage) => {
        if (!msg.payload || !msg.fromPeerId) return;
        const sdp = JSON.parse(msg.payload) as RTCSessionDescriptionInit;
        
        // Check if offer contains media (audio or video)
        const sdpString = sdp.sdp || '';
        const hasMedia = /\nm=audio/.test(sdpString) || /\nm=video/.test(sdpString);

        if (hasMedia) {
          // This is a real call — show incoming call modal
          pendingOfferRef.current = { sdp, fromPeerId: msg.fromPeerId };
          setCallState(CallState.Incoming);
        } else {
          // This is just a datachannel setup offer — process immediately
          try {
            const answer = await rtcRef.current!.handleOffer(sdp);
            sig.sendSignal({
              type: SignalingMessageType.ANSWER,
              roomId,
              fromPeerId: peerId,
              toPeerId: msg.fromPeerId,
              payload: JSON.stringify(answer),
            });
          } catch (err) {
            console.error('Failed to handle datachannel offer:', err);
          }
        }
      });

      // ── Answer received ──
      sig.on(SignalingMessageType.ANSWER, async (msg: SignalingMessage) => {
        if (!msg.payload) return;
        const sdp = JSON.parse(msg.payload) as RTCSessionDescriptionInit;
        await rtcRef.current!.handleAnswer(sdp);
      });

      // ── ICE candidates ──
      sig.on(SignalingMessageType.ICE_CANDIDATE, async (msg: SignalingMessage) => {
        if (!msg.payload) return;
        const candidate = JSON.parse(msg.payload) as RTCIceCandidateInit;
        await rtcRef.current!.addIceCandidate(candidate);
      });

      // ── Remote peer declined our call ──
      sig.on(SignalingMessageType.CALL_DECLINE, () => {
        rtcRef.current?.endCall();
        setLocalStream(null);
        setRemoteStream(null);
        setCallState(CallState.Idle);
      });

      // ── Remote peer hung up ──
      sig.on(SignalingMessageType.CALL_HANGUP, () => {
        rtcRef.current?.endCall();
        setLocalStream(null);
        setRemoteStream(null);
        setCallState(CallState.Idle);
      });

      // ── Peer left ──
      sig.on(SignalingMessageType.PEER_LEFT, (msg: SignalingMessage) => {
        const peerId = msg.fromPeerId;
        if (peerId === remotePeerIdRef.current) {
          remotePeerIdRef.current = null;
        }
        if (peerId) removeParticipant(peerId);
        setConnected(false);
      });

      // ── Room destroyed ──
      sig.on(SignalingMessageType.ROOM_DESTROYED, () => {
        clearRoom();
        window.location.href = '/';
      });

      sig.connect();
    }

    void init();

    return () => {
      cancelled = true;
      sigRef.current?.disconnect();
      rtcRef.current?.close();
    };
    // storageMode is read dynamically via closure from the callback; listed here to satisfy linter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, peerId]);

  return { sendMessage, startCall, endCall, acceptCall, declineCall };
}
