# Requirements: Ephemeral Private Chat

**Sub-Agent**: Strategist
**Feature Name**: `ephemeral-private-chat`
**Date**: 2026-03-27
**Status**: Draft — Pending Orchestrator Approval

---

## 1. Problem Statement & User Value

### Problem Statement

Modern communication platforms demand account creation, store message histories indefinitely on remote servers, and expose users to data breaches, surveillance, and identity tracking. Even "private" messaging apps retain metadata, require phone numbers or email addresses, and can be compelled by legal process to disclose conversation records.

There is no mainstream, zero-friction, anonymous channel for users who need to communicate privately for a limited time — without leaving any trace.

### User Value

This application delivers a **zero-identity, zero-storage, privacy-first communication channel** with the following guarantees:

| User Need | How This Feature Addresses It |
|---|---|
| Communicate without revealing identity | No signup, no login, no personal data collected |
| Prevent server-side interception | Messages are encrypted on-device; server handles only signaling |
| Prevent data leaks from server breach | Server stores no messages, no user data |
| Temporary communication without history | Two storage modes: RAM-only ephemeral and 24 h auto-deleting IndexedDB |
| Secure link-based room invites | Encryption key lives only in URL fragment — never transmitted to server |
| Real-time audio/video when needed | WebRTC MediaStreams available once P2P channel is established |

### Target Users

- Journalists communicating with sources
- Activists in high-surveillance environments
- Individuals sharing sensitive information with known contacts
- Anyone who values "leave no trace" communication

---

## 2. User Stories

### Theme A — Anonymous Access & Room Lifecycle

**US-01** — Create a Room
> As a **privacy-conscious user**, I want to **create a new chat room without providing any personal information**, so that **I can start communicating immediately without an account or identity trail**.

**US-02** — Share an Invite Link
> As a **room creator**, I want to **receive a single shareable URL that contains both the room ID and the encryption key in the fragment**, so that **I can invite participants by sharing one link without the server ever seeing the key**.

**US-03** — Join a Room via Link
> As an **invited participant**, I want to **open a room URL and be connected automatically**, so that **joining requires no friction and no registration**.

**US-04** — Room Auto-Destruction on Inactivity
> As a **participant**, I want **the room to automatically expire after a period of inactivity**, so that **abandoned rooms do not persist indefinitely**.

**US-05** — Room Auto-Destruction When All Users Leave
> As a **participant**, I want **the room to be destroyed when the last participant leaves**, so that **a ghost room cannot be re-entered after all participants have gone**.

---

### Theme B — End-to-End Encryption

**US-06** — Message Encryption Before Transmission
> As a **participant**, I want **every message to be encrypted on my device before it leaves my browser**, so that **the signaling server and any network intermediary cannot read my messages**.

**US-07** — Key Isolation via URL Fragment
> As a **participant**, I want **the encryption key to exist only in the URL fragment (`#key`)**, so that **the key is never sent to the server in HTTP requests or WebSocket frames**.

**US-08** — Transparent Decryption for Recipients
> As a **recipient**, I want **messages to be decrypted automatically on arrival using the key from my URL fragment**, so that **i read plaintext without any manual key management**.

---

### Theme C — Peer-to-Peer Text Messaging

**US-09** — Send Text Messages via DataChannel
> As a **participant**, I want to **send text messages directly to other participants over a WebRTC DataChannel**, so that **messages travel peer-to-peer and never pass through the server**.

**US-10** — Ephemeral Storage Mode
> As a **participant who wants maximum privacy**, I want to **choose Ephemeral mode where messages exist only in browser RAM**, so that **refreshing the page or closing the tab destroys all message history**.

**US-11** — Temporary Storage Mode
> As a **participant who needs brief session continuity**, I want to **choose Temporary mode where messages are stored in IndexedDB and automatically deleted after 24 hours**, so that **I can recover context after an accidental refresh within the same day**.

**US-12** — Message Auto-Expiry
> As a **participant**, I want **all messages to expire and be deleted after 24 hours regardless of storage mode**, so that **no historical record accumulates beyond one day**.

---

### Theme D — Audio / Video Calls

**US-13** — Initiate Audio Call
> As a **participant**, I want to **start a voice call with another participant in the room**, so that **I can communicate verbally using the same encrypted, temporary session**.

**US-14** — Initiate Video Call
> As a **participant**, I want to **start a video call with another participant in the room**, so that **I can communicate face-to-face without an external platform**.

**US-15** — NAT Traversal via STUN/TURN
> As a **participant behind a restrictive NAT or firewall**, I want **the application to automatically use STUN and TURN servers for connection setup**, so that **WebRTC connections succeed even in constrained network environments**.

---

### Theme E — Security & Trust

**US-16** — Cryptographically Random Room IDs
> As a **participant**, I want **room IDs to be generated with cryptographic randomness**, so that **rooms cannot be guessed or brute-forced by an attacker**.

**US-17** — Server Blindness to Encrypted Content
> As a **participant**, I want to **be certain the backend server only processes WebRTC signaling and never stores or logs message content**, so that **a server compromise cannot expose my conversations**.

**US-18** — No Persistent Server-Side State Beyond Signaling
> As a **participant**, I want **the backend to discard all room-related data after the room expires**, so that **there is no residual data for a legal request or breach to expose**.

---

## 3. Acceptance Criteria

### AC-01: Create a Room (US-01)

1. Navigating to the application root presents a "Create Room" control requiring no personal information.
2. Clicking "Create Room" generates a new room without any authentication prompt.
3. No cookies, local storage entries, or server-side user records are created for the creator's identity.
4. Room creation completes in under 1 second under normal network conditions.

---

### AC-02: Share an Invite Link (US-02)

5. After room creation, the application displays a full URL in the format `https://[host]/room/{roomId}#{encryptionKey}`.
6. The `roomId` segment is a minimum 128-bit cryptographically random value encoded as URL-safe Base64 or hex.
7. The `encryptionKey` fragment is a minimum 256-bit AES-GCM key encoded as URL-safe Base64.
8. The displayed URL is copyable to clipboard in a single user action.
9. The fragment (`#encryptionKey`) is never included in any HTTP request header, WebSocket message, or server log.

---

### AC-03: Join a Room via Link (US-03)

10. Opening a valid room URL in a browser navigates directly to the chat room with no login or data-entry step.
11. The encryption key is parsed from the URL fragment client-side only and held in JavaScript memory.
12. If the room does not exist (expired or never created), the user receives a clear "Room not found or expired" message.
13. Joining a room that already has active participants triggers WebRTC signaling via the backend WebSocket.

---

### AC-04: Room Auto-Destruction on Inactivity (US-04)

14. If no messages are sent and no peers are connected for a configurable inactivity window (default: 30 minutes), the server marks the room as expired.
15. After expiry, any WebSocket connection to the room is closed by the server with an appropriate close code.
16. The frontend detects the closure and displays "Room expired due to inactivity" to any remaining connected clients.

---

### AC-05: Room Auto-Destruction When All Users Leave (US-05)

17. When the last participant's WebSocket connection closes (gracefully or via disconnect), the server immediately destroys the room's signaling state.
18. Any subsequent attempt to join the same room URL after all users have left returns a "Room not found" response.
19. No room data persists on the server after destruction.

---

### AC-06: Message Encryption Before Transmission (US-06)

20. All outbound messages are encrypted using the Web Crypto API (`SubtleCrypto.encrypt`) with AES-GCM-256 before being written to the WebRTC DataChannel.
21. Encryption is performed synchronously within the sending browser — the plaintext is never written to network buffers.
22. A unique 96-bit IV (Initialization Vector) is generated per message and prepended to the ciphertext payload.
23. No plaintext message content appears in WebSocket frames, server logs, or network inspection tools.

---

### AC-07: Key Isolation via URL Fragment (US-07)

24. The encryption key is derived exclusively from the URL fragment (`window.location.hash`) and never from server-supplied data.
25. The key is not written to `localStorage`, `sessionStorage`, cookies, or any network request.
26. Navigating to the room URL without the fragment (`#key` absent) renders the room inaccessible and displays a "Missing encryption key" error.

---

### AC-08: Transparent Decryption for Recipients (US-08)

27. Messages received over the DataChannel are automatically decrypted using `SubtleCrypto.decrypt` with the room's key.
28. Successfully decrypted messages are rendered in the chat UI as plaintext.
29. A message that fails decryption (e.g., corrupted or tampered payload) is discarded and a UI warning is shown: "A message could not be decrypted."
30. Decryption failure for one message does not disrupt decryption of subsequent messages.

---

### AC-09: Send Text Messages via DataChannel (US-09)

31. Text messages are transmitted exclusively over WebRTC `RTCDataChannel` — no message content passes through the backend server.
32. Messages are delivered in under 500 ms on a LAN or low-latency connection.
33. The chat UI displays the sender's ephemeral display name (randomly assigned) alongside each message.
34. Message delivery is acknowledged; if a DataChannel is unavailable (e.g., peer disconnected), the sender receives an appropriate error.

---

### AC-10: Ephemeral Storage Mode (US-10)

35. In Ephemeral mode, messages are stored only in the component's in-memory state (JavaScript heap).
36. A page refresh, tab close, or browser crash results in complete loss of the message history with no recovery path.
37. No writes to `localStorage`, `sessionStorage`, `IndexedDB`, or cookies occur in Ephemeral mode.
38. The UI clearly labels the active mode as "Ephemeral — messages will be lost on refresh."

---

### AC-11: Temporary Storage Mode (US-11)

39. In Temporary mode, messages are persisted to `IndexedDB` using the room's key as part of the store namespace.
40. On page reload within the same browser, previously received messages are re-loaded from IndexedDB and rendered.
41. Each message record in IndexedDB has a `createdAt` timestamp; a background cleanup job deletes records older than 24 hours.
42. The UI clearly labels the active mode as "Temporary — messages auto-delete after 24 hours."
43. Switching from Temporary to Ephemeral mode purges all IndexedDB entries for the current room immediately.

---

### AC-12: Message Auto-Expiry (US-12)

44. Regardless of storage mode, no message persists in any client-side store beyond 24 hours from its `createdAt` time.
45. The cleanup routine runs at a minimum every 15 minutes and on page load.
46. Expired messages are removed from the UI without a page reload.

---

### AC-13 & AC-14: Audio / Video Calls (US-13, US-14)

47. Clicking "Start Audio Call" triggers a WebRTC offer/answer exchange via the backend signaling channel.
48. Once the `RTCPeerConnection` reaches the `connected` state, bi-directional audio is streamed.
49. Clicking "Start Video Call" follows the same flow and includes video tracks from the local camera.
50. Both parties must explicitly grant browser media permissions; failure to grant displays a clear "Permission denied" message.
51. The call UI provides mute (audio) and camera-off (video) toggles.
52. Ending a call from either side terminates the `RTCPeerConnection` tracks for both parties.

---

### AC-15: NAT Traversal via STUN/TURN (US-15)

53. The application ICE configuration includes at least one STUN server (e.g., `stun.l.google.com:19302`).
54. A configured TURN server is used as fallback when direct and STUN-assisted connections fail.
55. TURN credentials are short-lived (TTL ≤ 24 h) and never exposed client-side beyond the current session.
56. WebRTC connection establishment succeeds in at least symmetric NAT environments within 10 seconds.

---

### AC-16: Cryptographically Random Room IDs (US-16)

57. Room IDs are generated using `crypto.getRandomValues` (browser) or an equivalent CSPRNG on the server.
58. Room IDs are a minimum of 128 bits of entropy (e.g., 22+ URL-safe Base64 characters).
59. The server rejects room creation requests that provide a client-supplied room ID — IDs are always server-generated.

---

### AC-17 & AC-18: Server Blindness & No Persistent State (US-17, US-18)

60. Server-side code contains no logic to read, log, store, or forward message payloads.
61. The backend stores only: room ID (ephemeral, in-memory), WebSocket connection handles, and ICE/SDP signaling data (discarded after exchange).
62. Server-side room state is held exclusively in memory (no database writes); a server restart clears all rooms.
63. No server logs capture message content, encryption keys, or URL fragments.
64. A code review confirms no accidental logging of message content in any middleware, filter, or error handler.

---

## 4. Edge Cases & Constraints

### Network & Connectivity

| Edge Case | Expected Behavior |
|---|---|
| WebRTC ICE negotiation fails (all candidates exhausted) | Show "Connection failed" error; offer reconnect via new signaling cycle |
| TURN server unavailable | Warn user that media relay is unavailable; text-only fallback via DataChannel if possible |
| Signaling WebSocket disconnects mid-session | Attempt reconnect with exponential back-off (max 3 retries); display "Reconnecting…" indicator |
| Peer navigates away while call is active | Remote party's call UI shows "Peer disconnected"; call is torn down cleanly |
| Multiple peers in one room (>2) | System must support mesh topology for DataChannel messaging; for calls, define explicit maximum peers (e.g., 4) |

### Storage & State

| Edge Case | Expected Behavior |
|---|---|
| IndexedDB quota exceeded in Temporary mode | Gracefully degrade to Ephemeral mode; notify user of storage constraint |
| User opens same room in two tabs | Each tab maintains a separate WebRTC peer identity; room sees both as distinct participants |
| User clears browser data manually | All Temporary mode messages are lost; app gracefully handles empty store on next load |
| Cleanup job misses 24 h window (e.g., laptop sleep) | On next page load, expired messages are purged before rendering |
| IndexedDB unavailable (private browsing on some browsers) | Fall back to Ephemeral mode silently; notify user |

### Security

| Edge Case | Expected Behavior |
|---|---|
| URL fragment leaked via Referer header | Application must set `Referrer-Policy: no-referrer` to prevent fragment leakage |
| Attacker replays encrypted message | IV uniqueness per message prevents replay; duplicate IV messages should be discarded |
| Man-in-the-middle on signaling channel | Signaling served over WSS (TLS); DTLS in WebRTC provides end-to-end transport security |
| Room ID collision | Server checks for uniqueness before confirming creation; statistically negligible at 128-bit entropy |
| Participant sends corrupt/tampered ciphertext | Decryption fails; message is silently dropped with UI warning (see AC-29) |
| TURN server logs traffic | TURN traffic is still DTLS-encrypted; TURN server sees only metadata (timing, size), not plaintext |

### Browser Compatibility

| Constraint | Notes |
|---|---|
| Web Crypto API | Required; not available in HTTP (non-TLS) contexts → application must be served over HTTPS |
| WebRTC DataChannels | Supported in all modern browsers (Chrome, Firefox, Safari 15+, Edge); IE not supported |
| IndexedDB | Supported in all modern browsers; may be restricted in private/incognito mode |
| `crypto.getRandomValues` | Available in all modern browsers; polyfill not acceptable for security-critical use |

### Backend Constraints

| Constraint | Notes |
|---|---|
| In-memory only | No database. Server restart destroys all active rooms — acceptable given ephemeral design goal |
| Horizontal scaling | Multiple backend instances require a shared in-memory store (e.g., Redis pub/sub) for WebSocket routing; out of scope for v1 |
| TURN server cost | Relayed media incurs bandwidth costs; TURN usage should be monitored |

---

## 5. Priority & Feature Dependencies

### Priority Levels

| Level | Meaning |
|---|---|
| P0 — Must Have | Core functionality; application unusable without it |
| P1 — Should Have | High-value feature; significantly degrades experience if absent |
| P2 — Nice to Have | Useful enhancement; can ship v1 without it |
| P3 — Future | Planned for later milestone |

### Feature Dependency Map

```
P0: Anonymous Room Creation & Signaling Backend
    └─► P0: Secure Invite Link (URL fragment key)
            └─► P1: End-to-End Encryption (Web Crypto API)
                    └─► P1: WebRTC DataChannel Text Messaging
                                └─► P1: Ephemeral Storage Mode (RAM)
                                └─► P1: Temporary Storage Mode (IndexedDB, 24h expiry)
                                └─► P1: Message Auto-Expiry (24h cleanup)
                    └─► P1: Room Auto-Destruction (inactivity + last user leaves)
                    └─► P2: Audio/Video Calls (MediaStreams)
                                └─► P2: STUN/TURN NAT Traversal
P3: One-time invite links
P3: QR code join
P3: Join approval / waiting room
P3: Forward secrecy (key rotation per session)
```

### Prioritized Feature Table

| ID | Feature | Priority | Depends On |
|---|---|---|---|
| F-01 | Anonymous room creation (no auth) | P0 | — |
| F-02 | Cryptographically random room + key generation | P0 | — |
| F-03 | Signaling backend (ASP.NET Core WebSockets) | P0 | F-01 |
| F-04 | Invite URL with fragment key | P0 | F-02 |
| F-05 | AES-GCM-256 E2EE via Web Crypto API | P1 | F-04 |
| F-06 | WebRTC DataChannel text messaging | P1 | F-03, F-05 |
| F-07 | Ephemeral (RAM-only) storage mode | P1 | F-06 |
| F-08 | Temporary (IndexedDB, 24 h) storage mode | P1 | F-06 |
| F-09 | Message and room auto-destruction | P1 | F-06, F-08 |
| F-10 | Room expiry on inactivity / last leave | P1 | F-03 |
| F-11 | WebRTC audio call (MediaStream) | P2 | F-06 |
| F-12 | WebRTC video call (MediaStream) | P2 | F-11 |
| F-13 | STUN/TURN configuration | P2 | F-11 |
| F-14 | One-time invite links | P3 | F-04 |
| F-15 | QR code room joining | P3 | F-04 |
| F-16 | Forward secrecy / key rotation | P3 | F-05 |

---

## 6. Definition of Done

A feature iteration of Ephemeral Private Chat is considered **Done** when ALL of the following conditions are satisfied:

### Functional Completeness
- [ ] All P0 and P1 acceptance criteria (AC-01 through AC-18) pass.
- [ ] All user stories (US-01 through US-18) are demonstrable end-to-end in a browser.
- [ ] Both Ephemeral and Temporary storage modes are selectable by the user and behave per AC-10 and AC-11.
- [ ] Room creation, link sharing, joining, messaging, and room destruction complete without errors in Chrome, Firefox, and Safari.

### Security Validation
- [ ] No plaintext message content appears in server logs, WebSocket frames, or browser DevTools Network tab.
- [ ] The encryption key (`#fragment`) is confirmed absent from all HTTP request URLs, headers, and WebSocket payloads (verified via network inspection).
- [ ] `Referrer-Policy: no-referrer` header is present on all served pages.
- [ ] HTTPS is enforced; the application refuses to run (or shows a blocking warning) over plain HTTP.
- [ ] AES-GCM encryption with a unique IV per message is confirmed via code review.
- [ ] Server-side code review confirms zero message persistence and zero key handling.

### Code Quality
- [ ] TypeScript strict mode is enabled on the React frontend; no `any` types on security-critical paths.
- [ ] Backend (ASP.NET Core) passes static analysis with no high or critical findings.
- [ ] Unit tests cover: key generation, encryption, decryption, IV uniqueness, and IndexedDB cleanup logic.
- [ ] Integration tests cover: WebSocket signaling handshake, WebRTC offer/answer exchange, and DataChannel message delivery.
- [ ] No console errors or unhandled promise rejections in normal operation flows.

### Non-Functional
- [ ] Room creation to first message delivered in under 3 seconds on a 50 Mbps connection.
- [ ] IndexedDB cleanup runs within 15 minutes of the 24 h expiry threshold without a page reload.
- [ ] Application is accessible over HTTPS with a valid TLS certificate in the deployed environment.

### Documentation
- [ ] `design-spec.md` (Architect) is approved and linked from this file.
- [ ] `implementation-notes.md` (Engineer) documents all non-obvious technical decisions.
- [ ] `verification-results.md` (Auditor) confirms Pass/Fail for all acceptance criteria above.
- [ ] README updated with setup instructions for local STUN/TURN and backend development.

### Orchestrator Sign-Off
- [ ] Lead Orchestrator has reviewed and approved all four feature documents.
- [ ] No open P0 or P1 blockers remain in the issue tracker.
- [ ] Feature branch merged to main with CI passing.

---

*Strategist output complete. Ready for Orchestrator review before handoff to Architect.*
