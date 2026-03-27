/**
 * webrtcService — WebRTC peer connection, DataChannel messaging, and media calls.
 *
 * Responsibilities:
 *  - Manage RTCPeerConnection lifecycle
 *  - "chat" DataChannel: reliable, ordered text messaging
 *  - Audio/Video calls via getUserMedia + track negotiation
 *  - ICE candidate trickle via provided callback
 */

/// <reference types="vite/client" />

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

// Allow runtime TURN configuration via environment variable injected by Vite
if (import.meta.env.VITE_TURN_URL) {
  ICE_SERVERS.push({
    urls: import.meta.env.VITE_TURN_URL as string,
    username: import.meta.env.VITE_TURN_USERNAME as string | undefined,
    credential: import.meta.env.VITE_TURN_CREDENTIAL as string | undefined,
  });
}

type MessageCallback = (data: string) => void;
type StreamCallback = (stream: MediaStream) => void;
type IceCandidateCallback = (candidate: RTCIceCandidateInit) => void;

export class WebRTCService {
  private pc: RTCPeerConnection;
  private dataChannel: RTCDataChannel | null = null;
  private localStream: MediaStream | null = null;

  private onMessageCb: MessageCallback | null = null;
  private onRemoteStreamCb: StreamCallback | null = null;
  private onIceCandidateCb: IceCandidateCallback | null = null;
  private onDataChannelOpenCb: (() => void) | null = null;

  constructor() {
    this.pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.wireEvents();
  }

  // ─── Event Wiring ───────────────────────────────────────────────────────────

  private wireEvents(): void {
    this.pc.onicecandidate = ({ candidate }) => {
      if (candidate && this.onIceCandidateCb) {
        this.onIceCandidateCb(candidate.toJSON());
      }
    };

    this.pc.ontrack = ({ streams }) => {
      if (streams[0] && this.onRemoteStreamCb) {
        this.onRemoteStreamCb(streams[0]);
      }
    };

    // Remote peer opens the data channel
    this.pc.ondatachannel = ({ channel }) => {
      this.bindDataChannel(channel);
    };
  }

  private bindDataChannel(channel: RTCDataChannel): void {
    this.dataChannel = channel;
    channel.onmessage = ({ data }: MessageEvent<string>) => {
      this.onMessageCb?.(data);
    };
    channel.onopen = () => {
      this.onDataChannelOpenCb?.();
    };
  }

  // ─── Offer / Answer ─────────────────────────────────────────────────────────

  /**
   * Create a DataChannel (called by the initiating peer) and generate an SDP offer.
   */
  async createOffer(): Promise<RTCSessionDescriptionInit> {
    // Initiator creates the data channel
    const ch = this.pc.createDataChannel('chat', { ordered: true });
    this.bindDataChannel(ch);

    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    return offer;
  }

  /**
   * Set the remote SDP offer, generate an answer, and set local description.
   */
  async handleOffer(sdp: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit> {
    await this.pc.setRemoteDescription(new RTCSessionDescription(sdp));
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    return answer;
  }

  /** Set the remote SDP answer. */
  async handleAnswer(sdp: RTCSessionDescriptionInit): Promise<void> {
    await this.pc.setRemoteDescription(new RTCSessionDescription(sdp));
  }

  /** Add a trickled ICE candidate from the remote peer. */
  async addIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
  }

  // ─── Messaging ──────────────────────────────────────────────────────────────

  /** Send an encrypted string payload over the DataChannel. */
  sendMessage(encrypted: string): void {
    if (this.dataChannel?.readyState === 'open') {
      this.dataChannel.send(encrypted);
    }
  }

  // ─── Calls ──────────────────────────────────────────────────────────────────

  /**
   * Acquire media and add tracks to the peer connection, then renegotiate.
   * Returns the local MediaStream so the UI can render the preview.
   */
  async startCall(video: boolean): Promise<MediaStream> {
    try {
      // Check if getUserMedia is available
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Your browser does not support audio/video calls. Please use a modern browser and ensure you are on HTTPS or localhost.');
      }

      // Check secure context
      if (!window.isSecureContext && location.hostname !== 'localhost') {
        throw new Error('Audio/video calls require HTTPS. You are currently on HTTP.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: video ? { width: 1280, height: 720 } : false,
      });
      this.localStream = stream;
      for (const track of stream.getTracks()) {
        this.pc.addTrack(track, stream);
      }
      return stream;
    } catch (err) {
      const error = err as Error;
      
      // Provide helpful error messages
      if (error.name === 'NotAllowedError') {
        console.error('Permission denied: User rejected camera/microphone access');
        throw new Error(
          'Camera/microphone permission denied.\n\n' +
          'On macOS: Go to System Settings → Privacy & Security → Camera/Microphone and allow access.\n\n' +
          'Then refresh the page and try again.'
        );
      } else if (error.name === 'NotFoundError') {
        throw new Error('No camera or microphone found on this device.');
      } else if (error.name === 'NotReadableError') {
        throw new Error('Camera/microphone is in use by another application or is unavailable.');
      } else if (error.name === 'SecurityError') {
        throw new Error('A security error prevented access to camera/microphone.');
      }
      
      console.error('getUserMedia error:', error);
      throw new Error(`Failed to access camera/microphone: ${error.message}`);
    }
  }

  /** Stop all local media tracks and remove senders from the connection. */
  endCall(): void {
    this.localStream?.getTracks().forEach((t) => t.stop());
    this.localStream = null;
    for (const sender of this.pc.getSenders()) {
      this.pc.removeTrack(sender);
    }
  }

  // ─── Callbacks ──────────────────────────────────────────────────────────────

  onMessage(cb: MessageCallback): void {
    this.onMessageCb = cb;
  }

  onRemoteStream(cb: StreamCallback): void {
    this.onRemoteStreamCb = cb;
  }

  onIceCandidate(cb: IceCandidateCallback): void {
    this.onIceCandidateCb = cb;
  }

  onDataChannelOpen(cb: () => void): void {
    this.onDataChannelOpenCb = cb;
  }

  // ─── Lifecycle ──────────────────────────────────────────────────────────────

  /** Close the peer connection and free all resources. */
  close(): void {
    this.endCall();
    this.dataChannel?.close();
    this.pc.close();
  }
}
