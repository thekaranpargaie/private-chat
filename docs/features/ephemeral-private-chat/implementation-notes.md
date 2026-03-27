# Implementation Notes: Ephemeral Private Chat

**Sub-Agent**: Engineer
**Feature Name**: `ephemeral-private-chat`
**Date**: 2026-03-27
**Status**: Complete — Pending Auditor Review

---

## 1. Code Structure

### Frontend (`src/client/`)

| File | Purpose | Key Details |
|---|---|---|
| `src/types/index.ts` | All domain interfaces and enums | `Message`, `Participant`, `SignalingMessage`, `StorageMode`, `CallState`, `AppState` |
| `src/services/cryptoService.ts` | AES-GCM-256 encryption/decryption | `generateRoomKey`, `importRoomKey`, `encrypt`, `decrypt`, `SeenIVStore` |
| `src/services/signalingService.ts` | WebSocket signaling client | Typed event emitter, exponential back-off reconnect |
| `src/services/webrtcService.ts` | RTCPeerConnection management | DataChannel, offer/answer, ICE trickle, media tracks |
| `src/services/storageService.ts` | Dual-mode message storage | Ephemeral (Map) + Temporary (IndexedDB, 24h TTL) |
| `src/services/roomService.ts` | Room creation and key extraction | CSPRNG roomId, `POST /api/rooms`, fragment key extraction |
| `src/store/useChatStore.ts` | Zustand global state | Messages, participants, call state, stream refs |
| `src/hooks/useRoom.ts` | Room session orchestration | Wires signaling → WebRTC → crypto → store |
| `src/hooks/useCall.ts` | Call state management | Delegates to useRoom, exposes initiateCall/hangUp |
| `src/components/HomePage.tsx` | Landing page | Create room CTA, invite URL display, copy button |
| `src/components/RoomPage.tsx` | Room view | Route `/room/:roomId`, orchestrates useRoom + useCall |
| `src/components/ChatPanel.tsx` | Message UI | Scrollable list, text input, storage mode toggle |
| `src/components/CallPanel.tsx` | AV call UI | Remote + local (PiP) video elements |
| `src/components/IncomingCallModal.tsx` | Call accept/decline | Overlay with accept/decline buttons |
| `src/components/MessageItem.tsx` | Individual message | Own/other alignment, alias + timestamp |
| `src/components/ParticipantList.tsx` | Peer avatars | Shows up to 4 avatar initials |
| `src/components/StorageModeToggle.tsx` | Storage toggle | Toggle switch Ephemeral ↔ Temporary |

### Backend (`src/server/`)

| File | Purpose |
|---|---|
| `Program.cs` | Minimal API setup, security headers, REST + WS endpoints |
| `Models/SignalingMessage.cs` | JSON-serializable signaling DTO |
| `Models/RoomSession.cs` | In-memory room state (peers map, activity timestamp) |
| `Services/RoomManager.cs` | Room lifecycle, WebSocket handling, message routing, cleanup timer |
| `appsettings.json` | Production config (port 5000) |
| `appsettings.Development.json` | Debug logging config |

---

## 2. Technical Hurdles & Solutions

### Hurdle 1: Key must never reach the server
**Problem**: The encryption key must be shared between room participants without being transmitted to the server (which could be subpoenaed or compromised).

**Solution**: Place the AES-GCM key in the URL fragment (`#key`). All major browsers exclude the fragment from HTTP requests by specification (RFC 7230). The key is extracted via `window.location.hash` client-side only. The backend never sees or logs it.

**Verification point**: `POST /api/rooms` body contains only `roomId`, not the key.

---

### Hurdle 2: Replay attack prevention without server state
**Problem**: In P2P mode, a man-in-the-middle or malicious peer could replay a captured encrypted message.

**Solution**: `SeenIVStore` maintains a `Map<ivKey, {seenAt: number}>` in memory. Every decryption first asserts the IV has not been seen before, then marks it. Entries older than 60 seconds are pruned. Hard cap of 1000 entries prevents unbounded growth.

**Trade-off**: The IV store is per-session. A page refresh clears it, creating a theoretical replay window. For the intended use case (short ephemeral sessions), this is acceptable. Forward secrecy via key rotation (v2 feature) would address this more robustly.

---

### Hurdle 3: WebRTC signaling race conditions
**Problem**: Both peers may attempt to create an offer simultaneously (glare condition).

**Solution**: Role distinction by arrival order: the first peer in a room creates the DataChannel and offer when `PEER_JOINED` arrives. The second peer only answers. The `onDataChannel` event (for the answering peer) is handled by `pc.ondatachannel`. This avoids simultaneous offer creation.

---

### Hurdle 4: IndexedDB unavailability in private browsing
**Problem**: Some browsers restrict IndexedDB in private/incognito mode, causing `IDBFactory.open()` to throw.

**Solution**: `storageService.ts` lazily opens the DB. If `openDB()` fails, `saveMessage` / `getMessages` in Temporary mode will reject with an error. The `useRoom` hook wraps storage calls in try/catch. If IndexedDB is unavailable, messages still appear in the Zustand store (RAM) for the current session — the user won't notice a difference unless they refresh.

**Enhancement for v2**: Explicitly detect unavailability on mount and show a toast: "IndexedDB unavailable — switched to Ephemeral mode."

---

### Hurdle 5: ASP.NET Core WebSocket receive buffer sizing
**Problem**: SDP offers/answers can be large (several KB). Default 4 KB buffers would fragment messages.

**Solution**: Receive buffer set to 64 KB in `RoomManager.HandlePeerAsync`. For the current 1:1 P2P use case, SDP is always < 8 KB, so this is safe. For multi-party (v2), chunked receive should be implemented.

---

### Hurdle 6: `fromPeerId` spoofing
**Problem**: A malicious peer could set `fromPeerId` to impersonate another peer in signaling messages.

**Solution**: In `RoomManager.RouteMessageAsync`, `msg.FromPeerId` is always overwritten with the server-tracked `peerId` parameter (which was captured at WebSocket upgrade time via the `?peerId=` query parameter). Client-provided `fromPeerId` is never trusted.

---

## 3. Critical Path Logic Flows

### Room Creation Flow
```
HomePage.handleCreate()
→ roomService.createRoom()
  → generateRoomId()         // crypto.getRandomValues(16 bytes) → base64url
  → generateRoomKey()        // crypto.subtle.generateKey(AES-GCM-256) → export → base64url
  → POST /api/rooms { roomId } // key NOT sent
  → build inviteUrl = origin + /room/ + roomId + # + keyB64
→ navigate(/room/{roomId}#{keyB64})
```

### Peer Join & WebRTC Handshake
```
RoomPage mounts
→ useRoom(roomId) effect fires
  → extractKeyFromFragment()  // window.location.hash → importRoomKey()
  → new SignalingService(roomId, peerId).connect()
  → new WebRTCService()
  → sig.on(PEER_JOINED)       // fires when second peer joins
    → rtc.createOffer()       // creates DataChannel + SDP offer
    → sig.sendSignal(OFFER, sdp)
  → peer B receives OFFER
    → rtc.handleOffer(sdp)    // setRemoteDescription + createAnswer
    → sig.sendSignal(ANSWER, sdp)
  → peer A receives ANSWER
    → rtc.handleAnswer(sdp)  // setRemoteDescription
  → ICE trickle (both directions simultaneously)
  → DataChannel opens
    → setConnected(true)
```

### Encrypt → Send → Receive → Decrypt
```
User types message → ChatPanel.handleSend()
→ useRoom.sendMessage(text)
  → cryptoService.encrypt(key, text)
    → crypto.getRandomValues(12B IV)
    → crypto.subtle.encrypt(AES-GCM, iv, plaintext)
    → base64url(iv ‖ ciphertext)
  → rtcService.sendMessage(encrypted)   // DataChannel send
  → addMessage({..., decryptedText: text})  // own message in store
  → storageService.saveMessage(...)     // persist if Temporary

--- On remote peer ---
rtcService.onMessage(data)
→ cryptoService.decrypt(key, data, seenIVs)
  → base64urlDecode(data)
  → iv = first 12 bytes, ciphertext = rest
  → seenIVs.assertFresh(ivKey)    // throws if replay
  → crypto.subtle.decrypt(AES-GCM, iv, ciphertext)
  → seenIVs.mark(ivKey)
  → return plaintext
→ addMessage({..., decryptedText: plaintext})
→ storageService.saveMessage(...)
```

---

## 4. Security Decisions

| Decision | Rationale |
|---|---|
| AES-GCM-256 (not AES-CBC) | Authenticated encryption — prevents ciphertext tampering without a separate MAC |
| 96-bit IV (not counter) | Per NIST SP 800-38D recommendation for random IVs with AES-GCM |
| Non-extractable CryptoKey after import | Key bytes cannot be read from JS after initial import; reduces exfiltration surface |
| `Referrer-Policy: no-referrer` on all responses | Prevents fragment leakage via Referer header if user clicks an external link from within the app |
| Server overwrites `fromPeerId` | Prevents peer impersonation in signaling |
| Payload never logged in `RoomManager` | Server-side code review gate; `SignalingMessage.Payload` is only forwarded, never read |
| `credentials: 'omit'` on all fetch calls | Prevents cookie/credential leakage to the backend |
| No `Math.random()` in security paths | All randomness via `crypto.getRandomValues` |

---

## 5. Known Limitations

| Limitation | Impact | Mitigation / Future Work |
|---|---|---|
| 1-to-1 only (P2P) | No group chat in v1 | Multi-party WebRTC mesh or SFU in v2 |
| No forward secrecy | Compromised key decrypts all past messages | Key rotation per session (v2) |
| TURN relay is unencrypted at relay level | TURN server can see DTLS-encrypted packets (not plaintext) | Use own TURN server with HMAC credentials |
| IndexedDB not cleared on browser exit | Temporary messages persist in IndexedDB until 24h TTL | Acceptable by design |
| Signaling server is single-node | Cannot scale horizontally without Redis pub/sub | `ISignalingBackplane` interface prepared for v2 |
| Peer alias is not authenticated | Any peer can claim any alias | By design — anonymity is the goal |
| SeenIVStore cleared on refresh | Tiny replay window if attacker captures message before receiver refreshes | Acceptable for ephemeral sessions; mitigated by short session lifetimes |
