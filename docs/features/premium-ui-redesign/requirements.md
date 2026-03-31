# Requirements: Premium UI Redesign
**Feature**: `premium-ui-redesign`
**Sub-Agent**: Strategist
**Status**: Draft v1.0
**Date**: 2026-03-31
**Target File**: `docs/features/premium-ui-redesign/requirements.md`

---

## Table of Contents

1. [Problem Statement & User Value](#1-problem-statement--user-value)
2. [User Journey Map](#2-user-journey-map)
3. [User Stories](#3-user-stories)
4. [Acceptance Criteria](#4-acceptance-criteria)
5. [UX Friction Points in Current Design](#5-ux-friction-points-in-current-design)
6. [Privacy-First Feature Enhancements](#6-privacy-first-feature-enhancements)
7. [Design Constraints](#7-design-constraints)
8. [Definition of Done](#8-definition-of-done)
9. [Priority Matrix](#9-priority-matrix)

---

## 1. Problem Statement & User Value

### Problem Statement

The current UI is functionally correct but aesthetically sparse. It communicates the core value proposition (private, encrypted, ephemeral) through plain text labels and generic badge pills rather than through *designed experience*. A deeply privacy-conscious user — someone deliberately choosing this app over mainstream alternatives — arrives at an interface that does not reinforce their trust or their choice. The emotional contract the app makes ("we protect your privacy") is not backed by visual evidence.

Friction exists at every stage:
- The landing page reads as a prototype rather than a polished product.
- Security cues (encryption, ephemerality) are stated in small gray text, not felt.
- Loading, connected, disconnected, and active-session states feel equally flat.
- Empty states offer no reassurance during the vulnerable "waiting for peer" window.
- Micro-interactions are absent — the UI does not react with intention to user actions.

### Desired Emotional Arc

| Stage | Target Emotional State |
|---|---|
| Landing | *Confidence* — "This is a real, trustworthy product" |
| Room Created | *Excitement + Control* — "I have something secure to share" |
| Waiting for Peer | *Calm reassurance* — "The system is working; I'm protected" |
| First Message | *Intimate safety* — "This conversation is private and real-time" |
| During Call | *Focused presence* — unobtrusive chrome, content at the center |
| Session End | *Closure and trust* — "The data is gone, as promised" |

### User Value delivered by this feature

- Elevates brand trust without changing any functionality or backend behaviour.
- Reduces cognitive friction at each transition, lowering user drop-off before a peer joins.
- Visually communicates encryption and ephemerality so that users feel protected, not just informed.
- Positions the app as a premium, design-led alternative to utilitarian secure-messaging tools.

---

## 2. User Journey Map

### Step 1: Landing (`HomePage` — initial render)

| Dimension | Current State | Desired Experience |
|---|---|---|
| Visual first-impression | Shield icon + text heading on a flat dark background | Layered glassmorphism card with a subtle ambient glow behind the brand icon; headline exudes premium confidence |
| Feature communication | Four identical badge pills with no iconography | Four distinct feature badges, each with a small contextual icon (lock, p2p nodes, flame/timer, no-account mark), micro-animated on mount |
| Emotional cue | Neutral informational | Quietly assertive — "this is built for people who care" |
| Pain Point | Badges are visually identical; users skip them | Differentiated badges draw attention and educate |

### Step 2: Creating a Room (CTA click → server response)

| Dimension | Current State | Desired Experience |
|---|---|---|
| Button state during loading | Text changes to "Creating room…" — no animation | Button morphs to a pulsing ring/spinner; label remains to preserve context |
| Perceived speed | Feels broken if server is slow | Animated progress conveys meaningful work in progress |
| Pain Point | Zero visual feedback beyond text change | Spinner + animated ring around button communicates activity |

### Step 3: Sharing the Link (inviteUrl panel)

| Dimension | Current State | Desired Experience |
|---|---|---|
| Link display | Truncated `<input readOnly>` in a flat card | Frosted-glass pill with monospace text and a subtle lock prefix icon |
| Copy action | Button changes to "Copied!" for 2 seconds | Animated checkmark with a brief "Link copied securely" toast, lock-icon pulse |
| Security framing | Yellow warning text below input (small) | Yellow security note upgraded to an amber notice badge with shield icon |
| Pain Point | Plain copy input looks indistinguishable from a form field | Styled link pill communicates this is a one-time secure artefact |

### Step 4: Waiting for Peer (`RoomPage` / `ChatPanel` empty state)

| Dimension | Current State | Desired Experience |
|---|---|---|
| Connection indicator | 8px coloured dot + small text in header | Animated breathing ring in header + full-height empty state panel with key/lock illustration and connecting animation |
| Empty chat state | "No messages yet." in small gray text | Centered illustration (SVG lock or shield) with headline "Waiting for your peer…" and supporting copy reinforcing privacy |
| Disabled input | `opacity-40` textarea with placeholder text | Textarea replaced by a styled waiting card; not a disabled input that suggests the feature is broken |
| Pain Point | Users do not know if the app is working or broken | Clear "waiting" state with animation removes ambiguity |

### Step 5: Active Chat Session

| Dimension | Current State | Desired Experience |
|---|---|---|
| Message delivery | Message appears instantly, no animation | Messages slide-in with a 150ms ease-out from below |
| Encryption indicator | None per message | Subtle lock icon or encrypted-dot indicator on each sent message |
| Sender identity | `alias · timestamp` in `text-xs text-gray-500` | Alias styled with accent-tinted micro-avatar + timestamp; visually anchored to bubble |
| Storage mode bar | Tiny gray sub-header, easy to miss | Pill with contextual icon (flame for ephemeral, clock for temporary) in header bar; more prominent |
| Pain Point | No encryption visual per message | Users cannot tell at a glance that messages are protected |

### Step 6: Optional Call (`CallPanel` + `IncomingCallModal`)

| Dimension | Current State | Desired Experience |
|---|---|---|
| Incoming call modal | Generic "Your peer wants to start a call." | Modal shows peer alias, call type (voice/video icon), animated ring pulse |
| Call panel chrome | Plain `w-80` sidebar with "Call active" text | Minimal rounded video panel with call duration timer, mute/camera icon controls |
| Outgoing/connecting state | "Connecting…" text only | Animated outgoing ring around remote video placeholder |
| Pain Point | No call duration timer; users cannot track call length | Timer displayed prominently in call header |

### Step 7: Session End

| Dimension | Current State | Desired Experience |
|---|---|---|
| End session UX | User navigates away or closes tab — no confirmation | Offer a session-end confirmation modal: "End session? All messages will be permanently erased." with destructive-confirm button |
| Post-session feedback | Nothing — page disappears | Brief full-screen "Session Ended — All messages destroyed" closure screen before redirecting to homepage |
| Pain Point | No explicit closure ritual reinforcing ephemerality | Closure UX completes the privacy promise — users feel the data is gone |

---

## 3. User Stories

### Landing & Room Creation

**US-01** (P0)
As a first-time visitor, I want the landing page to immediately convey trustworthiness through premium visual design, so that I believe this is a serious privacy-first product without reading any documentation.

**US-02** (P0)
As a user creating a room, I want animated visual feedback during room creation, so that I don't assume the app is frozen or broken while the server responds.

**US-03** (P1)
As a user reviewing features, I want each privacy feature badge to have a distinct icon and subtle hover animation, so that I can absorb the value proposition at a glance.

**US-04** (P1)
As a privacy-conscious user, I want the invite link panel to visually communicate that the link is a cryptographic artefact (includes a key/lock icon and secure copy feedback), so that I understand the link is not a plain URL but a security token.

**US-05** (P1)
As a user who just copied the invite link, I want an animated "Link copied securely" micro-toast, so that I feel confident the right thing was copied.

### Waiting State

**US-06** (P0)
As a room creator waiting for my peer, I want the chat empty state to show a visually designed waiting illustration and animated status, so that I know the room is active and I'm awaiting connection rather than experiencing an error.

**US-07** (P1)
As a waiting user, I want the connection status in the header to use an animated breathing ring (not just a dot), so that I can see at a glance that the system is live and listening.

**US-08** (P2)
As a waiting user, I want the disabled message input area replaced by a clear "waiting for peer" card, so that I don't attempt to type into a visually broken, dim textarea.

### Active Chat

**US-09** (P0)
As a chat participant, I want incoming messages to animate into view with a slide-in transition, so that the chat feels alive and responsive.

**US-10** (P0)
As a privacy-aware user, I want each message bubble to display a subtle encryption indicator (e.g., a small lock or shield icon), so that the E2E encryption is continuously reinforced throughout the conversation.

**US-11** (P1)
As a user, I want the storage mode indicator to be a prominently styled pill with a contextual icon (flame or clock), located in the room header rather than a hidden sub-bar, so that I always know which storage mode is active.

**US-12** (P1)
As a mobile user, I want the entire chat interface to be fully functional and aesthetically consistent on a 320px-wide viewport, so that I can have private conversations on any device.

**US-13** (P2)
As a user, I want message timestamps to appear elegantly anchored to their bubble rather than floating above as raw text, so that the timeline is readable without visual clutter.

### Calls

**US-14** (P0)
As a call recipient, I want the incoming call modal to display my peer's alias and call type (voice or video), with an animated ring pulse, so that I have clear context before accepting or declining.

**US-15** (P1)
As a user in an active call, I want a live call duration timer displayed in the call panel header, so that I can track how long the call has been running.

**US-16** (P1)
As a video call participant, I want call-end and mute controls to appear as floating icon buttons overlaid on the video feed rather than in a remote header, so that the UI feels native and unobtrusive.

### Session End

**US-17** (P0)
As a user ending a session, I want an explicit confirmation dialog that informs me all messages will be permanently erased, so that I intentionally close the session rather than accidentally.

**US-18** (P1)
As a user after session ends, I want a brief closure screen confirming data destruction before I'm redirected, so that the app's ephemerality promise is made tangible and memorable.

### Accessibility & Performance

**US-19** (P0)
As a keyboard-only user, I want every interactive element to have a visible focus ring and be reachable via Tab, so that the application is fully usable without a mouse.

**US-20** (P1)
As a user with reduced-motion preferences, I want all animations to be suppressed when `prefers-reduced-motion: reduce` is active, so that I am not subjected to distracting or uncomfortable motion.

---

## 4. Acceptance Criteria

### AC-01: Visual Design Quality

- [ ] All background layers use the established `surface-900/800/700/600` palette; no hardcoded hex values appear in new component code.
- [ ] Glassmorphism accents (e.g., `backdrop-blur`, `bg-white/5`, `border-white/10`) are applied consistently on card and modal surfaces.
- [ ] The `accent-500` (`#58a6ff`) is used exclusively for primary CTAs, active states, and encryption indicators — not for decorative fills.
- [ ] Typography hierarchy is consistent: headings use `font-bold tracking-tight`, body uses `text-sm`, meta-info uses `text-xs text-gray-400`.
- [ ] No visual regressions: all components render correctly in Chromium (latest), Firefox (latest), and Safari (latest).

### AC-02: Responsiveness

- [ ] All pages are fully usable at 320px viewport width with no horizontal overflow.
- [ ] All pages are fully usable at 1440px viewport width with proper max-width containment.
- [ ] The `ChatPanel` input area is reachable above the mobile keyboard (no input obscured by soft keyboard).
- [ ] `CallPanel` collapses gracefully on screens narrower than 768px (does not split the layout, overlays or stacks appropriately).

### AC-03: Animations & Transitions

- [ ] `HomePage` feature badges animate in with a staggered fade-up on mount (`animation-delay` stagger 50–100ms each).
- [ ] The "Create Private Room" button shows a spinner with a pulsing border ring while loading.
- [ ] The "Copy link" action triggers a checkmark swap animation and a toast notification that fades out within 2.5 seconds.
- [ ] Messages slide in from below with a 150ms `ease-out` transform on first render.
- [ ] Connection status transitions (disconnected → connected) animate the status indicator with a subtle scale pulse.
- [ ] All transitions respect `prefers-reduced-motion: reduce` by disabling keyframe animations and using `transition-none`.

### AC-04: Accessibility (WCAG 2.1 AA)

- [ ] All text elements meet a 4.5:1 contrast ratio against their backgrounds (verified with axe DevTools or equivalent).
- [ ] Every interactive element has a `:focus-visible` ring using `ring-2 ring-accent-400` or equivalent.
- [ ] All icon-only buttons include `aria-label` or `title` attributes.
- [ ] The `IncomingCallModal` traps focus while open and releases it on close.
- [ ] The `StorageModeToggle` has `role="switch"`, `aria-checked`, and `aria-label`.
- [ ] `ParticipantList` avatars have `title` and `aria-label` attributes with full alias text.
- [ ] Color is never the sole differentiator between states (connected/disconnected also differs by shape or label).

### AC-05: Performance

- [ ] No new JavaScript dependencies beyond what already exists in `package.json` (use only Tailwind utility classes and in-line `style` for dynamic values).
- [ ] All animations use CSS `transform` and `opacity` only — no layout-triggering properties (`width`, `height`, `top`, `left` except in static one-time transitions).
- [ ] The initial page load (LCP) does not regress beyond 10% of current baseline.
- [ ] No re-render loops introduced: components log zero unnecessary re-renders in React DevTools Profiler under normal usage.

### AC-06: Empty States

- [ ] `ChatPanel` empty state (no messages + disconnected) shows: SVG illustration, primary headline "Waiting for your peer…", secondary copy "Your invite link is ready — they'll appear here once connected."
- [ ] `ChatPanel` empty state (no messages + connected) shows: "You're connected — say hello!" with a subtle wave icon.
- [ ] `ParticipantList` empty state is hidden entirely when `participants.length === 0`; the "No peers yet" text is removed.
- [ ] `CallPanel` remote video placeholder shows a styled avatar or peer-initial circle, not raw "Waiting for peer's video…" text.

### AC-07: Loading States

- [ ] The "Create Private Room" button renders a `<span aria-live="polite">` update announcing "Creating room…" to screen readers.
- [ ] All async button actions disable the button and render a spinner icon (replacing or adjacent to the label) until the promise resolves.
- [ ] Connection state transitions are indicated in the `RoomPage` header with animated dots or a pulsing ring — not just a static dot color change.

### AC-08: Micro-interactions

- [ ] Feature badges on `HomePage` lift on hover with `hover:-translate-y-0.5 hover:shadow-accent` transitions.
- [ ] The "Copy Link" button briefly scales to 95% on click (`active:scale-95`) before showing the success state.
- [ ] Message bubbles have an `active:scale-[0.98]` tap state on mobile for touch feedback.
- [ ] The `StorageModeToggle` knob animates position transition at 150ms with an ease-in-out curve.
- [ ] The session-end "End Session" button uses a red destructive style with a 300ms confirm delay to prevent accidental taps.

---

## 5. UX Friction Points in Current Design

### FP-01: `HomePage` — Feature badges carry no iconography

**Component**: `HomePage`
**Current code**: `{['No sign-up', 'E2E Encrypted', 'Peer-to-Peer', 'Self-Destructing'].map(f => <span ...>{f}</span>)}`
**Problem**: All four badges are visually identical rounded pills with the same background, weight, and text color. Users performing a fast scan ignore them entirely.
**Improvement**: Prepend a unique SVG icon to each badge (person-slash, shield-lock, p2p-nodes, flame). Add `hover:-translate-y-0.5 transition-transform` so each badge subtly acknowledges cursor proximity.

---

### FP-02: `HomePage` — Loading state is text-only

**Component**: `HomePage`, `handleCreate` → button
**Current code**: `{loading ? 'Creating room…' : 'Create Private Room'}`
**Problem**: If server latency exceeds ~400ms, users perceive the interface as frozen. No spinner, no ring, no progress cue.
**Improvement**: Replace the text-only state with a `<SpinnerIcon>` inline left of the label, and add a `ring-2 ring-accent-400 animate-pulse` border to the button during loading.

---

### FP-03: `HomePage` — Invite link panel feels like a generic form

**Component**: `HomePage`, `inviteUrl` panel
**Current code**: `<input readOnly value={inviteUrl} className="... bg-surface-700 text-gray-200 text-xs ..." />`
**Problem**: A plain `<input readOnly>` is visually indistinguishable from an editable form input. Users may try to edit it. The cryptographic nature of the URL (containing the `#key` fragment) is not communicated.
**Improvement**: Replace the input with a styled `<div>` pill containing a `<LockIcon>` prefix, monospaced truncated text, and a `<CopyIcon>` button. After copy, animate a checkmark swap + brief toast: "Link copied securely ✓".

---

### FP-04: `RoomPage` — Connection indicator is too small to be meaningful

**Component**: `RoomPage`, header
**Current code**: `<div className="w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-yellow-400 animate-pulse'}" />`
**Problem**: An 8px dot is the sole visual indicator of network connection state — an event the user has no control over. On glance it is invisible, especially on high-DPI screens.
**Improvement**: Expand to a `StatusPill` component: icon (pulsing ring when waiting, solid dot when connected) + label (`"Peer connected"` / `"Waiting for peer…"`). Apply `transition-all` when state changes to make the switch obvious.

---

### FP-05: `ChatPanel` — Empty state is two lines of plain gray text

**Component**: `ChatPanel`, empty state branch
**Current code**: `<p className="text-sm">No messages yet.</p>` / `<p className="text-xs mt-1">Share the room link to invite someone.</p>`
**Problem**: The empty state — which occupies 100% of the chat pane height while the user waits — provides zero emotional reassurance. There is no illustration, no movement, no reinforcement of the security context.
**Improvement**: Replace with an `EmptyChat` sub-component: centered SVG shield/lock illustration (non-decorative but thematic), primary headline ("Waiting for your peer…"), secondary copy reinforcing privacy ("Your messages will be end-to-end encrypted. Nothing is stored."), animated three-dot loading indicator beneath when `!isConnected`.

---

### FP-06: `ChatPanel` — Storage mode sub-bar is low-prominence for a critical security setting

**Component**: `ChatPanel`, storage mode sub-header (`px-4 py-2 bg-surface-800 border-b`)
**Current code**: `<span className="text-xs text-gray-500">{...}</span>`
**Problem**: This sub-bar communicates the active storage mode (ephemeral vs. temporary), a critical privacy behaviour, in 12px gray text that competes with the `border-surface-600` background. 95% of users would not notice a mode change here.
**Improvement**: Promote the storage mode display to the `RoomPage` header bar as a styled pill: flame-icon ("Ephemeral"), clock-icon ("24h"), with the `StorageModeToggle` inline. Remove the duplicate sub-bar in `ChatPanel`. The higher header position ensures it's always in view.

---

### FP-07: `MessageItem` — No encryption indicator per message

**Component**: `MessageItem`
**Current code**: Bubble renders `message.decryptedText` with no security cue.
**Problem**: E2E encryption is the app's primary differentiator. Once inside the chat, there is zero visual evidence of it. Users who have never used E2E encrypted chat have no way to know their message was encrypted in transit.
**Improvement**: Add a `<ShieldMicroIcon>` (10px, `text-accent-500/50`) to the bottom-right corner of every sent bubble, with a tooltip "End-to-end encrypted". This is a universally understood signal (borrowed from WhatsApp's tick pattern) that passively reinforces security.

---

### FP-08: `ParticipantList` — "No peers yet" text has near-invisible contrast

**Component**: `ParticipantList`
**Current code**: `<span className="text-xs text-gray-600">No peers yet</span>`
**Problem**: `text-gray-600` on `surface-800` background yields a contrast ratio well below the WCAG AA requirement of 4.5:1. This text is effectively invisible to users with normal vision and entirely invisible to those with low contrast sensitivity.
**Improvement**: Remove this text entirely (an empty participant row is self-explanatory) or replace with a single-avatar skeleton placeholder at `text-gray-400` minimum.

---

### FP-09: `IncomingCallModal` — No peer identity in the call prompt

**Component**: `IncomingCallModal`
**Current code**: `<p className="text-sm text-gray-400">Your peer wants to start a call.</p>`
**Problem**: "Your peer" is anonymous — yet the component has access to `participants` from the store. In a two-person room this is functionally fine but experientially weak. The modal also does not indicate whether it's a voice or video call, making the accept/decline choice under-informed.
**Improvement**: Accept `peerAlias: string` and `callType: 'voice' | 'video'` as new props (caller can infer from store and `useCall` state). Render: `"{peerAlias} is calling — {Voice/Video}"` with a type-specific icon. The existing `onAccept / onDecline` prop interface is preserved.

---

### FP-10: `CallPanel` — No call duration timer or media controls

**Component**: `CallPanel`
**Current code**: `<p className="text-sm font-medium text-gray-300">{callState === CallState.Active ? 'Call active' : 'Connecting…'}</p>`
**Problem**: No way for user to track call duration. Local video PiP has no mute or camera-off control, making it impossible to manage the call without hanging up. The 320px `w-80` panel width is also a hardcoded layout assumption that breaks on narrow screens.
**Improvement**: Add a `<CallTimer>` component (starts on `CallState.Active`, displays `mm:ss`). Add icon-button overlays (mute, camera-toggle) above the local video PiP. Replace the hardcoded `w-80` with a responsive `w-full md:w-80` that stacks on mobile.

---

## 6. Privacy-First Feature Enhancements (UI Only)

These enhancements *visually communicate* security and privacy without any backend changes.

### PF-01: Encryption Badge on Message Bubbles

**Component**: `MessageItem`
A `16px × 16px` shield icon (`text-accent-500/40`) appears at the bottom-right corner of every outgoing message bubble, and at the bottom-left of incoming bubbles. On hover/focus, a tooltip reads "End-to-end encrypted". This makes encryption a continuous, ambient presence in the conversation rather than a one-time banner claim.
**Implementation note**: Icon only; no extra text. `aria-hidden="true"` on the icon, tooltip via `title` attribute.

### PF-02: Animated "Secure Connection" Indicator on Room Entry

**Component**: `RoomPage` header
When `isConnected` transitions from `false` to `true`, a brief animation plays: the status pill expands from its center, the colour transitions from amber to green, and a small shield icon fades in alongside the label "Encrypted connection established". After 3 seconds, it collapses back to compact pill form. This one-time animation rewards the user for successfully establishing an encrypted peer session.
**Implementation note**: Use a CSS transition class swap triggered by the `isConnected` boolean. No new JS animation library.

### PF-03: Storage Mode Visual Cadence

**Component**: `ChatPanel` / `RoomPage` header
The storage mode pill uses distinct iconography and colour:
- **Ephemeral**: 🔥 flame SVG icon, `text-orange-400`, tooltip "RAM only — clears on refresh".
- **Temporary**: ⏱ clock SVG icon, `text-blue-400`, tooltip "Auto-deleted after 24 hours".

When the mode changes via `StorageModeToggle`, the pill briefly scales up and fades through a pulse animation (`scale-110 → scale-100 opacity-50 → opacity-100`) to draw the user's eye to the change — ensuring they are never accidentally in the wrong mode.

### PF-04: "Link Copied Securely" Toast with Lock Animation

**Component**: `HomePage`, invite URL copy button
After the clipboard write succeeds, a toast notification (`position: fixed, bottom-4, right-4`) slides in from the bottom-right:
```
🔒  Link copied securely
    The key is embedded in the URL fragment — it never leaves your device.
```
Toast auto-dismisses after 2.5 seconds with a fade-out. The copy button itself animates a checkmark swap (icon morphs `CopyIcon → CheckIcon` for the same 2 seconds). This micro-sequence reinforces that the link is a cryptographic artefact.

### PF-05: Session End Destruction Ritual

**New UI flow** (no route/API changes)
An "End Session" button appears in the `RoomPage` header (icon: power or door-exit SVG). On click, a confirmation modal renders:

> **End this session?**
> All messages in this room will be permanently erased from this device. This cannot be undone.
>
> [Cancel]  [End Session ●]

The "End Session" button in the modal:
1. Uses `bg-red-600` destructive styling.
2. Requires a 300ms hold delay before triggering (a `progress-fill` animation on the button border communicates the hold).
3. On confirm: displays a full-bleed overlay ("Session ended. All messages destroyed.") for 1.5 seconds with a shield-with-strikethrough icon, then navigates to `/`.

### PF-06: Countdown Pulse for Ephemeral Messages (deferred to P2)

**Component**: `MessageItem`
In Ephemeral mode, add a `text-gray-600 text-[10px]` ephemeral label below the timestamp: "Clears on refresh". In Temporary mode, show a relative time ("~23h remaining") derived from `message.expiresAt`. This is P2 as it requires client-side clock logic but zero backend changes.

### PF-07: Peer Joined Announcement

**Component**: `ChatPanel`, message list
When a new participant joins (`participants` array changes from length 0 to 1+), inject a non-selectable system announcement between messages:
```
─── [alias] joined · end-to-end encrypted session started ───
```
Styled: `text-xs text-gray-500 text-center`, separator lines, no bubble. This formally marks the moment the encrypted session began, reinforcing the security narrative.

---

## 7. Design Constraints

### 7.1 Component Interface Preservation

All existing React component props, hook signatures, and service APIs must remain unchanged. Specifically:
- `ChatPanel` props: `{ roomId: string; onSendMessage: (text: string) => Promise<void> }` — unchanged.
- `MessageItem` props: `{ message: Message }` — unchanged.
- `ParticipantList` props: `{ participants: Participant[] }` — unchanged.
- `StorageModeToggle` props: `{ mode: StorageMode; onChange: (mode: StorageMode) => void }` — unchanged.
- `CallPanel` props: `{ localStream, remoteStream, callState }` — unchanged.
- `IncomingCallModal` props: `{ onAccept, onDecline }` — **exception**: may extend with optional `peerAlias?: string` and `callType?: 'voice' | 'video'` (optional props are additive, not breaking).
- All `hooks/`, `services/`, and `store/` files are **read-only** for this feature.
- No new backend routes, SignalR hubs, or server-side models.

### 7.2 Styling Technology

- **Tailwind CSS only**. No CSS-in-JS libraries (e.g., styled-components, emotion), no inline `style={{ }}` objects except for dynamic values not expressible as Tailwind utilities (e.g., calculated `--countdown-progress`).
- New Tailwind utilities (keyframes, custom colours) must be added to `tailwind.config.cjs` — not to inline `style` attributes.
- Glassmorphism: use `backdrop-blur-md`, `bg-white/5`, `border border-white/10` patterns.
- New keyframes (e.g., `fade-up`, `breath`, `slide-in`) must be declared in `tailwind.config.cjs` under `theme.extend.keyframes` and `theme.extend.animation`.

### 7.3 Responsive Breakpoints

| Breakpoint | Target Viewport |
|---|---|
| Default (mobile-first) | 320px+ |
| `sm` | 640px+ |
| `md` | 768px+ |
| `lg` | 1024px+ |
| `xl` | 1280px+ |
| `2xl` | 1440px+ |

The layout must be tested and verified at 320px, 375px, 768px, 1024px, and 1440px. No horizontal overflow at any breakpoint.

### 7.4 Aesthetic Direction: Premium Minimalist Glassmorphism

The redesign targets a Premium Minimalist aesthetic:

- **Depth**: Surfaces use layered semi-transparent backgrounds with `backdrop-blur`. Cards sit above the background with `shadow-xl` or `ring-1 ring-white/5`.
- **Restraint**: Glassmorphism is applied to cards, modals, and floating panels — not to every element. The majority of the UI remains flat dark.
- **Motion**: Animations are purposeful and brief (100–300ms). No looping decorative animations except the waiting-state breathing ring.
- **Colour discipline**: The accent colour (`#58a6ff`) is used sparingly. Privacy indicators may use a secondary `emerald-400`/`green-400` tint for established/secure states.
- **No gradients on text** unless specifically used for the brand headline.

### 7.5 New Component Files Allowed

The Engineer may create new sub-components (e.g., `EmptyChat.tsx`, `StatusPill.tsx`, `CallTimer.tsx`, `SessionEndModal.tsx`, `Toast.tsx`) as long as they are consumed only by existing components and do not alter exported prop interfaces.

---

## 8. Definition of Done

The following are observable, binary criteria the Auditor must verify before the feature is considered complete:

| # | Criterion | Verification Method |
|---|---|---|
| DoD-01 | All 20 user stories have at least one corresponding Acceptance Criterion that resolves to PASS | Requirements traceability review |
| DoD-02 | No TypeScript compiler errors (`tsc --noEmit` exits 0) | CI / terminal |
| DoD-03 | No ESLint errors in modified files | CI / `eslint src/` |
| DoD-04 | Axe DevTools automated scan reports 0 critical or serious violations on `HomePage` and `RoomPage` | Manual QA with axe browser extension |
| DoD-05 | All text elements achieve ≥ 4.5:1 contrast (AA) on dark background as verified by WebAIM Contrast Checker | Manual QA |
| DoD-06 | Page renders without console errors or warnings in Chrome DevTools | Manual QA |
| DoD-07 | All animations are suppressed under `prefers-reduced-motion: reduce` (verified via Chrome DevTools / Emulate CSS media feature) | Manual QA |
| DoD-08 | `ChatPanel` is fully functional at 320px width (no overflow, input reachable, messages readable) | Manual QA with Chrome DevTools device emulation |
| DoD-09 | `CallPanel` stacks/overlays correctly on 375px viewport | Manual QA with Chrome DevTools device emulation |
| DoD-10 | Session End flow (button → confirmation modal → closure overlay → navigate to `/`) executes end-to-end without errors | Manual QA walkthrough |
| DoD-11 | All existing component prop interfaces are unchanged (no breaking changes to `ChatPanel`, `MessageItem`, `ParticipantList`, `StorageModeToggle`, `CallPanel`, `IncomingCallModal`) | TypeScript interface diff review |
| DoD-12 | No new `npm` packages added to `package.json` | `git diff package.json` |
| DoD-13 | `implementation-notes.md` documents every new sub-component added and explains all Tailwind config additions | Document review |
| DoD-14 | `verification-results.md` includes a completed requirements traceability matrix mapping each user story to a pass/fail result | Document review |
| DoD-15 | Visual regression: Screenshots of `HomePage` and `RoomPage` (connected + disconnected + active-call states) captured and attached to `verification-results.md` | Document review |

---

## 9. Priority Matrix

### P0 — Must Have (Release Blocking)

These stories represent the minimum bar for the redesign to be considered valuable. Without them, the premium aesthetic does not hold.

| ID | Story | Rationale |
|---|---|---|
| US-01 | Landing page communicates trust via premium visual design | First impression is everything; flat prototype-look breaks trust |
| US-02 | Animated visual feedback during room creation | Prevents user drop-off during server latency |
| US-06 | Designed waiting state with illustration + animation | Replaces the most sparse, anxiety-inducing screen |
| US-07 | Animated breathing ring for connection status | Core ambient feedback for the waiting state |
| US-09 | Messages animate into view with slide-in transition | Differentiates premium feel from a static prototype |
| US-10 | Encryption indicator on message bubbles | Continuously reinforces the core value proposition |
| US-14 | Incoming call modal shows peer alias and call type | Minimum viable call UX hygiene |
| US-17 | Session end confirmation dialog | Privacy promise must be made explicit; destructive action without confirm is unsafe UX |
| US-19 | Full keyboard navigation with visible focus rings | WCAG AA accessibility floor — non-negotiable |

### P1 — Should Have (High Value)

These stories significantly enhance the experience but the redesign can ship at reduced value without them.

| ID | Story | Rationale |
|---|---|---|
| US-03 | Feature badges with icons and hover animation | Elevates landing but not critical path |
| US-04 | Invite link panel as styled cryptographic artefact | Reinforces the security narrative meaningfully |
| US-05 | "Link copied securely" micro-toast | Closure for the copy action |
| US-08 | Replace disabled textarea with waiting card | Removes false broken-state signal |
| US-11 | Storage mode promoted to header pill with icon | Critical for discoverability but not P0 |
| US-12 | Full mobile support at 320px | High user value but currently partially working |
| US-13 | Timestamps anchored elegantly to bubbles | Visual polish |
| US-15 | Call duration timer | Standard call UI expectation |
| US-16 | Floating mute/camera controls on call video | Quality of life for active calls |
| US-18 | Post-session closure screen confirming data destruction | Completes the privacy ritual |
| US-20 | `prefers-reduced-motion` respect | Accessibility requirement for A11y AA |

### P2 — Nice to Have (Polish)

These stories add polish and delight but do not affect core functional integrity of the redesign.

| ID | Story | Rationale |
|---|---|---|
| PF-06 | Ephemeral/Temporary message countdown labels | Helpful but requires clock polling logic |
| PF-07 | "Peer joined" system announcement in chat | Contextual reinforcement; low risk |
| US-13 | Timestamp micro-layout refinement | Purely aesthetic |

---

## Appendix: Component × Story Mapping

| Component | Stories | Friction Points Addressed |
|---|---|---|
| `HomePage` | US-01, US-02, US-03, US-04, US-05 | FP-01, FP-02, FP-03 |
| `RoomPage` | US-06, US-07, US-17, US-18, PF-02, PF-05 | FP-04 |
| `ChatPanel` | US-06, US-08, US-11, PF-07 | FP-05, FP-06 |
| `MessageItem` | US-09, US-10, US-13, PF-01 | FP-07 |
| `ParticipantList` | US-19 | FP-08 |
| `StorageModeToggle` | US-11, PF-03 | FP-06 |
| `IncomingCallModal` | US-14 | FP-09 |
| `CallPanel` | US-15, US-16 | FP-10 |
| New: `SessionEndModal` | US-17, US-18, PF-05 | — |
| New: `Toast` | US-05, PF-04 | — |
| New: `EmptyChat` | US-06 | FP-05 |
| New: `StatusPill` | US-07 | FP-04 |
| New: `CallTimer` | US-15 | FP-10 |
