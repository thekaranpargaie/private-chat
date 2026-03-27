# Design Specification: Ephemeral Private Chat

**Sub-Agent**: Architect
**Feature Name**: `ephemeral-private-chat`
**Date**: 2026-03-27
**Status**: Draft — Pending Orchestrator Approval
**References**: [requirements.md](./requirements.md)

---

## Table of Contents

1. [System Architecture Overview](#1-system-architecture-overview)
2. [Sequence Diagrams](#2-sequence-diagrams)
3. [API Contracts](#3-api-contracts)
4. [Frontend Component Tree](#4-frontend-component-tree)
5. [Data Schemas](#5-data-schemas)
6. [Encryption Design](#6-encryption-design)
7. [Performance & Scalability Notes](#7-performance--scalability-notes)
8. [Security Notes](#8-security-notes)
9. [Technology Decisions](#9-technology-decisions)

---

## 1. System Architecture Overview

### 1.1 High-Level Component Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          BROWSER (Peer A)                           │
│                                                                     │
│  ┌──────────────┐   ┌──────────────────┐   ┌────────────────────┐  │
│  │  React UI    │   │  CryptoService   │   │  StorageService    │  │
│  │  Components  │◄──│  (Web Crypto API)│   │  (RAM / IndexedDB) │  │
│  └──────┬───────┘   └──────────────────┘   └────────────────────┘  │
│         │                    ▲                        ▲             │
│  ┌──────▼───────┐            │                        │             │
│  │  RoomStore   │────────────┴────────────────────────┘             │
│  │  (Zustand)   │                                                   │
│  └──────┬───────┘                                                   │
│         │                                                           │
│  ┌──────▼────────────────────────────────────────────────────────┐  │
│  │                     WebRTCService                             │  │
│  │   RTCPeerConnection ┬── RTCDataChannel (E2EE text)            │  │
│  │                     └── MediaStream     (audio/video)         │  │
│  └──────┬────────────────────────┬─────────────────────────────┘   │
│         │  SDP / ICE via WSS     │  P2P encrypted data             │
└─────────┼────────────────────────┼─────────────────────────────────┘
          │                        │
          ▼                        ▼
   ┌──────────────┐      ┌─────────────────┐
   │ ASP.NET Core │      │  Peer B Browser │
   │ Signaling    │      │  (mirror image) │
   │ Server       │      └─────────────────┘
   │              │
   │ In-memory    │
   │ RoomRegistry │
   │              │
   │ No DB        │
   │ No logs of   │
   │ message data │
   └──────┬───────┘
          │
   ┌──────▼───────┐
   │  coturn      │
   │  STUN / TURN │
   │  Server      │
   └──────────────┘
```

### 1.2 Component Responsibilities

| Component | Layer | Responsibility |
|---|---|---|
| **React UI Components** | Frontend | Render chat messages, call controls, mode selector, invite link display |
| **RoomStore (Zustand)** | Frontend State | Single source of truth for room membership, messages, call state, storage mode |
| **CryptoService** | Frontend Service | AES-GCM-256 encrypt/decrypt, key import from fragment, IV generation & dedup |
| **StorageService** | Frontend Service | Abstract over RAM vs IndexedDB, enforce 24 h TTL cleanup |
| **WebRTCService** | Frontend Service | Manage RTCPeerConnection lifecycle, DataChannel, MediaStream per peer |
| **SignalingClient** | Frontend Service | WebSocket client — send/receive SDP offers/answers and ICE candidates |
| **ASP.NET Core Signaling Server** | Backend | Route signaling messages between peers; enforce room lifecycle; zero message storage |
| **RoomRegistry** | Backend (in-memory) | Dictionary of active rooms: participants, WebSocket handles, inactivity timer |
| **coturn** | Infrastructure | STUN for public IP discovery; TURN relay for symmetric NAT fallback |

### 1.3 Network Topology

```
Peer A ──(WSS)──► Signaling Server ◄──(WSS)── Peer B
   │                                              │
   └──────────────── P2P (DTLS/SRTP) ────────────┘
                    (direct or via TURN relay)
```

- **Signaling only**: all SDP and ICE messages traverse the server. No plaintext or ciphertext message content ever reaches the server.
- **Data in flight**: after handshake, `RTCDataChannel` frames travel directly between peers over DTLS-encrypted transport.
- **Media**: `RTCPeerConnection` with `MediaStream` tracks; DTLS-SRTP encrypted. TURN relay if direct path fails.

---

## 2. Sequence Diagrams

### 2a. Room Creation & Invite Link Generation

```mermaid
sequenceDiagram
    actor User
    participant UI as React UI
    participant CS as CryptoService
    participant SC as SignalingClient
    participant SV as Signaling Server

    User->>UI: Click "Create Room"
    UI->>CS: generateRoomKey()
    CS->>CS: crypto.getRandomValues(32 bytes) → rawKey
    CS->>CS: SubtleCrypto.importKey(rawKey, "AES-GCM", extractable=false)
    CS-->>UI: CryptoKey handle + base64url(rawKey) as keyFragment

    UI->>SC: connect(wsUrl)
    SC->>SV: WebSocket upgrade /ws
    SV-->>SC: 101 Switching Protocols

    SC->>SV: { type: "create_room" }
    SV->>SV: crypto.GetRandomBytes(16) → roomId (128-bit)
    SV->>SV: RoomRegistry.Add(roomId, { peers:[], timer:30min })
    SV-->>SC: { type: "room_created", roomId: "abc123..." }

    SC-->>UI: roomId
    UI->>UI: Build inviteUrl = "https://host/room/{roomId}#{keyFragment}"
    UI-->>User: Display inviteUrl + Copy button
```

---

### 2b. Participant Joining — Signaling → WebRTC Handshake → DataChannel Open

```mermaid
sequenceDiagram
    actor PeerB as Peer B (Joiner)
    participant UIB as React UI (B)
    participant CSB as CryptoService (B)
    participant SCB as SignalingClient (B)
    participant SV as Signaling Server
    participant SCA as SignalingClient (A)
    participant WA as WebRTCService (A)
    participant WB as WebRTCService (B)

    PeerB->>UIB: Navigate to /room/{roomId}#{keyFragment}
    UIB->>CSB: importKeyFromFragment(window.location.hash)
    CSB->>CSB: base64url decode → rawKey
    CSB->>CSB: SubtleCrypto.importKey(rawKey, "AES-GCM")
    CSB-->>UIB: CryptoKey handle

    UIB->>SCB: connect(wsUrl)
    SCB->>SV: WebSocket upgrade /ws
    SV-->>SCB: 101 Switching Protocols

    SCB->>SV: { type: "join_room", roomId }
    SV->>SV: RoomRegistry.AddPeer(roomId, peerB_socketId)
    SV->>SCA: { type: "peer_joined", peerId: peerB_socketId }

    SCA-->>WA: onPeerJoined(peerId)
    WA->>WA: new RTCPeerConnection(iceConfig)
    WA->>WA: createDataChannel("chat")
    WA->>WA: createOffer()
    WA->>WA: setLocalDescription(offer)
    WA->>SCA: sendSignal({ type:"offer", to:peerB, sdp })
    SCA->>SV: { type: "signal", to: peerB, payload: { type:"offer", sdp } }
    SV->>SCB: { type: "signal", from: peerA, payload: { type:"offer", sdp } }

    SCB-->>WB: onSignal(offer)
    WB->>WB: new RTCPeerConnection(iceConfig)
    WB->>WB: setRemoteDescription(offer)
    WB->>WB: createAnswer()
    WB->>WB: setLocalDescription(answer)
    WB->>SCB: sendSignal({ type:"answer", to:peerA, sdp })
    SCB->>SV: { type: "signal", to: peerA, payload: { type:"answer", sdp } }
    SV->>SCA: { type: "signal", from: peerB, payload: { type:"answer", sdp } }

    SCA-->>WA: onSignal(answer)
    WA->>WA: setRemoteDescription(answer)

    Note over WA,WB: ICE candidate exchange (trickle ICE)
    WA->>SCA: { type:"ice_candidate", candidate }
    SCA->>SV: relay candidate to peerB
    SV->>SCB: relay candidate to peerB
    SCB-->>WB: addIceCandidate(candidate)
    WB->>SCB: { type:"ice_candidate", candidate }
    SCB->>SV: relay candidate to peerA
    SV->>SCA: relay candidate to peerA
    SCA-->>WA: addIceCandidate(candidate)

    WA->>WA: RTCPeerConnection state → "connected"
    WB->>WB: RTCPeerConnection state → "connected"
    WB->>WB: ondatachannel fired → DataChannel "chat" open
    WA->>WA: DataChannel "chat" → open

    WA-->>UIB: DataChannel ready
    WB-->>UIB: DataChannel ready
```

---

### 2c. Sending & Receiving an Encrypted Message

```mermaid
sequenceDiagram
    actor Sender
    participant UI as React UI
    participant CS as CryptoService
    participant DC as DataChannel (RTCDataChannel)
    participant CSR as CryptoService (Receiver)
    participant UIR as React UI (Receiver)
    participant SS as StorageService

    Sender->>UI: Type message + submit
    UI->>CS: encrypt(plaintext, roomKey)
    CS->>CS: crypto.getRandomValues(12 bytes) → iv (96-bit)
    CS->>CS: SubtleCrypto.encrypt({name:"AES-GCM", iv}, key, plaintext)
    CS->>CS: Build payload: { iv: base64url(iv), ct: base64url(ciphertext), ts: Date.now() }
    CS-->>UI: encryptedPayload (JSON string)

    UI->>DC: send(encryptedPayload)
    Note over DC: P2P DTLS-encrypted transport (never touches server)

    DC-->>CSR: onmessage(encryptedPayload)
    CSR->>CSR: Parse JSON → { iv, ct, ts }
    CSR->>CSR: Check IVSet.has(iv) → reject if duplicate (replay attack)
    CSR->>CSR: IVSet.add(iv)
    CSR->>CSR: SubtleCrypto.decrypt({name:"AES-GCM", iv: decode(iv)}, key, decode(ct))

    alt Decrypt success
        CSR-->>UIR: plaintext message
        UIR->>SS: storeMessage({ id, plaintext, ts, sender })
        SS->>SS: Write to RAM (Ephemeral) or IndexedDB (Temporary)
        UIR-->>UIR: Render message in chat
    else Decrypt failure
        CSR-->>UIR: DecryptionError
        UIR-->>UIR: Show "A message could not be decrypted" warning
    end
```

---

### 2d. Audio / Video Call Initiation

```mermaid
sequenceDiagram
    actor Caller
    participant UIC as React UI (Caller)
    participant WC as WebRTCService (Caller)
    participant SCC as SignalingClient (Caller)
    participant SV as Signaling Server
    participant SCR as SignalingClient (Receiver)
    participant WR as WebRTCService (Receiver)
    participant UIR as React UI (Receiver)
    actor Receiver

    Caller->>UIC: Click "Start Video Call"
    UIC->>WC: initiateCall({ audio:true, video:true })
    WC->>WC: navigator.mediaDevices.getUserMedia({ audio, video })

    alt Permission granted
        WC->>WC: Add tracks to existing RTCPeerConnection
        WC->>WC: createOffer() [with media tracks]
        WC->>WC: setLocalDescription(offer)
        WC->>SCC: sendSignal({ type:"call_offer", to:peerB, sdp, callType:"video" })
        SCC->>SV: relay call_offer to peerB
        SV->>SCR: { type:"call_offer", from:peerA, sdp, callType:"video" }

        SCR-->>UIR: showIncomingCall(from, callType)
        UIR-->>Receiver: Display "Incoming video call" + Accept/Decline

        Receiver->>UIR: Click "Accept"
        UIR->>WR: acceptCall()
        WR->>WR: navigator.mediaDevices.getUserMedia({ audio, video })
        WR->>WR: setRemoteDescription(offer)
        WR->>WR: createAnswer()
        WR->>WR: setLocalDescription(answer)
        WR->>SCR: sendSignal({ type:"call_answer", to:peerA, sdp })
        SCR->>SV: relay call_answer to peerA
        SV->>SCC: { type:"call_answer", from:peerB, sdp }

        SCC-->>WC: setRemoteDescription(answer)

        Note over WC,WR: ICE exchange for media path
        WC->>WC: RTCPeerConnection → "connected" (audio/video flowing)
        WR->>WR: RTCPeerConnection → "connected" (audio/video flowing)
        UIC-->>Caller: Show remote video stream
        UIR-->>Receiver: Show remote video stream

    else Permission denied
        WC-->>UIC: MediaPermissionError
        UIC-->>Caller: "Microphone/Camera permission denied"
    end
```

---

### 2e. Room Destruction — Inactivity + All-Users-Leave

```mermaid
sequenceDiagram
    participant PA as Peer A (Last User)
    participant SV as Signaling Server
    participant RR as RoomRegistry
    participant PB as Peer B (Already Left)

    Note over SV,RR: Scenario 1 — Last user leaves

    PA->>SV: WebSocket close (code 1000)
    SV->>RR: RemovePeer(roomId, peerA_socketId)
    RR->>RR: peers.length == 0 ?
    RR->>RR: CancelInactivityTimer(roomId)
    RR->>RR: DeleteRoom(roomId)
    Note over RR: All signaling state garbage-collected

    Note over SV,RR: Scenario 2 — Inactivity timeout (30 min no messages + no peers)
    SV->>RR: InactivityTimer fires for roomId
    RR->>RR: GetConnectedPeers(roomId)

    alt Peers still connected (timer reset)
        RR->>RR: ResetTimer(roomId, 30min)
    else No peer activity
        RR->>SV: ExpireRoom(roomId)
        SV->>PA: WebSocket send { type:"room_expired", reason:"inactivity" }
        SV->>PB: WebSocket send { type:"room_expired", reason:"inactivity" }
        SV->>PA: WebSocket close (code 4001)
        SV->>PB: WebSocket close (code 4001)
        RR->>RR: DeleteRoom(roomId)
    end

    Note over PA: UI shows "Room expired due to inactivity"
```

---

## 3. API Contracts

### 3.1 REST Endpoints

All REST endpoints are served over HTTPS. No authentication required. No personal data accepted or returned.

#### `POST /api/rooms`

Creates a new room. The server generates the room ID — clients never supply their own.

**Request**
```http
POST /api/rooms HTTP/1.1
Content-Type: application/json

{}
```

**Response `201 Created`**
```json
{
  "roomId": "aB3xQ7mR9kL2nP4w",
  "expiresAt": "2026-03-27T15:30:00Z",
  "wsUrl": "wss://host/ws"
}
```

**Response `429 Too Many Requests`**
```json
{
  "error": "rate_limit_exceeded",
  "retryAfterSeconds": 60
}
```

| Field | Type | Notes |
|---|---|---|
| `roomId` | `string` | URL-safe Base64, 128-bit entropy (22 chars) |
| `expiresAt` | `string` (ISO 8601) | Server-side inactivity deadline |
| `wsUrl` | `string` | WebSocket endpoint for signaling |

---

#### `GET /api/rooms/{roomId}/status`

Check whether a room exists and is still active. Used by joining clients before opening a WebSocket.

**Response `200 OK`** (room active)
```json
{
  "roomId": "aB3xQ7mR9kL2nP4w",
  "peerCount": 1,
  "expiresAt": "2026-03-27T15:30:00Z"
}
```

**Response `404 Not Found`** (room expired or never existed)
```json
{
  "error": "room_not_found",
  "message": "Room not found or has expired."
}
```

> **Security note**: `peerCount` reveals presence metadata intentionally — it lets joiners know someone is already waiting. No further participant identity is exposed.

---

### 3.2 WebSocket Signaling Protocol

**Endpoint**: `WSS /ws?roomId={roomId}`

All WebSocket messages are JSON-encoded. The server routes messages between peers using the `to` field. The server never inspects `payload` content beyond top-level routing fields.

#### Connection Lifecycle

| Event | Direction | Description |
|---|---|---|
| Client connects | Client → Server | Send `join_room` as first message after upgrade |
| Server acknowledges | Server → Client | `joined` with assigned `peerId` |
| Peer list | Server → Client | `peer_list` with existing peers in room |
| Peer joined | Server → All | `peer_joined` broadcast when a new peer connects |
| Peer left | Server → All | `peer_left` broadcast when a peer disconnects |
| Room expired | Server → All | `room_expired` broadcast before closing |

#### Message Type Catalog

##### `join_room` — Client → Server

```json
{
  "type": "join_room",
  "roomId": "aB3xQ7mR9kL2nP4w"
}
```

##### `joined` — Server → Client

```json
{
  "type": "joined",
  "peerId": "p_7f3a910c",
  "roomId": "aB3xQ7mR9kL2nP4w",
  "peers": ["p_1a2b3c4d"]
}
```

| Field | Type | Notes |
|---|---|---|
| `peerId` | `string` | Server-assigned ephemeral peer ID (random, non-PII) |
| `peers` | `string[]` | Peer IDs currently in room (excluding self) |

##### `peer_joined` — Server → All existing peers

```json
{
  "type": "peer_joined",
  "peerId": "p_7f3a910c"
}
```

##### `peer_left` — Server → All remaining peers

```json
{
  "type": "peer_left",
  "peerId": "p_7f3a910c"
}
```

##### `signal` — Client → Server (relayed to target peer)

Used for WebRTC offer, answer, and ICE candidate exchange.

```json
{
  "type": "signal",
  "to": "p_1a2b3c4d",
  "payload": {
    "type": "offer" | "answer" | "ice_candidate",
    "sdp": "<SDP string>",
    "candidate": "<ICE candidate string>"
  }
}
```

> The server validates that `to` refers to a peer in the same room and relays verbatim. It does not parse `payload` beyond its field name.

##### `signal` — Server → Target Peer (relay)

```json
{
  "type": "signal",
  "from": "p_7f3a910c",
  "payload": {
    "type": "offer",
    "sdp": "<SDP string>"
  }
}
```

##### `room_expired` — Server → All

```json
{
  "type": "room_expired",
  "reason": "inactivity" | "all_peers_left"
}
```

Immediately followed by WebSocket close frame with code `4001`.

#### WebSocket Close Codes

| Code | Meaning |
|---|---|
| `1000` | Normal closure (peer intentionally left) |
| `4001` | Room expired (inactivity or all peers left) |
| `4002` | Room not found (invalid roomId on join) |
| `4003` | Protocol error (malformed message) |

#### JSON Schema — Base Signal Message

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["type"],
  "properties": {
    "type": {
      "type": "string",
      "enum": [
        "join_room", "joined", "peer_joined", "peer_left",
        "signal", "room_expired"
      ]
    },
    "roomId": { "type": "string", "minLength": 22, "maxLength": 22 },
    "peerId": { "type": "string", "pattern": "^p_[0-9a-f]{8}$" },
    "to":     { "type": "string", "pattern": "^p_[0-9a-f]{8}$" },
    "from":   { "type": "string", "pattern": "^p_[0-9a-f]{8}$" },
    "peers":  { "type": "array", "items": { "type": "string" } },
    "payload": { "type": "object" },
    "reason": { "type": "string", "enum": ["inactivity", "all_peers_left"] }
  }
}
```

---

## 4. Frontend Component Tree

```
<App>
│
├── <Router>
│   ├── "/" → <LandingPage>
│   │           ├── <CreateRoomButton>       # POST /api/rooms, build invite URL
│   │           └── <PrivacyNotice>          # Static info about ephemerality
│   │
│   ├── "/room/:roomId" → <RoomPage>
│   │   │
│   │   ├── <RoomErrorBoundary>             # Catches "room expired", "key missing"
│   │   │
│   │   ├── <ConnectionStatus>             # WebSocket + WebRTC state indicator
│   │   │
│   │   ├── <InviteBanner>                 # Shows invite URL (dismissable)
│   │   │   └── <CopyButton>
│   │   │
│   │   ├── <StorageModeSelector>          # Toggle: Ephemeral / Temporary
│   │   │
│   │   ├── <ChatPanel>
│   │   │   ├── <MessageList>
│   │   │   │   └── <MessageBubble>*       # Renders decrypted plaintext + sender alias
│   │   │   │       └── <DecryptErrorBadge>  # Shown if decryption fails
│   │   │   └── <MessageComposer>
│   │   │       ├── <TextInput>
│   │   │       └── <SendButton>
│   │   │
│   │   ├── <PeerList>                     # Shows ephemeral peer aliases
│   │   │   └── <PeerListItem>*
│   │   │
│   │   └── <CallPanel>
│   │       ├── <CallControls>
│   │       │   ├── <StartAudioCallButton>
│   │       │   ├── <StartVideoCallButton>
│   │       │   ├── <MuteToggle>
│   │       │   ├── <CameraToggle>
│   │       │   └── <EndCallButton>
│   │       ├── <LocalVideoPreview>        # <video> element, muted
│   │       └── <RemoteVideoGrid>
│   │           └── <RemoteVideoTile>*     # One per peer stream
│   │
│   └── "*" → <NotFoundPage>
│
└── <IncomingCallModal>                    # Portal overlay, independent of route
    ├── <CallerInfo>
    ├── <AcceptCallButton>
    └── <DeclineCallButton>
```

### State Management

State is managed with **Zustand** in a single `useRoomStore` slice. All WebRTC and crypto calls are side-effect services invoked by store actions — components are purely presentational.

```
useRoomStore
│
├── roomId, peerId, storageMode
├── connectionStatus: "connecting" | "signaling" | "p2p" | "error"
├── peers: Map<peerId, PeerState>
├── messages: Message[]
├── callState: CallState
└── Actions:
    ├── createRoom()
    ├── joinRoom(roomId, keyFragment)
    ├── sendMessage(text)
    ├── startCall(type: "audio" | "video")
    ├── acceptCall()
    ├── endCall()
    └── setStorageMode(mode)
```

---

## 5. Data Schemas

### 5.1 Backend In-Memory Signaling Session Structure (C#)

```csharp
/// <summary>
/// Represents a single active room on the signaling server.
/// Lives entirely in RAM — no database persistence.
/// </summary>
public sealed record RoomSession
{
    public required string RoomId { get; init; }             // 128-bit, base64url
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset ExpiresAt { get; set; }            // Reset on activity
    public ConcurrentDictionary<string, PeerConnection> Peers { get; } = new();
    public CancellationTokenSource InactivityCts { get; } = new();
}

public sealed record PeerConnection
{
    public required string PeerId { get; init; }             // "p_{8 hex chars}"
    public required WebSocket Socket { get; init; }
    public DateTimeOffset ConnectedAt { get; init; }
}
```

**RoomRegistry** (singleton, `IHostedService`):

```csharp
public sealed class RoomRegistry
{
    // Key: roomId — Value: RoomSession
    private readonly ConcurrentDictionary<string, RoomSession> _rooms = new();

    public (string RoomId, DateTimeOffset ExpiresAt) CreateRoom();
    public bool TryJoinRoom(string roomId, string peerId, WebSocket ws);
    public void RemovePeer(string roomId, string peerId);
    public bool TryGetRoom(string roomId, out RoomSession? room);
    public void ExpireRoom(string roomId, string reason);
}
```

**Memory footprint per room** (worst case):
- `RoomSession` + `PeerConnection` × 4 peers ≈ ~2 KB per room
- 10 000 concurrent rooms ≈ ~20 MB — well within a single server's heap

---

### 5.2 IndexedDB Schema (Temporary Storage Mode)

**Database name**: `epc_{roomId}` (scoped per room to allow independent cleanup)

#### Object Store: `messages`

| Field | Type | Index | Notes |
|---|---|---|---|
| `id` | `string` (UUID v4) | Primary key | Client-generated |
| `roomId` | `string` | No | Denormalized for store isolation |
| `senderId` | `string` | No | Ephemeral peer alias |
| `ciphertext` | `ArrayBuffer` | No | AES-GCM ciphertext bytes |
| `iv` | `ArrayBuffer` | No | 96-bit GCM IV |
| `createdAt` | `number` | **Yes** (for TTL range query) | `Date.now()` ms epoch |
| `expiresAt` | `number` | **Yes** (for sweep query) | `createdAt + 86_400_000` |

> Messages are stored **encrypted** in IndexedDB. The CryptoKey is never written to disk — it lives only in JS heap. On reload, the key is re-imported from the URL fragment. This means stored messages are unreadable if the user loses the URL.

**Cleanup query** (run on page load + every 15 min):
```
IDBKeyRange.upperBound(Date.now()) on the "expiresAt" index
```

#### Object Store: `meta`

| Field | Type | Notes |
|---|---|---|
| `key` | `string` | PK: e.g., `"storageMode"`, `"localPeerId"` |
| `value` | `any` | JSON-serializable |

---

### 5.3 TypeScript Interfaces

```typescript
// ─── Domain: Room & Peers ───────────────────────────────────────────────────

export type StorageMode = "ephemeral" | "temporary";
export type ConnectionStatus = "idle" | "connecting" | "signaling" | "p2p" | "error" | "expired";
export type CallType = "audio" | "video";
export type CallStatus = "idle" | "incoming" | "outgoing" | "active" | "ended";

export interface RoomConfig {
  roomId: string;           // 128-bit base64url, server-issued
  keyFragment: string;      // 256-bit AES-GCM key, base64url — from URL hash only
  storageMode: StorageMode;
  wsUrl: string;
}

export interface Peer {
  peerId: string;           // "p_{8 hex chars}", ephemeral
  alias: string;            // Randomly assigned display name (adjective + noun)
  isLocal: boolean;
}

// ─── Domain: Messages ───────────────────────────────────────────────────────

/** Wire format — what travels over DataChannel (JSON string) */
export interface EncryptedMessage {
  iv: string;               // base64url, 96-bit
  ct: string;               // base64url, AES-GCM ciphertext
  ts: number;               // Unix epoch ms — sender's local clock
}

/** Decrypted message — stored in RAM or IndexedDB (encrypted form) */
export interface Message {
  id: string;               // UUID v4
  roomId: string;
  senderId: string;         // Peer alias
  plaintext: string;        // Available in RAM only after decrypt
  createdAt: number;        // Unix epoch ms
  expiresAt: number;        // createdAt + 86_400_000
  decryptFailed?: boolean;  // Set to true if decryption threw
}

// ─── Domain: Calls ──────────────────────────────────────────────────────────

export interface CallState {
  status: CallStatus;
  callType: CallType | null;
  remotePeerId: string | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
}

// ─── Domain: Signaling Messages ─────────────────────────────────────────────

export type SignalPayload =
  | { type: "offer";          sdp: string }
  | { type: "answer";         sdp: string }
  | { type: "ice_candidate";  candidate: RTCIceCandidateInit };

export type SignalingMessage =
  | { type: "join_room";     roomId: string }
  | { type: "joined";        peerId: string; roomId: string; peers: string[] }
  | { type: "peer_joined";   peerId: string }
  | { type: "peer_left";     peerId: string }
  | { type: "signal";        to?: string; from?: string; payload: SignalPayload }
  | { type: "room_expired";  reason: "inactivity" | "all_peers_left" };

// ─── Service Interfaces ──────────────────────────────────────────────────────

export interface ICryptoService {
  importKeyFromFragment(fragment: string): Promise<CryptoKey>;
  encrypt(plaintext: string, key: CryptoKey): Promise<EncryptedMessage>;
  decrypt(msg: EncryptedMessage, key: CryptoKey): Promise<string>;
  generateRoomKey(): Promise<{ key: CryptoKey; keyFragment: string }>;
}

export interface IStorageService {
  saveMessage(msg: Message): Promise<void>;
  loadMessages(roomId: string): Promise<Message[]>;
  purgeExpired(roomId: string): Promise<void>;
  clearRoom(roomId: string): Promise<void>;
}
```

---

## 6. Encryption Design

### 6.1 Key Derivation & Import from URL Fragment

The encryption key lifecycle:

```
Room creator:
  crypto.getRandomValues(32 bytes)
        │
        ▼
  rawKey (256 bits)
        │
        ├──► SubtleCrypto.importKey("raw", rawKey, "AES-GCM", false, ["encrypt","decrypt"])
        │                → CryptoKey (non-extractable, lives in JS heap)
        │
        └──► base64url(rawKey)
                  │
                  └──► appended to URL as fragment: /room/{roomId}#{base64urlKey}
                       ↑ Never in HTTP request line, never in Referer, never in WS frame

Joiner:
  window.location.hash.slice(1)
        │
        ▼
  base64url decode → rawKey (32 bytes)
        │
        ▼
  SubtleCrypto.importKey("raw", rawKey, {name:"AES-GCM"}, false, ["encrypt","decrypt"])
        │
        ▼
  CryptoKey (non-extractable, same semantic key as creator's)
```

**Key properties**:
- Algorithm: `AES-GCM`, key length `256` bits
- `extractable: false` — key cannot be exported from the browser after import
- Usage: `["encrypt", "decrypt"]`
- Never serialized; never written to any storage

If `window.location.hash` is empty or malformed, the application shows "Missing or invalid encryption key" and halts room initialization.

---

### 6.2 Encrypt/Decrypt Flow with IV Management

#### Encrypt

```typescript
async function encrypt(plaintext: string, key: CryptoKey): Promise<EncryptedMessage> {
  const iv = crypto.getRandomValues(new Uint8Array(12));           // 96-bit IV
  const ptBytes = new TextEncoder().encode(plaintext);
  const ctBytes = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    ptBytes
  );
  return {
    iv: base64url(iv),
    ct: base64url(new Uint8Array(ctBytes)),
    ts: Date.now()
  };
}
```

#### Decrypt

```typescript
async function decrypt(msg: EncryptedMessage, key: CryptoKey): Promise<string> {
  const iv  = base64urlDecode(msg.iv);
  const ct  = base64urlDecode(msg.ct);
  const ptBytes = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    ct
  );
  return new TextDecoder().decode(ptBytes);
  // SubtleCrypto.decrypt throws DOMException on auth tag mismatch — caller catches
}
```

**AES-GCM authentication tag**: 128-bit tag appended to ciphertext by the Web Crypto API. Any bit-flip in ciphertext or IV causes `decrypt` to throw, guaranteeing **integrity + authenticity**.

---

### 6.3 Replay Attack Prevention

#### IV Uniqueness (Primary Defence)

- Each message gets a freshly sampled 96-bit IV from `crypto.getRandomValues`.
- The receiver maintains an **in-memory `Set<string>` of seen IVs** per peer connection:

```typescript
const seenIVs = new Set<string>();   // In-memory; cleared when peer disconnects

function receiveMessage(raw: string, key: CryptoKey): void {
  const msg: EncryptedMessage = JSON.parse(raw);
  if (seenIVs.has(msg.iv)) {
    console.warn("Replay detected — discarding duplicate IV:", msg.iv);
    return;
  }
  seenIVs.add(msg.iv);
  decrypt(msg, key).then(renderMessage).catch(handleDecryptError);
}
```

#### Why IV collision is statistically negligible

A 96-bit IV with `crypto.getRandomValues` gives a collision probability of:

$$P(\text{collision after } n \text{ messages}) \approx \frac{n^2}{2^{97}}$$

For $n = 1{,}000{,}000$ messages: $P \approx 6.3 \times 10^{-19}$ — negligible.

#### Timestamp-based Stale Message Rejection (Secondary Defence)

Messages with a `ts` more than 60 seconds in the past (relative to receiver's clock) are rejected as potentially replayed from an old session:

```typescript
const STALE_THRESHOLD_MS = 60_000;
if (Date.now() - msg.ts > STALE_THRESHOLD_MS) {
  console.warn("Stale message discarded");
  return;
}
```

> Clock skew caveat: peers may have clocks up to ~30 s apart. The 60 s threshold accommodates ≤30 s skew while still rejecting messages captured and replayed minutes later.

---

## 7. Performance & Scalability Notes

### 7.1 Single-Server Constraints (v1)

| Resource | Estimate | Assumption |
|---|---|---|
| Active rooms | ≤ 10 000 | ~2 KB per room × 10 000 = 20 MB heap |
| Concurrent WebSocket connections | ≤ 40 000 | 4 peers/room × 10 000 rooms |
| Signaling throughput | Low | SDP/ICE only; no media or message payloads |
| CPU for signaling | Negligible | JSON parse + route; no encryption server-side |
| Memory footprint | ~200 MB total | 20 MB rooms + 180 MB Kestrel/CLR baseline |

ASP.NET Core's Kestrel handles 40 000 WebSocket connections on a 2-core / 4 GB instance comfortably given the low per-message CPU cost.

### 7.2 Bottlenecks

1. **WebSocket broadcast fan-out**: For a mesh of $n$ peers, each message triggers $n-1$ `SendAsync` calls. At $n = 4$ (maximum supported peers), this is trivial.
2. **Inactivity timer precision**: `CancellationTokenSource` per room × 10 000 = 10 000 live timers. System.Threading handles this well; no concern below 100 000 rooms.
3. **REST endpoint for room status**: Cacheable for ≤ 5 s. Add `Cache-Control: max-age=5` to avoid thundering herd on viral invite links.

### 7.3 Horizontal Scaling (v2+ — Out of Scope for v1)

When a single server is insufficient, WebSocket connections for the same room may land on different instances. The solution is **Redis Pub/Sub** as a backplane:

```
Instance A (Peer A)          Instance B (Peer B)
      │                              │
      ▼                              ▼
   Redis Channel: "room:{roomId}"
      │                              │
      └──────── pub/sub relay ───────┘
```

Migration path:
1. Introduce `ISignalingBackplane` interface in backend.
2. v1 implementation: `LocalSignalingBackplane` (in-process `ConcurrentDictionary`).
3. v2 implementation: `RedisSignalingBackplane` (StackExchange.Redis pub/sub).
4. No API contract changes required — swap is internal to the server.

**Sticky sessions** (alternative): configure the load balancer with IP hash or cookie-based affinity. Simpler but less resilient to instance failure.

### 7.4 Frontend Performance

| Concern | Mitigation |
|---|---|
| Large IV `Set` growth | Bounded by session duration; peer disconnect clears the set |
| IndexedDB write latency | Async, non-blocking; messages render from RAM immediately, IndexedDB write is fire-and-forget |
| Re-render on every message | `React.memo` on `<MessageBubble>`; Zustand fine-grained subscriptions |
| MediaStream decode | Native browser codec; no JS overhead |

---

## 8. Security Notes

### 8.1 Threat Model Summary

#### What the Server CAN See

| Data | Why Visible | Mitigation |
|---|---|---|
| **Room ID** | Used for routing WebSocket connections | 128-bit CSPRNG; unguessable |
| **Peer count** | Needed to know when to destroy a room | Non-PII; no identity linkage |
| **SDP offers/answers** | Must relay for WebRTC handshake | Contains ICE candidates (IP addresses) and codec preferences — no content |
| **ICE candidates** | Includes client IP address temporarily | Ditto; standard WebRTC behavior |
| **WebSocket connection timing** | OS-level metadata | Unavoidable; reveals "someone joined room X at time T" |
| **Message frequency/size** (metadata only) | DataChannel packets bypass server — NOT visible | ✅ Server cannot see this |

#### What the Server CANNOT See

- Message plaintext
- Encryption key (lives only in URL fragment — never sent to server)
- URL fragments (browsers never send `#fragment` in HTTP headers)
- Media content (DTLS-SRTP encrypted, peer-to-peer or TURN relay; TURN sees metadata only)

#### What a Compromised Server Reveals

A full server compromise reveals only: room creation/join timestamps, IP addresses of participants (from ICE candidates), and room IDs. **No message content**. Encryption key is never on the server.

### 8.2 HTTP Security Headers

All responses from the backend must include:

```http
Referrer-Policy: no-referrer
Content-Security-Policy: default-src 'self'; connect-src 'self' wss:; media-src 'self' blob:; script-src 'self'; style-src 'self' 'unsafe-inline'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Permissions-Policy: geolocation=(), microphone=(self), camera=(self)
```

`Referrer-Policy: no-referrer` is the critical header. Without it, if a user copies the invite URL and pastes it into a browser that submits a `Referer` header on navigation, **the encryption key fragment could be leaked to the destination server**. `no-referrer` suppresses the header entirely.

### 8.3 Transport Security

- **WSS (TLS 1.3)**: All WebSocket signaling. Man-in-the-middle on signaling would reveal ICE candidates and SDP but not message keys.
- **DTLS**: WebRTC DataChannel and MediaStream traffic. DTLS provides mutual authentication via self-signed certificates exchanged in SDP — verified by fingerprint.
- **HTTPS enforcement**: The Web Crypto API (`SubtleCrypto`) is only available in [Secure Contexts](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts). HTTP is rejected at the browser level.

### 8.4 TURN Server Credential Security (AC-55)

- TURN credentials are generated server-side using **HMAC-SHA1 time-limited tokens** (coturn `use-auth-secret` mode).
- Token TTL: 24 hours maximum.
- Credentials are served via `GET /api/rooms/{roomId}/ice-config` (authenticated by room existence, not user identity).
- Credentials are **never** included in the invite URL or stored client-side beyond the current session.

### 8.5 Rate Limiting

- `POST /api/rooms`: 10 rooms per IP per minute (configurable). Prevents room flooding.
- WebSocket connections: 5 concurrent connections per IP (prevents connection exhaustion).

---

## 9. Technology Decisions

### 9.1 React 18 + TypeScript (strict mode)

**Why**: The most productive ecosystem for complex interactive UIs. React 18's concurrent features (automatic batching, `useTransition`) are beneficial for real-time chat where state updates are frequent. TypeScript strict mode ensures all nullable types, data channel message parsing, and crypto results are handled explicitly — critical in a security-sensitive application. Alternatives (Vue, Svelte) would also work but offer no security advantage; React was selected for team familiarity and ecosystem depth.

### 9.2 Vite Bundler

**Why**: Near-instant HMR (Hot Module Replacement) and native ESM in development. Production build uses Rollup with tree-shaking — the final bundle includes only what's used from React and Zustand, minimizing attack surface in shipped JavaScript. Alternative (Create React App / webpack) is slower and produces larger bundles with no compensating benefit.

### 9.3 ASP.NET Core 8 Minimal API

**Why**: Minimal API style avoids MVC controller overhead. Kestrel's asynchronous I/O model handles thousands of long-lived WebSocket connections efficiently on a small server. C# null-safety analysis and `ConcurrentDictionary<,>` give safe in-memory state management with compile-time guarantees. Alternative (Node.js + ws) would also be viable; ASP.NET Core was selected for strong typing of signaling message shapes and mature WebSocket support without third-party libraries.

### 9.4 Web Crypto API (AES-GCM-256)

**Why**: The only acceptable choice for browser-side cryptography. `SubtleCrypto` is implemented in native code (C++) within the browser engine — it is not a JavaScript library that could be audited or modified by injected scripts. AES-GCM-256 provides both confidentiality and integrity (authenticated encryption) in a single operation. PBKDF2 key derivation is available for password-based keys (P3 feature), but for v1 the key is raw-imported from URL fragment. Alternative (TweetNaCl.js, libsodium-wrappers) would require a third-party JS dependency — acceptable but unnecessary given Web Crypto coverage.

### 9.5 WebRTC DataChannels for Messaging

**Why**: True peer-to-peer path for messages — they never transit the signaling server. `RTCDataChannel` with `ordered: true` provides TCP-like reliability guarantees. DTLS-encrypted transport provides a second layer of encryption (in addition to AES-GCM at application layer), making a MitM doubly infeasible. Alternative (WebSocket messages relayed by server) would be simpler but fundamentally violates the "server blindness" requirement.

### 9.6 WebRTC MediaStreams for Audio/Video

**Why**: Same `RTCPeerConnection` already established for DataChannel; adding `MediaStream` tracks requires only an offer/answer renegotiation. DTLS-SRTP provides transport-level encryption. Alternative (Daily.co, Twilio Video SDK) would introduce third-party servers that receive unencrypted media — incompatible with the privacy threat model.

### 9.7 Zustand for State Management

**Why**: Minimal boilerplate, no Context API provider wrapping, fine-grained subscription model prevents unnecessary re-renders (important for high-frequency message updates). Store is a plain TypeScript object — easily testable. Alternative (Redux Toolkit) would work but adds ~15 KB of boilerplate and indirection; Jotai is comparable but Zustand has better TypeScript inference for complex nested state.

### 9.8 IndexedDB for Temporary Storage

**Why**: The only browser API capable of storing binary data (encrypted `ArrayBuffer`) persistently with origin isolation. `localStorage` is synchronous and string-only. `Cache API` is intended for HTTP resources. IndexedDB supports compound indexes (needed for TTL range queries) and transactions (needed for atomic cleanup). The `idb` library (a thin typed wrapper) reduces IndexedDB ceremony without adding runtime logic.

### 9.9 coturn (STUN/TURN)

**Why**: The reference implementation of RFC 5766 (TURN); battle-tested, open source, and widely deployed. Supports `use-auth-secret` for HMAC-based short-lived credentials, which is the only production-safe credential mode (avoids static shared secret). Alternative (Cloudflare TURN) would reduce operational burden but binds the architecture to a third-party service — acceptable for v2.

---

*End of Design Specification — Ephemeral Private Chat*
