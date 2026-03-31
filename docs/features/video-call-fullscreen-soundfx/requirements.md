# Requirements — Video Call Fullscreen & Sound FX

**Feature slug:** `video-call-fullscreen-soundfx`  
**Status:** Draft  
**Date:** 2026-03-31  
**Author:** Strategist Agent

---

## 1. Background & Problem Statement

The private-chat app supports 1-to-1 WebRTC audio/video calls, but the current implementation has nine distinct defects spanning UI layout, signaling correctness, media handling, and audio feedback.

**Root causes, by file:**

| File | Problem |
|------|---------|
| `CallPanel.tsx` | Fixed `w-80` sidebar; no call controls; no PIP mode |
| `RoomPage.tsx` | Renders `CallPanel` as a sidebar column; no fullscreen overlay |
| `IncomingCallModal.tsx` | No ringtone; no signaling on decline |
| `useRoom.ts` – `declineCall` | Clears local state only — no signal sent to caller |
| `useRoom.ts` – `endCall` | Stops local tracks only — no hangup signal sent to remote |
| `useRoom.ts` – `acceptCall` | Hard-codes `startCall(true)` — forces camera even for audio-only calls |
| `useCall.ts` – `hangUp` | Only calls `endCallFn()` + local state — no remote notification |
| `types/index.ts` | Missing `CALL_DECLINE` / `CALL_HANGUP` signaling message types |
| (all) | Zero audio feedback for any call lifecycle event or new message |

---

## 2. Goals

1. Replace the sidebar call panel with a **fullscreen video overlay** that uses screen space efficiently.
2. Provide a **Picture-in-Picture (PIP) mode** so users can chat while a call is ongoing.
3. Add **sound effects** for every meaningful call and chat event.
4. Fix **signaling completeness** so both peers always converge to the correct `CallState`.
5. Fix **audio-only call acceptance** so the camera is not forced on when the caller chose audio-only.
6. Add **in-call controls** (mute, toggle camera, end call) inside the fullscreen overlay.

## 3. Non-Goals

- Multi-party (>2 peer) calls.
- Screen sharing.
- Call recording.
- Background blur / virtual backgrounds.
- Push notifications (the app is session-scoped, tab must be open).
- TURN server provisioning (already handled via `VITE_TURN_URL`).

---

## 4. User Stories

### 4.1 Fullscreen Call Overlay

**US-01 — Fullscreen video**  
*As a user on a laptop, when a call becomes active (or I initiate one), I want the call to open as a fullscreen overlay so that I can see the remote peer's video clearly without wasted sidebar space.*

**Acceptance Criteria:**
- [ ] When `callState` transitions to `Active`, `CallPanel` renders as a `fixed inset-0 z-50` overlay covering the entire viewport.
- [ ] The overlay is displayed over all other UI elements including the chat panel and header.
- [ ] Remote video (`<video>`) fills 100% of the overlay width and height using `object-cover`.
- [ ] Local video preview is shown as a PIP thumbnail in the bottom-right corner of the overlay (minimum 160 × 120 px, draggable is a stretch goal).
- [ ] When `callState === CallState.Outgoing` a "Connecting…" message or animated indicator is shown in the fullscreen overlay instead of a sidebar.
- [ ] The `w-80` class and sidebar column in `RoomPage.tsx` are removed.

---

**US-02 — PIP (minimised) mode**  
*As a user, when I need to read or send chat messages during an active call, I want to minimise the call to a floating widget so I can interact with the chat panel without ending the call.*

**Acceptance Criteria:**
- [ ] A **Minimise** button (e.g., `⊡` pip icon) is visible inside the fullscreen overlay call controls.
- [ ] Clicking Minimise collapses the overlay into a floating draggable widget (minimum 240 × 135 px, ~16:9) anchored by default to the bottom-right corner of the viewport with a 16 px margin.
- [ ] In PIP mode the widget shows only the remote video (or local preview if remote is absent), plus a single **Restore** button and an **End Call** button.
- [ ] Clicking Restore expands the widget back to fullscreen overlay.
- [ ] The chat panel is fully interactive while PIP mode is active.
- [ ] PIP mode does not affect the underlying WebRTC streams — audio and video continue uninterrupted.
- [ ] PIP state is local-only (no signaling side-effects).

---

### 4.2 In-Call Controls

**US-03 — Mute / unmute audio**  
*As a user in an active call, I want to mute and unmute my microphone without ending the call.*

**Acceptance Criteria:**
- [ ] A **Mute** / **Unmute** toggle button is visible in the fullscreen overlay and in PIP mode.
- [ ] Toggling mute sets `audioTrack.enabled = false / true` on the local stream — it does **not** remove the track from the peer connection (avoids renegotiation).
- [ ] Button icon / label reflects current mute state.
- [ ] Mute state is local-only (no signaling).

---

**US-04 — Toggle camera (video calls only)**  
*As a user in an active video call, I want to turn my camera off and back on.*

**Acceptance Criteria:**
- [ ] A **Camera Off** / **Camera On** toggle button is visible when `localStream` contains a video track.
- [ ] Toggling camera sets `videoTrack.enabled = false / true` on the local stream (same principle as mute — no renegotiation).
- [ ] When the camera is off, the local PIP thumbnail shows a dark placeholder instead of a frozen frame.
- [ ] Button is hidden or disabled for audio-only calls (no video track).

---

**US-05 — End call button inside overlay**  
*As a user, I want an End Call button inside the fullscreen overlay so I don't have to navigate back to the header.*

**Acceptance Criteria:**
- [ ] A red **End Call** button is always visible in the fullscreen overlay and in PIP mode.
- [ ] Clicking it triggers the same `hangUp` flow as the existing header button (see US-07 for the signaling requirement).
- [ ] The existing header "End Call" button may remain as a secondary control or be hidden when the overlay is open — either is acceptable.

---

### 4.3 Sound Effects

**US-06 — Incoming call ringtone**  
*As a user whose peer initiates a call, I want to hear a ringtone while the `IncomingCallModal` is displayed so I notice the incoming call even if I am looking away.*

**Acceptance Criteria:**
- [ ] A looping ringtone audio clip begins playing as soon as `callState` becomes `CallState.Incoming`.
- [ ] The ringtone stops immediately when the user accepts *or* declines the call, or when the caller cancels (peer hangs up while ringing).
- [ ] The ringtone is played via the Web Audio API or an `<audio>` element with `loop` — not via any external service.
- [ ] If the browser blocks auto-play, the ringtone starts on the first user interaction (the modal itself is a UI event, so the Accept/Decline buttons qualify).
- [ ] Volume is reasonable — no louder than ~60% gain / volume.

---

**US-07 — New message notification sound**  
*As a user in a chat session, I want to hear a subtle notification sound when a new message arrives from the remote peer so I am alerted without having to watch the screen.*

**Acceptance Criteria:**
- [ ] A short, non-intrusive notification sound plays when a new `Message` is added whose `senderId !== peerId` (i.e., it is from the remote peer, not echoed from self).
- [ ] The sound does **not** play for messages sent by the local user.
- [ ] The sound does **not** play if the chat panel is focused / the message is in the visible viewport (stretch goal — acceptable if it always plays on remote messages).
- [ ] Sound is generated via Web Audio API (synthesised tone) or a bundled short audio asset.

---

**US-08 — Call connected / call ended feedback sounds**  
*As a user, I want to hear a brief sound when my call connects and when it ends so I have clear audio feedback about the call state.*

**Acceptance Criteria:**
- [ ] A "connected" tone (e.g., two short ascending beeps) plays when `callState` transitions from `Outgoing` or `Incoming` → `Active`.
- [ ] A "disconnected" tone (e.g., two short descending beeps or a brief end-call sound) plays when `callState` transitions from `Active` → `Idle`.
- [ ] Sounds are not replayed if the state transition is triggered programmatically without a real state change (idempotent; use a `useEffect` dependency on `callState`).
- [ ] Sounds play for both the caller and the callee.

---

### 4.4 Signaling Fixes

**US-09 — Decline call notifies the caller**  
*As the caller stuck in "Outgoing" state, I want the remote peer's decline action to send me a signal so my UI exits the Outgoing state immediately.*

**Acceptance Criteria:**
- [ ] A new `SignalingMessageType.CALL_DECLINE` value is added to the `SignalingMessageType` enum in `types/index.ts`.
- [ ] `declineCall` in `useRoom.ts` sends a `CALL_DECLINE` signal to the remote peer before clearing local state.
- [ ] The caller's `useRoom.ts` signaling handler listens for `CALL_DECLINE` and calls `endCall()` / `setCallState(CallState.Idle)` on receipt.
- [ ] After receiving `CALL_DECLINE`, the caller's UI returns to `CallState.Idle` and the outgoing call overlay/spinner is dismissed.
- [ ] `declineCall` in `useCall.ts` (if it exists independently) is kept consistent with the above.

---

**US-10 — Hang up notifies the remote peer**  
*As the remote peer in an active call, I want the hanging peer's action to send me a signal so my call state exits Active immediately rather than lingering.*

**Acceptance Criteria:**
- [ ] A new `SignalingMessageType.CALL_HANGUP` value is added to the `SignalingMessageType` enum in `types/index.ts`.
- [ ] `endCall` in `useRoom.ts` sends a `CALL_HANGUP` signal to `remotePeerIdRef.current` before stopping tracks.
- [ ] The remote peer's `useRoom.ts` signaling handler listens for `CALL_HANGUP`, calls `endCall()`, and transitions to `CallState.Idle`.
- [ ] `hangUp` in `useCall.ts` delegates entirely to `endCallFn()` — no duplicate state reset that could race with the signaling handler.
- [ ] The remote peer's overlay / PIP widget is dismissed on receipt.
- [ ] If `remotePeerIdRef.current` is `null` (peer already left), the signal send is skipped silently.

---

**US-11 — Audio-only call acceptance**  
*As the recipient of an audio-only call, I want the system to respect the caller's media type so that my camera is not activated when the caller chose voice-only.*

**Acceptance Criteria:**
- [ ] The `pendingOfferRef` stored in `useRoom.ts` is augmented to include a `video` boolean derived from parsing the offer SDP (presence of a non-rejected `m=video` line with direction `sendrecv` or `recvonly`).
- [ ] `acceptCall` in `useRoom.ts` calls `rtcRef.current.startCall(video)` where `video` is the value derived above, **not** hard-coded `true`.
- [ ] For an audio-only call, `getUserMedia` is called with `{ audio: true, video: false }` on the accepting side.
- [ ] For a video call, `getUserMedia` is called with `{ audio: true, video: { width: 1280, height: 720 } }`.
- [ ] The camera permission prompt is not shown when the caller initiated an audio-only call.
- [ ] The `CallPanel` / call overlay does not show remote video placeholder if neither stream contains video tracks.

---

## 5. Technical Constraints

### 5.1 Audio Assets / Web Audio API
- All sound effects **must** be either synthesised via the Web Audio API (no external network requests) or bundled as static assets in the Vite build (`src/client/src/assets/sounds/`).
- A single `useSoundFX` hook (or equivalent `SoundService` class) should centralise all audio logic to avoid scattered `AudioContext` instances.
- The `AudioContext` must be created lazily (on first user interaction) to comply with browser auto-play policies.

### 5.2 React / Component Architecture
- `CallPanel.tsx` must be refactored from a sidebar component to a **fullscreen overlay component** (tentative rename: `CallOverlay.tsx`).
- PIP mode state (`isPip: boolean`) lives in local React state within `CallOverlay` — it does **not** need to be in the Zustand store.
- `useCall.ts` and `useRoom.ts` must not be merged; signaling concerns stay in `useRoom`, UI/state concerns stay in `useCall`.

### 5.3 Signaling Protocol Extension
- Two new `SignalingMessageType` enum values required: `CALL_DECLINE = 'call_decline'` and `CALL_HANGUP = 'call_hangup'`.
- Both signals use the existing `SignalingMessage` shape — no new fields required.
- The server (`RoomManager.cs`) already relays arbitrary signaling messages by `toPeerId`; no server changes are required.

### 5.4 WebRTC — No Renegotiation for Mute/Camera Toggle
- Mute and camera toggle **must** use `track.enabled` toggling only.
- Removing and re-adding tracks triggers ICE renegotiation which can break the connection; this approach is explicitly forbidden.

### 5.5 Browser Support
- Target: Chromium 120+, Firefox 121+, Safari 17+ (current as of 2026-03).
- `AudioContext`, `getUserMedia`, `RTCPeerConnection` are all available in these targets without polyfills.

### 5.6 Accessibility
- Call controls (mute, camera, end, minimise) must have `aria-label` attributes.
- The PIP widget must be keyboard-focusable (Restore and End Call buttons reachable via Tab).
- Ringtone must not loop indefinitely if the tab is backgrounded for >60 s (stop after N loops as a fallback).

### 5.7 No New Dependencies
- Do not introduce new npm packages for sound playback or drag-and-drop.
- Draggable PIP widget: use CSS `position: fixed` + pointer event listeners (or a simple `translate` approach) — no external DnD library.

---

## 6. Edge Cases

| # | Scenario | Expected Behaviour |
|---|----------|--------------------|
| EC-01 | Caller hangs up while callee is seeing the `IncomingCallModal` | Callee receives `CALL_HANGUP`; modal is dismissed; `callState → Idle`; ringtone stops |
| EC-02 | Callee declines; caller has already navigated away / disconnected | `CALL_DECLINE` signal send fails silently (peer gone); caller side already cleaned up via `PEER_LEFT` |
| EC-03 | User is in PIP mode and the remote peer hangs up | PIP widget is dismissed; `callState → Idle`; endpoint sound plays |
| EC-04 | Audio-only call; callee accepts; callee has no camera | `getUserMedia({ video: false })` succeeds; no camera permission prompt |
| EC-05 | Video call; callee denies camera permission but accepts the call | Error surfaced to callee; `callState → Idle`; `CALL_DECLINE` sent back to caller |
| EC-06 | User mutes, then the call is ended | Local stream tracks are stopped cleanly regardless of `enabled` state |
| EC-07 | Ringtone audio file fails to load (e.g., 404 in dev) | Graceful fallback — `IncomingCallModal` still works; no uncaught exception |
| EC-08 | Multiple rapid state transitions (`Idle → Outgoing → Idle`) | `useEffect` sound trigger fires only once per real transition; debounce or ref guard if needed |
| EC-09 | User enters a room where a call is already active (page refresh mid-call) | `callState` resets to `Idle` on mount (store `clearRoom`); no stale overlay shown |
| EC-10 | Two peers initiate calls simultaneously (race) | One peer's `OFFER` arrives first; the other's `OFFER` is treated as an incoming call; both eventually converge |
| EC-11 | PIP widget dragged off-screen (e.g., closed browser DevTools resizes viewport) | Widget snaps back to nearest in-bounds position on `window.resize` |
| EC-12 | Browser tab loses focus while ringtone is looping | Ringtone continues (background audio is expected behaviour for an incoming call) |

---

## 7. Out-of-Scope Deferred Items

- **Ringtone selection** — UI to let users pick from multiple ringtone options.
- **Notification volume control** — per-user volume slider for sound effects.
- **Call duration timer** — elapsed time display in the overlay.
- **Network quality indicator** — packet loss / bitrate display.
- **Reconnection logic** — auto-retry if ICE fails mid-call.

---

## 8. Definition of Done

A pull request implementing this feature is considered **done** when all of the following are true:

### Functionality
- [ ] **US-01 through US-11** acceptance criteria are fully met.
- [ ] `callState === Idle` ↔ no overlay, no PIP widget visible.
- [ ] `callState === Outgoing` → fullscreen overlay with "Connecting…" state.
- [ ] `callState === Incoming` → `IncomingCallModal` with looping ringtone.
- [ ] `callState === Active` → fullscreen overlay (or PIP) with call controls.
- [ ] Declining a call sends `CALL_DECLINE`; caller returns to `Idle`.
- [ ] Hanging up sends `CALL_HANGUP`; remote peer returns to `Idle`.
- [ ] Audio-only call acceptance does not trigger camera permission.
- [ ] All five sound events trigger: ringtone, message notification, call connected, call ended, (optionally) call declined.

### Code Quality
- [ ] `CallPanel.tsx` replaced (or fully refactored) into a fullscreen overlay; the `w-80` sidebar pattern is gone.
- [ ] `RoomPage.tsx` no longer renders `CallPanel` as a flex column sibling to `ChatPanel`.
- [ ] `CALL_DECLINE` and `CALL_HANGUP` are present in `SignalingMessageType` enum.
- [ ] `acceptCall` in `useRoom.ts` derives the `video` boolean from the pending offer SDP.
- [ ] Sound logic is centralised in one hook or service — no scattered `new AudioContext()` calls.
- [ ] `tsc --noEmit` passes with zero errors.
- [ ] No `console.error` calls remain for expected code paths (error boundary / user-visible messaging instead).

### Testing
- [ ] Manual test matrix covering EC-01 through EC-12 executed and documented in `verification-results.md`.
- [ ] Two-browser test (Chrome + Firefox) confirming cross-browser signaling and audio.
- [ ] Audio-only call tested end-to-end without camera permission prompt on accepting side.

### Review
- [ ] No new npm dependencies added without justification.
- [ ] All ARIA labels added to new interactive elements.
- [ ] Feature branch merged via PR with at least one reviewer approval.

---

## 9. File Change Surface (Anticipated)

| File | Change Type | Summary |
|------|-------------|---------|
| `src/client/src/types/index.ts` | Modify | Add `CALL_DECLINE`, `CALL_HANGUP` to `SignalingMessageType` |
| `src/client/src/hooks/useRoom.ts` | Modify | `declineCall` sends signal; `endCall` sends signal; `acceptCall` derives `video` from SDP; handle `CALL_DECLINE`/`CALL_HANGUP` |
| `src/client/src/hooks/useCall.ts` | Modify (minor) | Ensure `hangUp` does not double-reset state after signaling handler fires |
| `src/client/src/components/CallPanel.tsx` | Major refactor | Rewrite as fullscreen overlay with PIP mode and in-call controls |
| `src/client/src/components/RoomPage.tsx` | Modify | Remove sidebar `CallPanel`; render `CallOverlay`; remove header "End Call" button if redundant |
| `src/client/src/components/IncomingCallModal.tsx` | Modify | Integrate ringtone start/stop |
| `src/client/src/hooks/useSoundFX.ts` | **New** | Centralised Web Audio API hook for all sound effects |
| `src/client/src/assets/sounds/` | **New** (optional) | Bundled audio assets if not synthesised |
| `src/client/src/services/webrtcService.ts` | No change expected | Mute/camera toggle operates on `stream.getTracks()` directly from component |
