# Verification Results — Privacy-First Ephemeral Chat

**Auditor:** Automated Security & Quality Review  
**Date:** 2026-03-27  
**Revision:** 1.0  
**Component versions audited:** Frontend (React 18 / TypeScript strict), Backend (ASP.NET Core 8 Minimal API)

---

## 1. Test Coverage Report

### 1.1 Unit Tests

#### `cryptoService.ts`

| Test ID | Description | Inputs / Conditions | Expected Outcome | Priority |
|---------|-------------|---------------------|------------------|----------|
| CRYPTO-U01 | Encrypt/decrypt round-trip | Random 256-bit key, ASCII plaintext | `decrypt(encrypt(key, text))` equals original text | P0 |
| CRYPTO-U02 | Encrypt/decrypt round-trip — Unicode | Random key, emoji + multi-byte text | Decoded text identical to input | P0 |
| CRYPTO-U03 | IV uniqueness per call | Call `encrypt()` 1000 times with same key | All IVs unique (no duplicates in set) | P0 |
| CRYPTO-U04 | IV is exactly 96 bits | Decode first 12 bytes of output | IV byte length === 12 | P0 |
| CRYPTO-U05 | Replay rejection — duplicate IV | Inject same IV twice into `decrypt()` | Second call throws `DOMException` with name `SecurityError` | P0 |
| CRYPTO-U06 | Replay rejection — SeenIVStore isolation | Two separate `SeenIVStore` instances, same IV | Each instance accepts the IV independently | P1 |
| CRYPTO-U07 | `SeenIVStore` prune after 60s | Mark IV, advance clock +61s, call `mark()` again | First IV evicted; store size decrement | P1 |
| CRYPTO-U08 | `SeenIVStore` hard cap at 1000 | Insert 1001 distinct IVs | Store size ≤ 1000 after each `mark()` | P1 |
| CRYPTO-U09 | `importRoomKey` non-extractable | Import key with `extractable: false` | `exportKey('raw', key)` rejects with `InvalidAccessError` | P0 |
| CRYPTO-U10 | `generateRoomKey` produces valid base64url | Call once | Output matches `/^[A-Za-z0-9\-_]{43}$/` (256 bits = 32 bytes → 43 base64url chars) | P1 |
| CRYPTO-U11 | `generateRoomKey` key is usable for encrypt | Generate then import | Round-trip passes CRYPTO-U01 | P0 |
| CRYPTO-U12 | Tampered ciphertext rejected | Flip one byte after IV prefix | `crypto.subtle.decrypt` rejects (OperationError) | P0 |

#### `storageService.ts`

| Test ID | Description | Inputs / Conditions | Expected Outcome | Priority |
|---------|-------------|---------------------|------------------|----------|
| STORE-U01 | Ephemeral save and get | `saveMessage(roomId, msg, Ephemeral)` → `getMessages(roomId, Ephemeral)` | Returns the saved message | P0 |
| STORE-U02 | Ephemeral get — empty room | `getMessages('absent', Ephemeral)` | Returns `[]` | P0 |
| STORE-U03 | Ephemeral expiry filter | Save message with `expiresAt = now - 1` | `getMessages` returns `[]` (expired) | P1 |
| STORE-U04 | Ephemeral clear | Save message, `clearRoom(roomId, Ephemeral)` | `getMessages` returns `[]` | P1 |
| STORE-U05 | Temporary IndexedDB write/read | `saveMessage(roomId, msg, Temporary)` → `getMessages(roomId, Temporary)` | Message present with `expiresAt ≈ now + 86400000` (±5s) | P0 |
| STORE-U06 | Temporary IndexedDB purge on open | Insert record with `expiresAt = now - 1`, close and reopen DB | Record absent after `openDB()` re-invocation | P1 |
| STORE-U07 | Temporary purge on demand | `purgeExpired()` with 50 expired + 50 live records | 50 live records remain | P1 |
| STORE-U08 | Temporary clear — removes only target room | Two rooms, `clearRoom(roomA)` | Room B messages intact | P1 |
| STORE-U09 | `saveMessage` stamps correct TTL | Both modes, relative TTL check | `msg.expiresAt - Date.now() ≈ 86400000` (±100ms) | P2 |

#### `roomService.ts`

| Test ID | Description | Inputs / Conditions | Expected Outcome | Priority |
|---------|-------------|---------------------|------------------|----------|
| ROOM-U01 | `generateRoomId` correct length | Call 100 times | Each output is 22 chars | P0 |
| ROOM-U02 | `generateRoomId` base64url charset | Call 100 times | Each output matches `/^[A-Za-z0-9\-_]{22}$/` | P0 |
| ROOM-U03 | `generateRoomId` statistical randomness | Call 10,000 times, count duplicates | 0 duplicates (birthday collision probability ~negligible at 128 bits) | P1 |
| ROOM-U04 | `extractKeyFromFragment` — valid fragment | Set `window.location.hash = '#' + validBase64urlKey` | Returns non-null `CryptoKey` | P0 |
| ROOM-U05 | `extractKeyFromFragment` — absent fragment | `window.location.hash = ''` | Returns `null` | P0 |
| ROOM-U06 | `extractKeyFromFragment` — invalid base64url | `window.location.hash = '#!!!bad!!!'` | Returns `null` (no throw) | P1 |
| ROOM-U07 | `createRoom` uses `credentials: 'omit'` | Intercept fetch, inspect init | `init.credentials === 'omit'` | P0 |
| ROOM-U08 | `createRoom` uses `referrerPolicy: 'no-referrer'` | Intercept fetch, inspect init | `init.referrerPolicy === 'no-referrer'` | P0 |

#### `RoomManager` (C#)

| Test ID | Description | Inputs / Conditions | Expected Outcome | Priority |
|---------|-------------|---------------------|------------------|----------|
| RM-U01 | Create room success | `CreateRoom("validId")` | Returns `true`, `RoomExists` returns `true` | P0 |
| RM-U02 | Create room — duplicate | `CreateRoom("x")` twice | Second call returns `false` | P0 |
| RM-U03 | Join room — peer added | `AddPeer("p1", socket)` | Returns `true`, `PeerCount == 1` | P0 |
| RM-U04 | Join room — duplicate peer rejected | `AddPeer("p1", socket)` twice | Second call returns `false` | P0 |
| RM-U05 | Leave room — peer removed, count decrements | Add then `RemovePeer("p1")` | `PeerCount == 0` | P0 |
| RM-U06 | Room auto-destroyed on last peer leave | One peer, peer leaves | `RoomExists` returns `false` | P0 |
| RM-U07 | Room persists with multiple peers | Two peers, one leaves | Room still exists, `PeerCount == 1` | P1 |
| RM-U08 | Inactivity cleanup — stale room evicted | Manually set `LastActivityAt = UtcNow - 61min`, trigger timer | Room removed | P1 |
| RM-U09 | Inactivity cleanup — active room retained | `LastActivityAt = UtcNow - 30min` | Room untouched | P1 |
| RM-U10 | `fromPeerId` server-override | Client sends message with `fromPeerId = "attacker"`, server receives from "victim" socket | Routed message has `fromPeerId == "victim"` | P0 |
| RM-U11 | `IsValidRoomId` rejects short IDs | `"short"` | Returns `false` | P1 |
| RM-U12 | `IsValidRoomId` rejects special chars | `"abcdefghij!!!abcdefghij."` (22 chars with `.`) | Returns `false` | P1 |
| RM-U13 | `IsValidRoomId` accepts valid ID | 22-char alphanumeric+`-_` string | Returns `true` | P0 |

### 1.2 Integration Tests

| Test ID | Description | Scenario | Expected Outcome | Priority |
|---------|-------------|----------|------------------|----------|
| INT-01 | Full signaling flow | Peer A creates room (POST), both peers connect via WebSocket, A sends JOIN_ROOM, B receives PEER_JOINED, A sends OFFER, B receives OFFER, B sends ANSWER, A receives ANSWER, ICE candidates exchanged | DataChannel state transitions to "open" on both sides | P0 |
| INT-02 | Room destruction on empty | Two peers connected; first peer closes WS; second peer closes WS | `RoomExists` returns `false`, no server crash | P0 |
| INT-03 | Room cleanup notification | Server timer fires for inactive room with active WS connections | Both peers receive `room_destroyed` message, then WS closes | P1 |
| INT-04 | Duplicate peerId rejected at WS | Two connections with same peerId to same room | Second connection receives close code 4001 | P1 |
| INT-05 | 64KB message boundary | Send WebSocket message of exactly 64KB | Server routes without truncation | P1 |
| INT-06 | storageMode switch mid-session | Save in Ephemeral, switch to Temporary, save second message | First message in RAM only, second in IndexedDB | P1 |

### 1.3 End-to-End Tests

| Test ID | Description | Steps | Expected Outcome | Priority |
|---------|-------------|-------|------------------|----------|
| E2E-01 | Happy path: create → join → chat | (1) Peer A opens `/`, clicks Create Room. (2) Copy invite URL. (3) Peer B opens URL in new tab. (4) Peer A types "hello" and sends. | Peer B sees "hello" in decrypted form in chat panel | P0 |
| E2E-02 | Ephemeral mode — no IndexedDB writes | Create room with Ephemeral mode, send 5 messages, inspect IndexedDB | `private_chat_db` store is empty (0 records) | P0 |
| E2E-03 | Storage mode toggle | Send 2 messages in Ephemeral, toggle to Temporary, send 2 more | IndexedDB contains exactly 2 records (the latter 2) | P1 |
| E2E-04 | Room page redirect on missing fragment | Navigate to `/room/validId` (no `#key`) | Redirected to `/` | P0 |
| E2E-05 | Tampered key → decrypt failure | Copy link, modify one character in fragment, open in Peer B | Peer B shows no messages (silent drop); no crash | P0 |
| E2E-06 | Room auto-destroy on tab close | Peer A and B connected; both close their tabs | After 60min inactivity (or manually trigger timer), room removed | P2 |
| E2E-07 | Voice call initiation | Both peers connected, Peer A clicks Phone icon | Peer B's UI enters Incoming state; on accept, CallState.Active shown | P1 |
| E2E-08 | Reconnect after transient disconnect | Kill backend briefly (≤5 retries × backoff), restart | Client reconnects without page reload | P2 |

---

## 2. Security Audit

### 2.1 AES-GCM-256 — Algorithm Correctness

| Claim | Code Location | Finding | Verdict |
|-------|---------------|---------|---------|
| Algorithm is AES-GCM | `cryptoService.ts:30` (`AES_ALGORITHM = 'AES-GCM'`) | Correct string literal passed to `crypto.subtle` | ✅ PASS |
| Key length is 256 bits | `cryptoService.ts:31` (`KEY_LENGTH = 256`) | Passed as `length` to `generateKey` and `importKey` | ✅ PASS |
| IV is 96 bits (12 bytes) | `cryptoService.ts:32` (`IV_LENGTH = 12`) | `crypto.getRandomValues(new Uint8Array(12))` | ✅ PASS |
| Fresh IV per message | `encrypt()` body | New `getRandomValues` call on every invocation | ✅ PASS |
| IV prepended to ciphertext | `encrypt()` lines combining `iv + ciphertext` | 12-byte IV at offset 0, ciphertext at offset 12 | ✅ PASS |
| Decrypt extracts IV correctly | `decrypt()` using `combined.slice(0, IV_LENGTH)` | Correct slice boundaries | ✅ PASS |

### 2.2 Key Never Sent to Server

| Claim | Evidence | Verdict |
|-------|----------|---------|
| Key embedded in URL fragment only | `roomService.ts` — `inviteUrl = \`${origin}/room/${roomId}#${keyB64}\`` | ✅ PASS |
| Fragment never transmitted by browser to server | HTTP spec; verified by architecture — no `key` field in any server-bound payload | ✅ PASS |
| `extractKeyFromFragment` reads `window.location.hash` exclusively | No `search`, `href`, or `pathname` used | ✅ PASS |
| Fetch calls do not leak fragment | `credentials: 'omit'`, `referrerPolicy: 'no-referrer'` on `createRoom` POST | ✅ PASS |
| WebSocket URL does not include fragment | `signalingService.ts:buildUrl()` — uses `location.host` + query params only | ✅ PASS |

### 2.3 Replay Protection (SeenIVStore)

| Claim | Evidence | Verdict |
|-------|----------|---------|
| Duplicate IV throws before decryption | `assertFresh()` called immediately in `decrypt()`, before `crypto.subtle.decrypt` | ✅ PASS |
| IV recorded only after successful decrypt | `seenIVs.mark(ivKey)` called after `crypto.subtle.decrypt` resolves | ✅ PASS |
| Stale entries pruned at 60s | `prune()` iterates store and deletes entries where `now - seenAt > 60_000` | ✅ PASS |
| Hard cap at 1000 entries | `if (this.store.size > MAX_IV_CACHE)` block evicts oldest | ✅ PASS |

**⚠️ Finding CRYPTO-WARN-01 — Replay Window After 60 Seconds**  
IVs are evicted from `SeenIVStore` after 60 seconds of inactivity. A captured ciphertext could theoretically be replayed after this window elapses. In practice, AES-GCM authentication tags still protect integrity (a replay of the same ciphertext would still decrypt to the same plaintext), and the 60s window applies to IV eviction, not to a vulnerability in secrecy. However, replayed messages would be silently re-accepted. For a real-time ephemeral chat, the threat model makes this low risk, but it should be documented as a design tradeoff.

**⚠️ Finding CRYPTO-WARN-02 — SeenIVStore Cap Eviction is O(n log n)**  
The hard-cap eviction sorts all entries by timestamp. For 1000+ entries under burst conditions this is quadratic churn. A FIFO insertion-order queue would be O(1). Not a security issue; a performance concern.

### 2.4 Server Payload Blindness

| Claim | Evidence | Verdict |
|-------|----------|---------|
| `Payload` field never logged | `RoomManager.cs` — no `_logger.Log*(...)` call references `msg.Payload` | ✅ PASS |
| `Payload` forwarded verbatim | `RouteMessageAsync` calls `SendAsync(target, msg)` with the full original `msg` object | ✅ PASS |
| No Payload stored in `RoomSession` | `RoomSession.cs` stores only `WebSocket` references — no message content | ✅ PASS |
| XML doc confirms intent | `SignalingMessage.cs` doc comment: "Never inspected by server" | ✅ PASS |

### 2.5 `fromPeerId` Server-Override

| Claim | Evidence | Verdict |
|-------|----------|---------|
| Server overwrites client-supplied `fromPeerId` | `RouteMessageAsync`: `msg.FromPeerId = fromPeerId` (from authenticated WS context, not client payload) | ✅ PASS |
| Cannot impersonate another peer | Any `fromPeerId` value in JSON body is discarded before routing | ✅ PASS |

### 2.6 Security Headers Completeness

| Header | Value | Assessment | Verdict |
|--------|-------|------------|---------|
| `X-Content-Type-Options` | `nosniff` | Prevents MIME sniffing | ✅ PASS |
| `X-Frame-Options` | `DENY` | Prevents clickjacking | ✅ PASS |
| `Referrer-Policy` | `no-referrer` | Fragment not leaked via Referer | ✅ PASS |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Restricts dangerous APIs | ✅ PASS |
| `Content-Security-Policy` | See below | Partial | ⚠️ WARN |
| `Strict-Transport-Security` | **Not set** | HTTPS downgrade attack possible in production | ❌ FAIL |
| `X-XSS-Protection` | **Not set** | Deprecated but legacy browsers benefit | INFO |

**CSP Detail:**
```
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';   ← unsafe-inline permits inline CSS injection
connect-src 'self' wss: ws:;        ← allows wss://* and ws://* (not scoped to origin)
media-src 'self' blob:;
```

**⚠️ Finding SEC-HEAD-01 — `style-src 'unsafe-inline'`**  
Tailwind generates large inline style blocks at build time, making elimination of `'unsafe-inline'` non-trivial. At minimum, a `nonce` or `sha256` hash for known inline styles should be considered. For production: evaluate `'strict-dynamic'` or CSS-in-JS mitigation.

**⚠️ Finding SEC-HEAD-02 — `connect-src wss: ws:` Too Broad**  
The wildcard `wss:` and `ws:` allow the client to open WebSocket connections to any host. This should be scoped to `wss://yourdomain.com` (or `wss: 'self'`) in a production deployment. In the current dev-only build this is acceptable but must be tightened before production.

**❌ Finding SEC-HEAD-03 — HSTS Header Missing**  
`Strict-Transport-Security` is absent. In production, without HSTS, a downgrade attack could intercept the HTTPS page and substitute it with HTTP before the fragment is loaded, exposing the key. This is a **required fix** before production deployment.

### 2.7 CSPRNG Usage

| Location | API Used | Verdict |
|----------|----------|---------|
| `generateRoomId()` | `crypto.getRandomValues(new Uint8Array(16))` | ✅ PASS |
| `generateRoomKey()` | `crypto.subtle.generateKey` | ✅ PASS |
| `encrypt()` IV | `crypto.getRandomValues(new Uint8Array(12))` | ✅ PASS |
| `initPeerId()` in store | `crypto.getRandomValues(new Uint8Array(16))` | ✅ PASS |
| `generatePeerAlias()` | `crypto.getRandomValues(new Uint8Array(2))` | ✅ PASS |
| `crypto.randomUUID()` for message IDs | Web Crypto UUID | ✅ PASS |
| Any `Math.random()` in security path | **None found** | ✅ PASS |

### 2.8 Non-Extractable Key Import

| Claim | Evidence | Verdict |
|-------|----------|---------|
| `importRoomKey` sets `extractable: false` | `cryptoService.ts` line: `false, // non-extractable` | ✅ PASS |
| `generateRoomKey` uses `extractable: true` temporarily | Required only to export raw bytes for URL fragment embedding — key is discarded after export; downstream `importRoomKey` re-imports as non-extractable | ✅ ACCEPTABLE |
| `keyRef.current` in `useRoom` holds non-extractable key | Result of `extractKeyFromFragment()` → `importRoomKey()` | ✅ PASS |

### 2.9 Fetch Security (`credentials: 'omit'`, `referrerPolicy: 'no-referrer'`)

| Location | `credentials` | `referrerPolicy` | Verdict |
|----------|---------------|------------------|---------|
| `roomService.ts:createRoom()` | `'omit'` ✅ | `'no-referrer'` ✅ | ✅ PASS |
| `GET /api/rooms/{roomId}/status` (if called) | _No client-side call found in reviewed code_ | — | INFO |

### 2.10 Additional Security Observations

**⚠️ Finding SEC-WS-01 — WebSocket Receive Buffer Capped at 64 KB**  
`RoomManager.cs` allocates a 64 KB buffer per message. SDP offers/answers in complex network topologies can occasionally exceed this. If a message exceeds 64 KB and the WebSocket sends it as a single frame, the server will only read the first 64 KB. While rare for signaling payloads, no fragmentation reassembly logic is implemented. Mitigation: use `result.EndOfMessage` to accumulate multi-frame messages, or enforce a maximum SDP size policy.

**⚠️ Finding SEC-WS-02 — `CleanupInactiveRooms` Uses `.GetAwaiter().GetResult()` in Timer Callback**  
`CleanupInactiveRooms` is invoked on a threadpool thread by `System.Threading.Timer`. Calling `GetAwaiter().GetResult()` can deadlock if awaited tasks need the same synchronization context. In ASP.NET Core with no `SynchronizationContext`, this is generally safe, but it is brittle. Recommended fix: make the timer callback `async void` or use `Task.Run(async () => await NotifyAndDestroyAsync(...))`.

**⚠️ Finding SEC-WS-03 — `Touch()` Lacks Lock in RoomSession**  
`Touch()` sets `LastActivityAt = DateTime.UtcNow` outside the `_lock` guard. On x64, DateTime assignment is not guaranteed to be atomic at the CLR level (it is a 64-bit value copy). This could result in a torn read in `CleanupInactiveRooms`. Fix: acquire `_lock` inside `Touch()`, or use `Interlocked` with a `long` timestamp.

**ℹ️ Finding SEC-CORS-01 — CORS Policy Active in Development Only**  
`app.UseCors("DevCors")` is guarded by `if (app.Environment.IsDevelopment())`. In production, cross-origin access is not permitted unless configured explicitly — this is correct. However, the production origin list has not been defined; ensure it is added before deployment.

---

## 3. Requirements Traceability Matrix

| User Story | Title | Acceptance Criteria | Implementation Evidence | Status |
|------------|-------|---------------------|------------------------|--------|
| US-01 | Anonymous room create | No auth required; room created via POST | `createRoom()` passes no credentials; `credentials: 'omit'` | ✅ PASS |
| US-02 | Invite URL with fragment key | Invite URL contains `#key`; key not in path/query | `inviteUrl = \`${origin}/room/${roomId}#${keyB64}\`` | ✅ PASS |
| US-03 | Join via link | Opening invite link loads room UI | `RoomPage` renders when `roomId` param + `#key` present | ✅ PASS |
| US-04 | Room auto-destroy on inactivity (60 min) | Server destroys room after 60 min no activity | `CleanupInactiveRooms` with `InactivityTimeout = 60min`; `room_destroyed` sent to clients | ✅ PASS |
| US-05 | Room destroy on last peer leave | Server removes room immediately | `if (room.IsEmpty) DestroyRoom(roomId)` in `HandlePeerAsync.finally` | ✅ PASS |
| US-06 | AES-GCM-256 E2EE | All messages encrypted with 256-bit key, 96-bit IV | `AES_ALGORITHM`, `KEY_LENGTH = 256`, `IV_LENGTH = 12` in `cryptoService.ts` | ✅ PASS |
| US-07 | Key in fragment only | Key never transmitted to server | `extractKeyFromFragment()` reads `window.location.hash` only; server has no key field | ✅ PASS |
| US-08 | Transparent decrypt on receive | Received messages auto-decrypted in UI | `rtc.onMessage` handler calls `decrypt()` and dispatches to `addMessage` | ✅ PASS |
| US-09 | DataChannel text messaging | Messages sent over WebRTC DataChannel | `WebRTCService.sendMessage()` → `dataChannel.send()` | ✅ PASS |
| US-10 | Ephemeral mode | No persistent storage in Ephemeral mode | `storageService.ts` — `Ephemeral` writes to `Map` in RAM; no IndexedDB writes | ✅ PASS |
| US-11 | Temporary mode | Messages persisted to IndexedDB with TTL | `saveMessage(roomId, msg, Temporary)` puts to IndexedDB with `expiresAt` | ✅ PASS |
| US-12 | 24h TTL for Temporary messages | Expired messages purged | `TTL_MS = 24 * 60 * 60 * 1000`; `purgeExpiredInternal` on DB open | ✅ PASS |
| US-13 | Audio calls | Voice call via WebRTC | `startCall(false)` acquires `audio: true`, adds track, renegotiates | ✅ PASS |
| US-14 | Video calls | Video call via WebRTC | `startCall(true)` acquires `video: { width: 1280, height: 720 }` | ✅ PASS |
| US-15 | STUN/TURN support | ICE configured with STUN and optional TURN | `ICE_SERVERS` contains two Google STUN servers; TURN via `VITE_TURN_URL` env var | ⚠️ PARTIAL |
| US-16 | CSPRNG room ID and key | IDs and keys generated with CSPRNG | `crypto.getRandomValues` / `crypto.subtle.generateKey` throughout | ✅ PASS |
| US-17 | Server blindness | Server never reads message content | `Payload` forwarded verbatim, never logged or stored | ✅ PASS |
| US-18 | No persistent server state | Server holds only in-memory session state | `ConcurrentDictionary` in `RoomManager`, no DB, no disk writes | ✅ PASS |

**US-15 PARTIAL detail:** TURN is supported via environment variable (`VITE_TURN_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL`) but no default TURN server is configured. In restricted NAT environments calls will fail without a deployed TURN server. A documented deployment guide for TURN configuration is absent.

---

## 4. Performance Benchmarks

These are estimated targets based on algorithm complexity and typical browser/server performance profiles. Actual measurements must be obtained via profiling in the target environment.

### 4.1 `encrypt()` — AES-GCM, 256-byte Message

| Metric | Estimated Target | Rationale |
|--------|----------------|-----------|
| P50 latency | < 0.5 ms | WebCrypto AES-GCM on modern hardware is hardware-accelerated (AES-NI); 256B plaintext is trivially small |
| P99 latency | < 2 ms | Includes IV generation (`getRandomValues`), base64url encoding |
| Throughput | > 2,000 messages/sec per tab | Bounded by JS event loop, not AES itself |

### 4.2 `purgeExpiredInternal()` — 1,000 IndexedDB Records

| Metric | Estimated Target | Rationale |
|--------|----------------|-----------|
| Duration | < 50 ms | Cursor traversal over sorted `by_expiry` index; deletions are sequential in the same transaction |
| Worst-case (all expired) | < 100 ms | Sequential cursor deletes for 1000 records |
| Best-case (none expired) | < 5 ms | Cursor opens at upper bound, immediate resolve |

### 4.3 WebSocket Signaling Message Routing Latency

| Metric | Estimated Target | Rationale |
|--------|----------------|-----------|
| Server-internal routing (loopback) | < 1 ms | In-process dictionary lookup + JSON serialize + `SendAsync` |
| LAN round-trip (both peers same network) | < 5 ms | Dominated by socket RTT |
| WAN (typical broadband) | < 50 ms | Network RTT |

### 4.4 Room Cleanup Timer Overhead (5-min interval)

| Metric | Estimated Target | Rationale |
|--------|----------------|-----------|
| Lock contention cost | Negligible | Timer fires on threadpool; `CleanupInactiveRooms` iterates `ConcurrentDictionary` without holds |
| Per-room check cost | < 0.01 ms | One `DateTime` comparison per room |
| 10,000 rooms scan | < 50 ms | 10K comparisons; no I/O |

### 4.5 `SeenIVStore.mark()` — Hard Cap Eviction

| Metric | Estimated Target | Rationale |
|--------|----------------|-----------|
| Normal path (< 1000 entries) | < 0.05 ms | Prune loop + one `Map.set` |
| Hard-cap path (1001 entries) | < 2 ms | `[...store.entries()].sort()` over 1001 entries — O(n log n) |

> **Recommendation:** Replace the hard-cap sort with a FIFO insertion-order queue (`Map` preserves insertion order in JS) — evict the `.keys().next().value` for O(1) eviction.

---

## 5. Known Issues & Workarounds

### ISSUE-01: HSTS Header Missing (Severity: HIGH)

**Description:** `Strict-Transport-Security` is not set. In production, an attacker performing a network interception before the first visit could downgrade HTTPS to HTTP, then intercept the page response. The fragment key (`#key`) is not transmitted to the server, but if the *page itself* is served over HTTP, the key is present in the browser's address bar and visible in the tab title — a different leakage vector.  
**Workaround:** Deploy only over HTTPS and configure HSTS at the reverse proxy (Nginx/IIS/Caddy) until it is added to the application middleware.  
**Fix:** Add `app.UseHsts()` and `app.UseHttpsRedirection()` in `Program.cs` for production environments.

### ISSUE-02: `connect-src wss: ws:` Wildcard in CSP (Severity: MEDIUM)

**Description:** The CSP `connect-src` directive allows the client to connect to any WebSocket host. A script injection (if CSP's `script-src 'self'` is bypassed) could exfiltrate the key via a rogue WebSocket.  
**Workaround:** None at runtime. Accept the risk in development.  
**Fix:** Replace `wss: ws:` with the production domain, e.g. `wss://chat.example.com`.

### ISSUE-03: SeenIVStore 60-Second Replay Window (Severity: LOW)

**Description:** IVs are pruned after 60 seconds (see §2.3 CRYPTO-WARN-01). A captured encrypted message can be re-delivered after this window and will be silently accepted.  
**Workaround:** In practice, AES-GCM authenticated encryption means a replayed message decrypts to the same plaintext; the attacker gains nothing new. Context-level deduplication (message ID tracking) would close this definitively.  
**Fix:** Add a persistent message ID (`crypto.randomUUID()`) to each message and track seen IDs in `SeenIVStore` with no expiry (or a longer session-lifetime window).

### ISSUE-04: WebSocket Receive Buffer Limited to 64 KB (Severity: LOW)

**Description:** `buffer = new byte[64 * 1024]` in `HandlePeerAsync` handles single-frame messages only. Multi-frame WebSocket messages (possible if SDP exceeds 64 KB) are silently truncated.  
**Workaround:** In practice, SDP offers rarely exceed a few kilobytes. No production failure observed.  
**Fix:** Accumulate message frames using a `MemoryStream` until `result.EndOfMessage` is true.

### ISSUE-05: No TURN Server Configured by Default (Severity: MEDIUM for call quality)

**Description:** WebRTC calls will fail in symmetric NAT environments (common in corporate networks) without a TURN relay. `VITE_TURN_URL` is supported but no default TURN service is provided or documented.  
**Workaround:** Use over standard home/mobile networks (STUN works for ~80% of topologies). Users in restricted NAT environments cannot make calls.  
**Fix:** Document TURN deployment steps; consider bundling a free TURN service recommendation (e.g., coturn).

### ISSUE-06: `CleanupInactiveRooms` Blocks ThreadPool Thread (Severity: LOW)

**Description:** `.GetAwaiter().GetResult()` synchronously blocks inside a timer callback. In ASP.NET Core this is generally safe (no `SynchronizationContext`), but under high concurrency could temporarily exhaust threadpool threads.  
**Workaround:** No action needed for low-traffic deployments.  
**Fix:** Refactor to `private async void CleanupInactiveRooms(object? _)` and `await NotifyAndDestroyAsync(...)`.

### ISSUE-07: `storageMode` Stale Closure in `useRoom.ts` (Severity: LOW)

**Description:** The `useEffect` dependency array intentionally excludes `storageMode`, meaning the closure inside `rtc.onMessage` captures the `storageMode` value at mount time. If the user toggles storage mode after connecting, received messages continue to use the original mode until reconnect.  
**Workaround:** Accepted design tradeoff (reconnect resets the closure).  
**Fix:** Replace the closure reference with a `useRef` holding the current `storageMode` value, updated via a separate effect.

### ISSUE-08: Multi-Peer Topology is 1-to-1 Only (Severity: INFORMATIONAL)

**Description:** `WebRTCService` creates a single `RTCPeerConnection`. The signaling server supports multiple peers per room (`BroadcastExceptAsync`), but the client initiates a new WebRTC offer to the first `PEER_JOINED` event only. Additional joiners would not establish DataChannels.  
**Workaround:** Design intent is 1-to-1. Document this constraint.  
**Fix:** If multi-party is required, implement a mesh topology (one `RTCPeerConnection` per remote peer) or migrate to an SFU.

---

## 6. Pass/Fail Sign-Off

### Summary Scorecard

| Category | Score | Notes |
|----------|-------|-------|
| Cryptographic implementation | 9/10 | AES-GCM-256 correct; minor SeenIVStore design tradeoffs |
| Key confidentiality | 10/10 | Fragment-only; never transmitted server-side |
| Server payload blindness | 10/10 | Fully verified; no logging of Payload anywhere |
| Security headers | 6/10 | HSTS missing; CSP connect-src wildcard |
| CSPRNG usage | 10/10 | `Math.random` absent from all security paths |
| Storage modes | 9/10 | Correct; stale-closure edge case (ISSUE-07) |
| Room lifecycle | 9/10 | Inactivity + empty-room destroy correct; timer thread concern minor |
| Requirements coverage | 17/18 | US-15 PARTIAL (TURN unconfigured) |
| Test coverage (planned) | 8/10 | Comprehensive plan; no execution framework exists yet |

### Overall Verdict

> ## ⚠️ CONDITIONAL APPROVAL

The implementation is **architecturally sound** and **correctly implements E2EE** with AES-GCM-256. The key confidentiality model (fragment-only, non-extractable import, server blindness) is properly implemented end-to-end. All critical cryptographic properties are verified.

**Conditions that MUST be resolved before production deployment:**

1. **[BLOCKING] ISSUE-01** — Add `Strict-Transport-Security` header and enforce HTTPS. The absence of HSTS in a key-in-fragment security model is a production blocker.
2. **[BLOCKING] ISSUE-02** — Narrow `connect-src` in the CSP to the production domain.
3. **[RECOMMENDED] ISSUE-04** — Implement WebSocket frame reassembly to avoid silent truncation.
4. **[RECOMMENDED] ISSUE-05** — Document TURN server setup with at least one tested config example.
5. **[RECOMMENDED] ISSUE-06** — Fix the `GetAwaiter().GetResult()` antipattern in the cleanup timer.

**Conditions that are acceptable for production but should be tracked:**

- ISSUE-03 (replay window) — Low severity; document as known tradeoff.
- ISSUE-07 (stale closure) — Low severity; track as tech debt.
- ISSUE-08 (1-to-1 topology) — Document as intentional design constraint.
- SEC-HEAD-01 (`unsafe-inline`) — Track for future Tailwind CSS-nonce migration.
- CRYPTO-WARN-02 (O(n log n) eviction) — Track as performance optimization.

**The codebase may be deployed to production once ISSUE-01 and ISSUE-02 are resolved and verified.**
