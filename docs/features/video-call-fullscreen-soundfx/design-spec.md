# Design Spec — Video Call Fullscreen & Sound FX

**Feature slug:** `video-call-fullscreen-soundfx`  
**Status:** Approved  
**Date:** 2026-03-31  
**Author:** Architect Agent  

---

## 1. Overview

This spec covers nine fixes across five source files plus one new hook. The changes are logically grouped into four concerns:

| Concern | What changes |
|---------|-------------|
| **Signaling completeness** | Add `CALL_DECLINE` / `CALL_HANGUP` enum values; send them from `declineCall`, `endCall`, and handle them in `useRoom` |
| **Fullscreen overlay + PIP** | Redesign `CallPanel` from `w-80` sidebar to `fixed inset-0 z-50` overlay with local PIP toggle |
| **In-call controls** | Mute, camera toggle, end-call, and pip/restore buttons rendered inside the overlay |
| **Sound effects** | New `useSoundFX` hook using Web Audio API oscillators; called at every lifecycle milestone |

---

## 2. Files Changed

### 2.1 New files

| File | Responsibility |
|------|---------------|
| `src/client/src/hooks/useSoundFX.ts` | Web Audio API synth hook — ringtone, message ping, connected chime, ended tone. Zero npm deps. |

### 2.2 Modified files

| File | Change summary |
|------|---------------|
| `src/client/src/types/index.ts` | Add `CALL_DECLINE = 'call_decline'` and `CALL_HANGUP = 'call_hangup'` to `SignalingMessageType` |
| `src/client/src/hooks/useRoom.ts` | Fix `declineCall` (send CALL_DECLINE signal), fix `endCall` (send CALL_HANGUP signal), fix `acceptCall` (SDP-detect audio vs video), register handlers for incoming CALL_DECLINE / CALL_HANGUP |
| `src/client/src/components/CallPanel.tsx` | Full rewrite: `fixed inset-0 z-50` fullscreen overlay with PIP mode, in-call controls, draggable pip widget |
| `src/client/src/components/RoomPage.tsx` | Remove sidebar column; pass `onHangUp` prop to `CallPanel`; remove header "End Call" button; wire `useSoundFX` callbacks to modal / message events |
| `src/client/src/components/IncomingCallModal.tsx` | Accept `onRing` / `onStopRing` callbacks to start/stop ringtone from `useSoundFX` |

---

## 3. Call Flow — Sequence Diagram

```mermaid
sequenceDiagram
    participant Alice
    participant Server as Signaling Server
    participant Bob

    Note over Alice,Bob: Existing flows (unchanged)
    Alice->>Server: OFFER (SDP w/ audio/video tracks)
    Server->>Bob: OFFER
    Bob-->>Bob: detects m=audio / m=video → sets IncomingCallState
    Bob-->>Bob: plays ringtone (useSoundFX.playRingtone)

    alt Bob accepts
        Bob->>Server: ANSWER (SDP)
        Server->>Alice: ANSWER
        Alice-->>Alice: onRemoteStream → CallState.Active → playConnectedChime
        Bob-->>Bob: CallState.Active → playConnectedChime
    else Bob declines (NEW)
        Bob->>Server: CALL_DECLINE {toPeerId: Alice}
        Server->>Alice: CALL_DECLINE
        Alice-->>Alice: endCall() → CallState.Idle → playEndedTone
        Bob-->>Bob: pendingOffer=null → CallState.Idle → stopRingtone
    end

    Note over Alice,Bob: During active call
    Alice->>Server: CALL_HANGUP {toPeerId: Bob}  (NEW)
    Server->>Bob: CALL_HANGUP
    Bob-->>Bob: endCall() → CallState.Idle → playEndedTone
    Alice-->>Alice: CallState.Idle → playEndedTone
```

---

## 4. CallState — State Diagram

```mermaid
stateDiagram-v2
    [*] --> Idle

    Idle --> Outgoing : initiateCall(video)
    Idle --> Incoming : OFFER received (hasMedia=true)

    Outgoing --> Active : onRemoteStream fires
    Outgoing --> Idle : CALL_DECLINE received\n(remote declined)
    Outgoing --> Idle : hangUp() called locally\n→ sends CALL_HANGUP

    Incoming --> Active : acceptCall() → ANSWER sent
    Incoming --> Idle : declineCall() → CALL_DECLINE sent
    Incoming --> Idle : CALL_HANGUP received\n(caller cancelled)

    Active --> Idle : hangUp() → CALL_HANGUP sent
    Active --> Idle : CALL_HANGUP received\n(remote ended call)
    Active --> Idle : peer disconnects (PEER_LEFT / ROOM_DESTROYED)
```

---

## 5. Component Tree

```
RoomPage
├── <header>                         (unchanged — call initiation buttons only when Idle)
├── <main class="flex-1 flex">
│   └── ChatPanel                    (always rendered, full width when CallPanel is hidden)
├── CallPanel [NEW — fullscreen overlay, conditionally rendered]
│   ├── [Fullscreen mode]  fixed inset-0 z-50
│   │   ├── <video> remoteStream     object-cover w-full h-full
│   │   ├── LocalPIPThumbnail        absolute bottom-20 right-4 w-40 h-[90px]
│   │   ├── StatusBanner             absolute top-4 center — "Connecting…" / "Call active"
│   │   └── ControlBar              absolute bottom-4 center flex gap-4
│   │       ├── MuteButton
│   │       ├── CameraToggleButton   (only when hasVideo)
│   │       ├── EndCallButton
│   │       └── MinimiseButton
│   └── [PIP mode]  fixed bottom-4 right-4 z-50 w-60 h-[135px]
│       ├── <video> remoteStream     object-cover w-full h-full rounded-xl
│       ├── RestoreButton            absolute top-1 right-1
│       └── EndCallButton            absolute top-1 left-1
├── IncomingCallModal                (unchanged layout; new onRing/onStopRing props)
└── SessionEndModal                  (unchanged)
```

---

## 6. `useSoundFX` Hook — Interface Contract

### 6.1 Signature

```typescript
// src/client/src/hooks/useSoundFX.ts

export interface SoundFXHandle {
  /** Starts a looping ringtone. Safe to call multiple times (idempotent). */
  playRingtone(): void;
  /** Stops the ringtone loop. No-op if not playing. */
  stopRingtone(): void;
  /** Short ascending chime — played when a call becomes Active on both sides. */
  playConnectedChime(): void;
  /** Short descending tone — played when a call ends on either side. */
  playEndedTone(): void;
  /** Brief high ping — played when a new message arrives from the remote peer. */
  playMessagePing(): void;
}

export function useSoundFX(): SoundFXHandle;
```

### 6.2 Internal Design

- A single `AudioContext` is created lazily on first interaction (avoids autoplay policy violations). The ref is module-level so it survives re-renders.
- All sound synthesis uses `OscillatorNode` + `GainNode` with `linearRampToValueAtTime` envelope shaping — no audio files, no CDN assets.
- The ringtone uses `setInterval` to re-trigger a single oscillator burst every 2 000 ms. The interval handle is stored in a `useRef` so `stopRingtone` can clear it.
- Functions are stable references (do not change across renders). They should be called from `useEffect` or event handlers; never directly during render.

### 6.3 AudioContext bootstrap

```typescript
let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new AudioContext();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume();
  }
  return sharedCtx;
}
```

---

## 7. Web Audio API Sound Synthesis Specs

All sounds are synthesised entirely with oscillators. No audio files are fetched.

### 7.1 Ringtone burst (repeated every 2 000 ms)

```
Duration:   800 ms total
Oscillator: type = 'sine'
Frequency:  480 Hz for 0–400 ms, then 620 Hz for 400–700 ms
Envelope (GainNode):
  t+0:    gain → 0
  t+10ms: gain → 0.35   (attack)
  t+380ms:gain → 0.35   (sustain)
  t+700ms:gain → 0      (release)
  t+800ms:stop oscillator
```

### 7.2 Connected chime

```
Duration:   600 ms
Two oscillators in parallel:
  Osc A: 523 Hz (C5), sine, gain 0.20
  Osc B: 784 Hz (G5), sine, gain 0.15
Envelope (shared GainNode):
  t+0:    0
  t+15ms: 0.3   (attack)
  t+400ms:0.3
  t+600ms:0     (release)
```

### 7.3 Ended tone

```
Duration:   700 ms
Two oscillators sequenced:
  Osc A: 440 Hz (A4), starting t+0
  Osc B: 330 Hz (E4), starting t+200ms
Envelope per oscillator:
  attack  20 ms → gain 0.25
  sustain 300 ms
  release 150 ms → gain 0
```

### 7.4 Message ping

```
Duration:   200 ms
Oscillator: type = 'sine', frequency 880 Hz
Envelope:
  t+0:    0
  t+5ms:  0.2
  t+180ms:0
```

---

## 8. `CallPanel` Redesign Spec

### 8.1 Props Interface

```typescript
interface CallPanelProps {
  localStream:  MediaStream | null;
  remoteStream: MediaStream | null;
  callState:    CallState;           // Active | Outgoing (Idle never renders this)
  onHangUp:     () => void;          // NEW — moved from RoomPage header
}
```

> `onHangUp` is lifted here so the fullscreen overlay's End Call button and the PIP End Call button both have a single source of truth. `RoomPage` passes `hangUp` from `useCall`.

### 8.2 Internal State

```typescript
const [isPIP,       setIsPIP]       = useState(false);   // fullscreen ↔ pip toggle
const [isMuted,     setIsMuted]     = useState(false);   // audio track enabled state
const [camOff,      setCamOff]      = useState(false);   // video track enabled state
const localVideoRef  = useRef<HTMLVideoElement>(null);
const remoteVideoRef = useRef<HTMLVideoElement>(null);
```

PIP state is **not** stored in Zustand — it is purely cosmetic, local to this component, and has no cross-component consumers.

### 8.3 Derived values

```typescript
const hasVideo: boolean = Boolean(
  localStream?.getVideoTracks().length   // caller provided video
);
```

Used to conditionally render the camera toggle button.

### 8.4 Track mutation helpers (no renegotiation)

```typescript
function toggleMute() {
  localStream?.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
  setIsMuted(prev => !prev);
}

function toggleCamera() {
  localStream?.getVideoTracks().forEach(t => { t.enabled = !t.enabled; });
  setCamOff(prev => !prev);
}
```

### 8.5 Layout — Fullscreen mode

```
┌──────────────────────────────────────────────────────────────┐  fixed inset-0 z-50
│                      bg-black                                │
│                                                              │
│   ┌──────────────────────────────────────────────────────┐   │
│   │  <video remoteVideoRef>  object-cover w-full h-full  │   │
│   │  (or "Connecting…" placeholder when Outgoing)        │   │
│   └──────────────────────────────────────────────────────┘   │
│                                                              │
│  [StatusBanner — absolute top-4 left-1/2 -translate-x-1/2]  │
│   "Connecting…"  /  "Call active · 00:12"                    │
│                                                              │
│  [LocalPIP — absolute bottom-20 right-4]                     │
│   w-40 h-[90px] rounded-xl border border-white/20           │
│   <video localVideoRef muted>   (dark placeholder if camOff)│
│                                                              │
│  [ControlBar — absolute bottom-4 left-1/2 -translate-x-1/2] │
│   flex items-center gap-4 bg-black/50 px-6 py-3 rounded-full│
│                                                              │
│   [MuteBtn][CamBtn?][EndCallBtn][MinimiseBtn]                │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### 8.6 Layout — PIP widget mode

```
┌────────────────────────────┐  fixed bottom-4 right-4 z-50
│  w-60 h-[135px]            │  rounded-xl overflow-hidden
│  shadow-2xl                │  border border-white/10
│                            │
│  <video remoteStream>      │  object-cover w-full h-full
│                            │
│  [EndCallBtn] ── [Restore] │  absolute top-1 flex justify-between px-1
│  bg-danger-500/80          │  bg-white/10 backdrop-blur-sm
└────────────────────────────┘
```

---

## 9. Signal Flow — CALL_DECLINE and CALL_HANGUP

### 9.1 CALL_DECLINE (Bob → Alice, Bob declines)

**Sender (`declineCall` in `useRoom.ts`):**

```typescript
const declineCall = useCallback(() => {
  if (pendingOfferRef.current && remotePeerIdRef.current) {
    sigRef.current?.sendSignal({
      type: SignalingMessageType.CALL_DECLINE,
      roomId,
      fromPeerId: peerId,
      toPeerId: remotePeerIdRef.current,
    });
  }
  pendingOfferRef.current = null;
  setCallState(CallState.Idle);
}, [roomId, peerId, setCallState]);
```

**Receiver handler (inside `sig.on(SignalingMessageType.CALL_DECLINE, ...)`):**

```typescript
sig.on(SignalingMessageType.CALL_DECLINE, () => {
  // Caller side receives this
  rtcRef.current?.endCall();
  setLocalStream(null);
  setCallState(CallState.Idle);
  // useSoundFX.playEndedTone() called via RoomPage effect watching CallState
});
```

### 9.2 CALL_HANGUP (Active peer → remote peer)

**Sender (`endCall` in `useRoom.ts`):**

```typescript
const endCall = useCallback(() => {
  if (remotePeerIdRef.current) {
    sigRef.current?.sendSignal({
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
```

**Receiver handler (inside `sig.on(SignalingMessageType.CALL_HANGUP, ...)`):**

```typescript
sig.on(SignalingMessageType.CALL_HANGUP, () => {
  // Remote peer ended the call
  rtcRef.current?.endCall();
  setLocalStream(null);
  setRemoteStream(null);
  setCallState(CallState.Idle);
  // useSoundFX.playEndedTone() triggered by RoomPage effect
});
```

### 9.3 Wiring sound effects in `RoomPage`

`RoomPage` holds the `useSoundFX` handle and wires call lifecycle via a `useEffect` watching `callState`:

```typescript
const sfx = useSoundFX();
const prevCallState = useRef<CallState>(CallState.Idle);

useEffect(() => {
  const prev = prevCallState.current;
  prevCallState.current = callState;

  if (callState === CallState.Incoming) sfx.playRingtone();
  if (prev === CallState.Incoming && callState === CallState.Idle) sfx.stopRingtone();
  if (callState === CallState.Active) {
    sfx.stopRingtone();
    sfx.playConnectedChime();
  }
  if (prev !== CallState.Idle && callState === CallState.Idle) sfx.playEndedTone();
}, [callState]);
```

Message pings are triggered from the `onMessage` callback already in `useRoom`, surfaced via a Zustand action or a direct callback prop to `RoomPage`.

---

## 10. Tailwind Class Structure

### 10.1 Fullscreen overlay

```
<div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
  {/* Remote video — fills whole overlay */}
  <video className="absolute inset-0 w-full h-full object-cover" />

  {/* Status banner */}
  <div className="absolute top-4 left-1/2 -translate-x-1/2
                  flex items-center gap-2 px-4 py-1.5
                  bg-black/50 backdrop-blur-sm rounded-full">
    <span className="w-1.5 h-1.5 rounded-full bg-secure-500 animate-pulseSecure" />
    <span className="text-caption text-gray-200 font-medium">Call active</span>
  </div>

  {/* Local PIP thumbnail */}
  <div className="absolute bottom-20 right-4
                  w-40 h-[90px] rounded-xl overflow-hidden
                  border border-white/20 shadow-xl bg-slate-900">
    <video className="w-full h-full object-cover" muted />
    {/* Camera-off placeholder */}
    <div className="absolute inset-0 flex items-center justify-center bg-slate-800">
      <CameraOffIcon className="w-6 h-6 text-gray-500" />
    </div>
  </div>

  {/* Control bar */}
  <div className="absolute bottom-4 left-1/2 -translate-x-1/2
                  flex items-center gap-4
                  bg-black/60 backdrop-blur-sm
                  px-6 py-3 rounded-full
                  border border-white/10">
    {/* Mute button */}
    <button className="w-10 h-10 rounded-full flex items-center justify-center
                       bg-white/10 hover:bg-white/20 transition-colors
                       data-[active=true]:bg-danger-500/80">
      <MicIcon />
    </button>

    {/* Camera toggle — conditional */}
    <button className="w-10 h-10 rounded-full flex items-center justify-center
                       bg-white/10 hover:bg-white/20 transition-colors
                       data-[active=true]:bg-danger-500/80">
      <VideoIcon />
    </button>

    {/* End call */}
    <button className="w-12 h-12 rounded-full flex items-center justify-center
                       bg-danger-500 hover:bg-danger-400 transition-colors
                       shadow-lg shadow-danger-500/30">
      <PhoneOffIcon />
    </button>

    {/* Minimise to PIP */}
    <button className="w-10 h-10 rounded-full flex items-center justify-center
                       bg-white/10 hover:bg-white/20 transition-colors">
      <MinimiseIcon />
    </button>
  </div>
</div>
```

### 10.2 PIP widget

```
<div className="fixed bottom-4 right-4 z-50
                w-60 h-[135px] rounded-xl overflow-hidden
                border border-white/10 shadow-2xl bg-black
                cursor-pointer group">

  <video className="w-full h-full object-cover" />

  {/* Overlay controls — visible on hover */}
  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100
                  transition-opacity flex items-start justify-between p-1">

    {/* End call */}
    <button className="w-7 h-7 rounded-full flex items-center justify-center
                       bg-danger-500/80 hover:bg-danger-400 transition-colors">
      <PhoneOffIcon className="w-3 h-3" />
    </button>

    {/* Restore */}
    <button className="w-7 h-7 rounded-full flex items-center justify-center
                       bg-white/20 hover:bg-white/30 transition-colors">
      <MaximiseIcon className="w-3 h-3" />
    </button>
  </div>
</div>
```

### 10.3 RoomPage layout change

Before (sidebar column):

```tsx
<div className="flex-1 flex overflow-hidden">
  <ChatPanel ... />
  {(callState === Active || callState === Outgoing) && (
    <CallPanel ... />         {/* ← sidebar w-80 */}
  )}
</div>
```

After (overlay, ChatPanel always full-width):

```tsx
<div className="flex-1 flex overflow-hidden">
  <ChatPanel ... />           {/* always full width */}
</div>

{/* CallPanel rendered as portal-style overlay */}
{(callState === Active || callState === Outgoing) && (
  <CallPanel
    localStream={localStream}
    remoteStream={remoteStream}
    callState={callState}
    onHangUp={hangUp}
  />
)}
```

---

## 11. `acceptCall` — SDP Audio/Video Auto-Detection

Replace the hard-coded `startCall(true)` with SDP inspection:

```typescript
const acceptCall = useCallback(async () => {
  if (!pendingOfferRef.current || !rtcRef.current || !sigRef.current) return;
  const { sdp, fromPeerId: remotePeerId } = pendingOfferRef.current;
  pendingOfferRef.current = null;

  // Detect whether the caller included a video track in their SDP offer
  const sdpString = sdp.sdp ?? '';
  const wantsVideo = /\nm=video/.test(sdpString);   // true for video calls

  try {
    const stream = await rtcRef.current.startCall(wantsVideo);  // ← was hard-coded true
    setLocalStream(stream);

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
```

---

## 12. Header "End Call" Button — Disposition

The `{callState !== CallState.Idle && <button onClick={hangUp}>End Call</button>}` block in `RoomPage` header is **removed**. The End Call button lives exclusively inside the `CallPanel` overlay (both fullscreen and PIP modes). This avoids duplicate controls and keeps the header clean.

The header continues to show the Audio / Video call initiation icons only when `callState === CallState.Idle && isConnected`.

---

## 13. `types/index.ts` diff

```typescript
export enum SignalingMessageType {
  JOIN_ROOM      = 'join_room',
  PEER_JOINED    = 'peer_joined',
  OFFER          = 'offer',
  ANSWER         = 'answer',
  ICE_CANDIDATE  = 'ice_candidate',
  PEER_LEFT      = 'peer_left',
  ROOM_DESTROYED = 'room_destroyed',
  ERROR          = 'error',
  CALL_DECLINE   = 'call_decline',   // NEW
  CALL_HANGUP    = 'call_hangup',    // NEW
}
```

No changes to `SignalingMessage` interface — `payload` is already optional and `toPeerId` already exists.

---

## 14. Implementation Sequence (recommended)

1. **`types/index.ts`** — add the two enum values (unblocks everything else).  
2. **`useSoundFX.ts`** — isolated new file, testable in isolation.  
3. **`useRoom.ts`** — fix `declineCall`, `endCall`, `acceptCall`; register CALL_DECLINE / CALL_HANGUP handlers.  
4. **`CallPanel.tsx`** — full rewrite with fullscreen overlay and PIP logic.  
5. **`RoomPage.tsx`** — remove sidebar render, remove header "End Call", wire `useSoundFX`, pass `onHangUp` to `CallPanel`.  
6. **`IncomingCallModal.tsx`** — accept `onRing` / `onStopRing` props (optional; `RoomPage` can also handle via `callState` effect).

---

## 15. Out-of-Scope Choices Recorded

| Decision | Rationale |
|----------|-----------|
| Draggable PIP widget is stretch goal | CSS `draggable` / pointer-event logic adds complexity beyond the core fix; anchor bottom-right is sufficient for MVP |
| Call duration timer in status banner is optional | Requires a `useInterval` inside `CallPanel`; does not affect correctness |
| `useCall.ts` not changed | `hangUp` already calls `endCallFn()` which now sends the HANGUP signal; `initiateCall` already passes `video` correctly |
| Server-side CALL_DECLINE / CALL_HANGUP handling | The ASP.NET SignalR hub already relays all `SignalingMessage` payloads by `toPeerId` — no server changes needed |
