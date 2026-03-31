# 🔒 Private Chat — Ephemeral End-to-End Encrypted Communication

> **Zero identity. Zero storage. Private by design.**

A temporary, anonymous chat application where messages are encrypted on your device, never stored on any server, and automatically disappear after 24 hours. No signup, no logins, no history.

---

## 📖 Table of Contents

1. [The Big Idea (For Everyone)](#-the-big-idea-for-everyone)
2. [How It Works — Simple Flow](#-how-it-works--simple-flow)
3. [Technical Architecture](#-technical-architecture)
4. [Common Terms Explained](#-common-terms-explained)
5. [Getting Started](#-getting-started)
6. [Features](#-features)
7. [Security Guarantees](#-security-guarantees)
8. [Known Limitations](#-known-limitations)

---

## 💡 The Big Idea (For Everyone)

### The Problem
Most messaging apps require you to create an account, remember passwords, and store your conversation history on someone else's server. If that server gets hacked, your messages could be exposed. Even if you delete them, copies might still exist in backups.

### The Solution
**Private Chat** is like leaving a note on a table that only your trusted friend can read, and then the table automatically burns the note after 24 hours. Nobody keeps records. No accounts. No passwords.

### What Makes It Special
- **Nobody knows who you are** — You don't provide a name, phone number, or email. You just get a random link.
- **Your server can't read your messages** — Everything is scrambled on your device before it leaves. The server can only see that *data was sent*, not *what* was sent.
- **Messages vanish** — After 24 hours, all messages are permanently deleted. Refresh the page before then, and the chat continues. After 24 hours, even if you refresh, the messages are gone.
- **No trace** — When everyone leaves the chat room, it's deleted from the server immediately.

---

## 🎯 How It Works — Simple Flow

### Creating a Room (The Organizer)

```
1. You open the app
   ↓
2. You click "Create Room"
   ↓
3. App creates a random room ID + random encryption key
   ↓
4. App builds a magic link: https://app.com/room/{roomID}#{encryptionKey}
   ↓
5. You copy the link and send it to your friend (over Signal, WhatsApp, email, whatever)
   ↓
6. You wait for them to open the link
```

**Important:** The encryption key is the `#{weird-base64-stuff}` at the end of the URL. Your browser keeps this secret — it **never sends it to the server**. The server only knows the room ID, not the key.

---

### Joining a Room (The Guest)

```
1. You receive the magic link
   ↓
2. You click it
   ↓
3. Your browser:
   - Reads the encryption key from the URL (#...)
   - Keeps it in memory (doesn't send it anywhere)
   - Connects to the server to find the other person
   ↓
4. Both of you are now in the same room
   ↓
5. You start chatting
```

---

### Sending a Message (Both Sides)

```
SENDER                          SERVER                          RECEIVER
  │                               │                                │
  ├─ Types "Hello"                │                                │
  │                               │                                │
  ├─ Encrypts "Hello" using       │                                │
  │  the encryption key           │                                │
  │  (scrambles it)               │                                │
  │                               │                                │
  ├─ Sends scrambled message ────→│                                │
  │  (server can't read it)       │                                │
  │                               │──→ Receives scrambled message   │
  │                               │                                │
  │                               │                                ├─ Decrypts it using
  │                               │                                │  the same key
  │                               │                                │
  │                               │                                ├─ Shows "Hello" in chat
```

---

### What Happens After 24 Hours

```
Old Message (created 25 hours ago)
   ↓
At refresh or app startup:
   ├─ App checks timestamp
   ├─ Sees message is older than 24 hours
   ├─ Deletes it from your phone's storage
   ↓
It's gone forever (even if you try to refresh)
```

---

### When Everyone Leaves

```
Peer A leaves   Peer B leaves
    │                │
    ├─ Tells ────────┤
    │  server        │
    │                ├─ Server sees both are gone
    │                │
    │                ├─ Server deletes the room
    │                │
    │                ├─ Anyone trying to use that link sees "Room not found"
    └────────────────┘
```

---

## 🏗️ Technical Architecture

This section is for developers and technical folks who want to understand how the system actually works.

### System Components

```
┌─────────────────────────────────────────────────┐
│                    BROWSER (Peer A)             │
│                                                 │
│  ┌──────────────┐  ┌──────────────┐            │
│  │  React UI    │  │  Web Crypto  │            │
│  │  (Chat, AV)  │  │  API         │            │
│  └──────┬───────┘  │ (AES-GCM)    │            │
│         │          └──────┬───────┘            │
│         │                 │                    │
│         └─────────┬───────┘                    │
│                   ↓                            │
│         ┌─────────────────┐                    │
│         │  Zustand Store  │                    │
│         │  (App State)    │                    │
│         └─────────┬───────┘                    │
│                   │                            │
│    ┌──────────────┴──────────────┐             │
│    ↓                             ↓             │
│ ┌────────────────┐       ┌────────────────┐   │
│ │  WebRTC        │       │  IndexedDB /   │   │
│ │  Peer Conn     │       │  RAM Storage   │   │
│ └────────┬───────┘       └────────────────┘   │
└─────────┼──────────────────────────────────────┘
          │
          ├─ Encrypted P2P data (DTLS)
          │
    ┌─────┴─────────┐
    ↓               ↓
 Peer B         ASP.NET Core
              Signaling Server
              
              (In-memory only)
              - Room registry
              - Peer connections
              - Message routing
              
              NO MESSAGE STORAGE
              NO KEY STORAGE
              NO USER DATA
```

---

### Data Flow Diagram

#### 1. **Room Creation & Key Generation**

```
User clicks "Create Room"
          ↓
Generate random Room ID (128-bit)
          ↓
Generate random Encryption Key (256-bit AES-GCM key)
          ↓
Export Key to base64url format
          ↓
Send to server: { roomId: "abc123..." }
                (KEY is NOT sent)
          ↓
Server creates in-memory room entry
          ↓
App builds invite URL:
https://host/room/abc123#keyInBase64
          ↓
Display to user + copy button
```

**What the server receives:** Only the `roomId`. The encryption key stays in your browser.

---

#### 2. **Peer Joins & WebRTC Negotiation**

```
Peer B opens invite link with #key
          ↓
Browser parses #key from URL
          ↓
Import key into Web Crypto API
          ↓
Connect WebSocket to server: "I'm joining room abc123"
          ↓
Server: "Peer B has joined! Peer A, you have a visitor."
          ↓
Peer A's browser receives event
          ↓
Peer A creates WebRTC offer (like a "handshake request")
Peer A sends offer to server
          ↓
Server relays offer to Peer B
          ↓
Peer B receives offer
Peer B creates WebRTC answer (like a "handshake response")
Peer B sends answer to server
          ↓
Server relays answer to Peer A
          ↓
Both exchange ICE candidates (alternative connection paths)
          ↓
WebRTC connection established
          ↓
DataChannel opens (encrypted tunnel between peers)
          ↓
Chat is ready!
```

**Never touches the server:** The actual encrypted messages. Only the signaling (handshake) goes through the server.

---

#### 3. **Sending & Receiving an Encrypted Message**

```
PEER A                                   PEER B
  │                                        │
  ├─ Types: "Hello"                        │
  │                                        │
  ├─ Call: encrypt(key, "Hello")           │
  │  ├─ Generate random IV (96-bit)        │
  │  ├─ Scramble "Hello" with IV + key     │
  │  └─ Output: scrambled blob             │
  │                                        │
  ├─ Send over DataChannel: blob  ─────────→│
  │                                        │
  │                                        ├─ Receive scrambled blob
  │                                        │
  │                                        ├─ Call: decrypt(key, blob)
  │                                        │  ├─ Extract IV from blob
  │                                        │  ├─ Check IV hasn't been seen (replay protection)
  │                                        │  ├─ Unscramble blob with IV + key
  │                                        │  └─ Output: "Hello"
  │                                        │
  │                                        ├─ Show in UI
  │                                        │
  │                                        ├─ Save to IndexedDB (if Temporary mode)
```

**Key insight:** The server never sees "Hello". It only sees the scrambled blob, and it doesn't even touch that — it goes straight from A to B via P2P.

---

#### 4. **Room Destruction**

```
Scenario A: All Users Leave
  
  Peer A closes tab → sends "goodbye" to server
  Peer B closes tab → sends "goodbye" to server
                      Server sees room is empty
                      ├─ Delete room from memory
                      ├─ Any new visitor gets "Room not found"

Scenario B: Inactivity Timeout (30 minutes)
  
  No messages sent for 30 minutes
                      Server's timer fires
                      ├─ Check room activity
                      ├─ If idle: send "room_expired" to all peers
                      ├─ Close their connections
                      ├─ Delete room
                      └─ Any return visit gets "Room expired"

Scenario C: 24-Hour Message Expiry
  
  Message created at 10:00 AM
  
  Peer refreshes at 11:00 AM (1 hour later) → Message still there ✓
  Peer refreshes at 10:00 AM next day (24 hours) → Message is gone ✗
```

---

## 📚 Common Terms Explained

### **Encryption / Decryption**

**Simple:** Encryption is scrambling a message so only someone with a secret key can read it. Decryption is unscrambling it.

**Analogy:** Imagine writing a message in a secret code, putting it in a locked box (the encryption), and only your friend has the key to open it (decryption). Without the key, the box is useless.

**Technical:** We use **AES-GCM-256**, a government-approved encryption algorithm. AES = the scrambling recipe. GCM = a way to detect if someone tampered with the message. 256 = the key is 256 bits (very long, very hard to guess).

---

### **End-to-End Encryption (E2EE)**

**Simple:** Only you and your friend can read the message. Nobody in between (not even the server) can see it.

**Analogy:** Like passing a note in an envelope sealed with wax that you can see if someone tried to open. The teacher (server) sees the sealed envelope traveling by, but can't read what's inside.

**In this app:** Messages are encrypted *before leaving your device* and decrypted *after arriving at your friend's device*. The server in the middle only relays the sealed envelope.

---

### **Web Crypto API**

**Simple:** A browser feature that lets JavaScript do encryption and decryption safely.

**Technical:** Part of the W3C standard. Uses hardware acceleration when available (Intel AES-NI). Keys are kept in a protected container so JavaScript can use them but cannot read the raw bytes.

---

### **URL Fragment / Hash**

**Simple:** The `#stuff` at the end of a URL that browsers don't send to the server.

**Example:** `https://example.com/page#mySecret`
- Server sees: `https://example.com/page`
- Browser sees: `https://example.com/page#mySecret`
- Server does NOT get `mySecret`

**Why it matters:** Your encryption key lives in the fragment, so the server never sees it.

---

### **WebRTC (Web Real-Time Communication)**

**Simple:** Technology that lets two browsers talk directly to each other without going through a server (except for the initial handshake).

**Analogy:** Two people using tin cans and string. The tin cans are your browsers, the string is the peer-to-peer connection, and the server is just the operator who introduced them and stepped back.

**In this app:** We use WebRTC for:
1. **DataChannel** — Send encrypted text messages directly
2. **MediaStream** — Send audio/video during calls

---

### **DataChannel**

**Simple:** A secure tunnel created by WebRTC that lets two browsers send any data back and forth.

**Technical:** Operates on top of DTLS (Datagram TLS) — the same encryption used for video games and VoIP. The server cannot intercept or read it.

---

### **DTLS (Datagram Transport Layer Security)**

**Simple:** TLS (the encryption used by HTTPS) but for real-time data instead of web pages.

**Why you need it:** HTTP + TLS is slow because it waits for confirmation after each message. DTLS is faster and still encrypted.

**In this app:** DTLS automatically encrypts the DataChannel, adding a second layer of encryption (on top of the AES-GCM we also do).

---

### **ICE Candidates**

**Simple:** Different ways two computers can try to connect to each other over the internet.

**Analogy:** Like knowing your friend might answer a phone call on their home phone, cell phone, or office phone. You try all of them to find which works.

**Technical:** Stands for "Interactive Connectivity Establishment". Includes:
- **STUN** — Help you find your public IP address
- **TURN** — If direct connection fails, a relay server forwards your data

---

### **Zustand Store**

**Simple:** A centralized place where your app keeps track of all information (messages, participants, call state, etc.).

**Why it exists:** React components can access this store without passing props through many layers.

**In this app:** Holds:
- All messages in the room
- List of participants
- Incoming/active call state
- Which storage mode is active

---

### **IndexedDB**

**Simple:** A database built into your browser that stores data locally on your computer.

**Analogy:** Like a filing cabinet in your room. Nobody else can access it; it only exists while your room (browser) is there.

**In this app:** Used only in **Temporary** mode to save messages to disk. All data is deleted after 24 hours or when you clear browsing data.

---

### **Replay Attack**

**Simple:** An attacker captures an encrypted message and sends it again, pretending it's a new message.

**Example:** Attacker sees `{encrypted blob}` being sent. Later, they send the exact same blob again. If unprotected, it decrypts to the same message again.

**How we prevent it:** Each message has a unique **IV (Initialization Vector)** — a random number prepended to the encrypted data. If we see the same IV twice, we reject it as a replay.

---

### **IV (Initialization Vector)**

**Simple:** A random number used once per encryption operation to make sure the same plaintext encrypted twice produces *different* ciphertexts.

**Why it matters:** Without an IV, encrypting "Hello" 10 times would produce the same scrambled blob 10 times. An attacker could see the pattern. With an IV, each encryption is unique.

**In this app:** 96-bit (12 bytes) IV per message, generated with `crypto.getRandomValues()`. Never reused.

---

### **Ephemeral vs. Temporary Mode**

**Ephemeral:**
- Messages stored only in **RAM** (computer memory)
- If you refresh the page → all messages gone
- If the app crashes → all messages gone
- **Most private** — zero recovery, zero disk footprint

**Temporary:**
- Messages stored in **IndexedDB** (local database)
- If you refresh the page → messages still there
- Automatically deleted after **24 hours**
- **Slightly less private** — disk footprint, but still only on your device

**When to use:**
- **Ephemeral:** One-time secret sharing, sensitive discussion, maximum paranoia
- **Temporary:** Longer chat session where you might refresh the page

---

### **CSPRNG (Cryptographically Secure Pseudo-Random Number Generator)**

**Simple:** A very good random number generator suitable for security purposes (unlike the weak `Math.random()`).

**In this app:** We use `crypto.getRandomValues()` for:
- Generating room IDs
- Generating encryption keys
- Generating IVs for each message

**Why it matters:** A weak random generator means an attacker could guess room IDs or keys. A CSPRNG makes guessing impossible.

---

## 🚀 Getting Started

### Prerequisites

- **Docker & Docker Compose** (recommended for quick setup)
- **Node.js 18+** (if running client locally)
- **.NET 8 SDK** (if running server locally)

### Option 1: Quick Start with Docker Compose

```bash
cd /path/to/private-chat

# Start both client and server
docker-compose up -d

# Client runs on: http://localhost:3000
# Server runs on: http://localhost:5000

# To stop
docker-compose down
```

### Option 2: Local Development

#### Start the Backend (ASP.NET Core)

```bash
cd src/server
dotnet run
# Server listens on https://localhost:5001 (dev) or http://localhost:5000 (prod)
```

#### Start the Frontend (React + Vite)

```bash
cd src/client
npm install
npm run dev
# Client runs on http://localhost:5173
```

#### Access the App

Open `http://localhost:5173` in your browser.

---

## ✨ Features

### Current Features (v1)

- ✅ **Anonymous room creation** — No signup, no account
- ✅ **End-to-end encryption** — AES-GCM-256, automatically
- ✅ **Two storage modes** — Ephemeral (RAM) or Temporary (IndexedDB, 24h)
- ✅ **Peer-to-peer messaging** — Text via WebRTC DataChannel
- ✅ **Audio & video calls** — Optional, WebRTC MediaStreams
- ✅ **Fullscreen call overlay** — Immersive call experience, full use of screen space
- ✅ **Picture-in-Picture (PiP) mode** — Minimize call to floating widget, chat while calling
- ✅ **In-call controls** — Mute audio, toggle camera, end call without leaving UI
- ✅ **Call sound effects** — Ringtone, call connected chime, call ended tone, message ping (Web Audio API)
- ✅ **Room auto-destruction** — On last user leave or 30-min inactivity
- ✅ **Message auto-expiry** — 24-hour TTL, automatic cleanup
- ✅ **Copy-to-clipboard invite link** — One-click sharing
- ✅ **STUN/TURN support** — NAT traversal for calls
- ✅ **Dark/Light theme** — Tailwind CSS responsive design

### Coming Later (Future)

- 🔜 **One-time invite links** — Burn after first use
- 🔜 **QR code room joining** — Scan instead of copy-paste
- 🔜 **Group chat (3+ people)** — Currently 1-to-1 only
- 🔜 **Forward secrecy** — Key rotation per session
- 🔜 **Join approval** — Waiting room before entering room
- 🔜 **Message receipts** — "Seen" indicators

---

## 🔐 Security Guarantees

### What This App Protects Against

| Threat | Protected? | How |
|--------|------------|-----|
| **Server reading your messages** | ✅ YES | Messages encrypted before leaving your device |
| **Network snooping (ISP, WiFi owner)** | ✅ YES | HTTPS + WebRTC DTLS encryption |
| **Server getting hacked** | ✅ YES | Server stores no messages, no keys, no user data |
| **Deleted messages being recovered** | ✅ YES | 24-hour auto-delete; never permanently stored |
| **Someone guessing your room ID** | ✅ YES | 128-bit cryptographic randomness |
| **Someone guessing your encryption key** | ✅ YES | 256-bit cryptographic randomness |
| **Replay attacks** | ✅ YES | Unique IV per message; duplicates rejected |
| **Someone tampering with messages** | ✅ YES | AES-GCM detects and rejects tampered ciphertexts |

### What This App Does NOT Protect Against

| Threat | Protected? | Why |
|--------|------------|-----|
| **Malware on your device** | ❌ NO | Malware can read plaintext messages in memory |
| **Someone watching your screen** | ❌ NO | They can see what you're typing |
| **Metadata (timing, message size)** | ⚠️ PARTIAL | Server doesn't know contents, but can see *when* and *how much* |
| **Your friend being dishonest** | ❌ NO | If your friend takes a screenshot, they have your message |
| **Law enforcement in your country** | ❌ NO | If they subpoena your device, messages are accessible |

---

## ⚙️ Known Limitations

### Technical Constraints

1. **1-to-1 Only** — Group chat is coming but not yet implemented. Currently limited to two people per room.

2. **TURN Server Required for Calls** — If both of you are behind restrictive firewalls, audio/video calls may fail.
   - **Fix:** Deploy a TURN server (coturn recommended) and configure `VITE_TURN_URL`.
6. **Call Decline & Hangup Signaling** — Both peers must have the latest code for proper call state synchronization.
   - **Mitigation:** Ensure `CALL_DECLINE` and `CALL_HANGUP` signal types are handled in both peers' signaling service.
3. **No Forward Secrecy** — If someone compromises the encryption key, they could decrypt all past messages in that room.
   - **Mitigation:** Keys are rotated per session; once you leave and rejoin with a new link, the key changes.

4. **Browser-Dependent** — Messages disappear if:
   - You clear browser data
   - You use a private browsing window (IndexedDB unavailable)
   - The browser crashes before auto-cleanup

5. **No Resume After 24 Hours** — If you don't refresh your page for 24+ hours, when you come back, older messages are gone (by design).

### Deployment Notes

- **HTTPS Required** — App refuses to run over plain HTTP (Web Crypto API requirement).
- **Horizontal Scaling** — Currently single-node only. Multi-instance deployments need Redis pub/sub for WebSocket routing (not yet implemented).
- **No Database** — Room state is in-memory only. Server restart clears all active rooms (acceptable for ephemeral design).

---

## 📄 Documentation

- **[requirements.md](docs/features/ephemeral-private-chat/requirements.md)** — Feature requirements and user stories
- **[design-spec.md](docs/features/ephemeral-private-chat/design-spec.md)** — Architecture, API contracts, sequence diagrams
- **[implementation-notes.md](docs/features/ephemeral-private-chat/implementation-notes.md)** — Code structure, technical decisions, security notes
- **[verification-results.md](docs/features/ephemeral-private-chat/verification-results.md)** — Test coverage, security audit, known issues

---

## 🔗 Resources

- [NIST AES-GCM Specification](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38d.pdf)
- [WebRTC Standards](https://www.w3.org/TR/webrtc/)
- [Web Crypto API Docs](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API)
- [Coturn TURN Server](https://github.com/coturn/coturn)

---

## ❓ FAQ

### Q: Can you read my messages?
**A:** No. Your messages are encrypted with your encryption key, which exists only in your browser. We don't have it.

### Q: What if I lose the invite link?
**A:** If you close the tab or refresh the page, the link is gone forever. You'll need the original URL to rejoin. There's no "forgot password" because there's no account.

### Q: Can I see who I'm chatting with?
**A:** You see a random alias (e.g., "Peer #A1B2"). Their real identity is hidden. That's the point.

### Q: What happens if someone shares the invite link publicly?
**A:** Anyone with the link can join. We can't prevent sharing. Choose trusted recipients.

### Q: Can you see who created a room?
**A:** No. All peers are anonymous. The server doesn't track creators.

### Q: Is this HIPAA / GDPR / SOC2 compliant?
**A:** This app is not intended for regulated data. For healthcare, finance, or large organizations: consult your legal and security teams. We cannot make compliance guarantees.

### Q: Can I embed this in my application?
**A:** Not yet. Current architecture is standalone. Contact for custom integration inquiries.

---

## 📞 Support & Feedback

- **Found a bug?** Open an issue on GitHub.
- **Have a question?** Check the [docs](docs/) folder or open a discussion.
- **Security vulnerability?** Please report privately.

---

## 📜 License

MIT License. See `LICENSE` for details.

---

## 🙏 Acknowledgments

- [React](https://react.dev/) — UI framework
- [Zustand](https://github.com/pmndrs/zustand) — State management
- [WebRTC](https://webrtc.org/) — P2P communication
- [ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/) — Signaling server
- [Tailwind CSS](https://tailwindcss.com/) — Styling
- [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API) — Encryption

---

**Made with 🔒 for privacy.**

*Last updated: 2026-03-27*
