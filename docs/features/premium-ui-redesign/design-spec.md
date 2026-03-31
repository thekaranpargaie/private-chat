# Design Specification: Premium UI Redesign

**Feature**: `premium-ui-redesign`
**Sub-Agent**: Architect
**Status**: v1.0 — Ready for Engineering
**Date**: 2026-03-31
**Target Files**: `src/client/tailwind.config.cjs`, `src/client/src/index.css`, all `src/client/src/components/*.tsx`, new sub-components

---

## Table of Contents

1. [Color Palette — Complete Token System](#1-color-palette--complete-token-system)
2. [Typography System](#2-typography-system)
3. [Animation & Transition Keyframes](#3-animation--transition-keyframes)
4. [Component Design Specifications](#4-component-design-specifications)
   - [4a. `tailwind.config.cjs` — Full Updated Config](#4a-tailwindconfigcjs--full-updated-config)
   - [4b. `index.css` — Full Updated CSS](#4b-indexcss--full-updated-css)
   - [4c. `HomePage.tsx`](#4c-homepagetsx)
   - [4d. `RoomPage.tsx`](#4d-roompagetsx)
   - [4e. `ChatPanel.tsx`](#4e-chatpaneltsx)
   - [4f. `MessageItem.tsx`](#4f-messageitemtsx)
   - [4g. `ParticipantList.tsx`](#4g-participantlisttsx)
   - [4h. `StorageModeToggle.tsx`](#4h-storagemodetoggltetsx)
   - [4i. `CallPanel.tsx`](#4i-callpaneltsx)
   - [4j. `IncomingCallModal.tsx`](#4j-incomingcallmodaltsx)
   - [4k. NEW `EmptyChat.tsx`](#4k-new-emptychattsx)
   - [4l. NEW `StatusPill.tsx`](#4l-new-statuspilltsx)
   - [4m. NEW `Toast.tsx`](#4m-new-toasttsx)
   - [4n. NEW `CallTimer.tsx`](#4n-new-calltimertsx)
   - [4o. NEW `SessionEndModal.tsx`](#4o-new-sessionendmodaltsx)
5. [Responsive Breakpoint Strategy](#5-responsive-breakpoint-strategy)
6. [Glassmorphism Implementation Pattern](#6-glassmorphism-implementation-pattern)
7. [Mermaid Component Interaction Diagram](#7-mermaid-component-interaction-diagram)
8. [Migration Notes for Engineer](#8-migration-notes-for-engineer)

---

## 1. Color Palette — Complete Token System

### 1.1 Design Rationale

Dark mode only. No light mode variant required. All surfaces are derived from a single deep-slate hue family, producing depth through luminance steps rather than hue shifts. The brand palette shifts from the old azure-blue (`accent`) to an indigo-violet family (`brand`) that reads as more premium and security-aligned (indigo connotes authority; violet connotes privacy).

### 1.2 Token Definitions

#### Base Surfaces — `slate` (replaces old `surface`)

| Token | Hex | Usage |
|-------|-----|-------|
| `slate-950` | `#080c12` | Page background, deepest chrome |
| `slate-900` | `#0d1117` | Root `<body>` background |
| `slate-850` | `#111827` | Sunken panels, code blocks |
| `slate-800` | `#161d2b` | Primary card / modal surface |
| `slate-700` | `#1e2a3a` | Elevated hover state, input fill |
| `slate-600` | `#2d3a4f` | Borders, separator lines |
| `slate-500` | `#4a5568` | Muted / placeholder text backgrounds |

#### Brand Accent — `brand` (replaces old `accent`)

| Token | Hex | Usage |
|-------|-----|-------|
| `brand-300` | `#c4b5fd` | Decorative flourishes, disabled text |
| `brand-400` | `#a78bfa` | Hover state highlight, link text |
| `brand-500` | `#818cf8` | Primary interactive color (focus rings, active indicator) |
| `brand-600` | `#6366f1` | CTA button gradient end, active segment |
| `brand-700` | `#4f46e5` | CTA button gradient start, deep accent |

#### Semantic — `secure`

| Token | Hex | Usage |
|-------|-----|-------|
| `secure-400` | `#4ade80` | Online dot ring glow, badge text |
| `secure-500` | `#22c55e` | Online status dot fill, shield glow |
| `secure-600` | `#16a34a` | Accept call button background |

#### Semantic — `danger`

| Token | Hex | Usage |
|-------|-----|-------|
| `danger-400` | `#f87171` | Danger icon color, error text |
| `danger-500` | `#ef4444` | Decline button hover |
| `danger-600` | `#dc2626` | Decline button background, session end |

#### Semantic — `warning`

| Token | Hex | Usage |
|-------|-----|-------|
| `warning-400` | `#fbbf24` | Waiting pulse dot, ephemeral badge |
| `warning-500` | `#f59e0b` | Countdown label text |
| `warning-600` | `#d97706` | Expiry ring border |

### 1.3 Glassmorphism Custom Properties

These are raw CSS values — not Tailwind tokens. They are used in the `.glass` and `.glass-strong` component classes defined in `index.css`:

```
Glass bg (standard):  rgba(255, 255, 255, 0.04)
Glass bg (strong):    rgba(255, 255, 255, 0.07)
Glass border:         rgba(255, 255, 255, 0.08)
Glass border (strong): rgba(255, 255, 255, 0.12)
Glass blur:           backdrop-filter: blur(12px)
Glass blur (strong):  backdrop-filter: blur(20px)
```

---

## 2. Typography System

### 2.1 Font Stack

**Google Fonts import** (added to top of `index.css`):
```
https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,300;0,400;0,500;0,600;0,700&display=swap
```

**Tailwind `fontFamily.sans`**:
```js
['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif']
```

### 2.2 Scale — Custom `fontSize` Tokens

| Token | Size | Line Height | Usage |
|-------|------|-------------|-------|
| `text-display` | `3rem` (48px) | `1.1` | Hero headline (mobile: 2rem) |
| `text-title` | `1.875rem` (30px) | `1.2` | Section titles |
| `text-heading` | `1.25rem` (20px) | `1.4` | Card headers, modal titles |
| `text-body` | `0.9375rem` (15px) | `1.6` | Chat message text, paragraphs |
| `text-caption` | `0.8125rem` (13px) | `1.5` | Sub-labels, helper text |
| `text-micro` | `0.6875rem` (11px) | `1.4` | Timestamps, badges, pill text |

> Note: `text-display` responds to `text-title` on `< sm` via responsive prefix: `text-title sm:text-display`.

### 2.3 Font Feature Settings

Applied in `@layer base` on `body`:
```css
font-feature-settings: "cv02", "cv03", "cv04", "cv11";
```

Applied inline via `style` prop on timestamp elements:
```jsx
style={{ fontVariantNumeric: 'tabular-nums' }}
```

---

## 3. Animation & Transition Keyframes

All keyframes live in `tailwind.config.cjs` under `theme.extend.keyframes`. All animation shorthand entries live under `theme.extend.animation`.

### 3.1 Keyframe Definitions

| Name | Effect | Trigger context |
|------|--------|-----------------|
| `fadeUp` | `opacity: 0→1`, `translateY: 8px→0` | New message bubble entry |
| `fadeIn` | `opacity: 0→1` | Modal overlay, generic reveals |
| `slideInRight` | `opacity: 0→1`, `translateX: 24px→0` | Toast notifications, right panels |
| `slideInLeft` | `opacity: 0→1`, `translateX: -24px→0` | Left sidebars, drawer panels |
| `pulseSecure` | `opacity: 0.5→1→0.5`, green `drop-shadow` glow throb at 2s | Shield micro-icon, secure status dot |
| `shimmer` | `backgroundPosition: -200%→200%` (linear) | Loading skeleton elements |
| `pingSlow` | `scale: 1→2.2`, `opacity: 0.8→0` (ping, 2s cycle) | Connection indicator outer ring |
| `ringPulse` | `scale: 1→1.1→1`, `opacity: 1→0.6→1` (1.5s) | Incoming call avatar ring |

### 3.2 Animation Utility Names

| Tailwind class | Maps to | Duration | Timing |
|----------------|---------|----------|--------|
| `animate-fadeUp` | `fadeUp` | `0.25s` | `ease-out both` |
| `animate-fadeIn` | `fadeIn` | `0.2s` | `ease-out both` |
| `animate-slideInRight` | `slideInRight` | `0.3s` | `ease-out both` |
| `animate-slideInLeft` | `slideInLeft` | `0.3s` | `ease-out both` |
| `animate-pulse-secure` | `pulseSecure` | `2s` | `ease-in-out infinite` |
| `animate-shimmer` | `shimmer` | `2s` | `linear infinite` |
| `animate-ping-slow` | `pingSlow` | `2s` | `cubic-bezier(0,0,0.2,1) infinite` |
| `animate-ring-pulse` | `ringPulse` | `1.5s` | `ease-in-out infinite` |

---

## 4. Component Design Specifications

---

### 4a. `tailwind.config.cjs` — Full Updated Config

**Action**: Full file replacement.

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ── Base dark surfaces (replaces old 'surface' tokens) ──────────────
        slate: {
          950: '#080c12',
          900: '#0d1117',
          850: '#111827',
          800: '#161d2b',
          700: '#1e2a3a',
          600: '#2d3a4f',
          500: '#4a5568',
        },
        // ── Brand: indigo-violet (replaces old 'accent' tokens) ─────────────
        brand: {
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#818cf8',
          600: '#6366f1',
          700: '#4f46e5',
        },
        // ── Semantic: encryption / online ───────────────────────────────────
        secure: {
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
        },
        // ── Semantic: destructive / decline ─────────────────────────────────
        danger: {
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
        },
        // ── Semantic: expiry / warning ───────────────────────────────────────
        warning: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
      },

      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
      },

      fontSize: {
        display: ['3rem',    { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        title:   ['1.875rem', { lineHeight: '1.2', letterSpacing: '-0.015em' }],
        heading: ['1.25rem',  { lineHeight: '1.4' }],
        body:    ['0.9375rem',{ lineHeight: '1.6' }],
        caption: ['0.8125rem',{ lineHeight: '1.5' }],
        micro:   ['0.6875rem',{ lineHeight: '1.4' }],
      },

      keyframes: {
        fadeUp: {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideInRight: {
          '0%':   { opacity: '0', transform: 'translateX(24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        slideInLeft: {
          '0%':   { opacity: '0', transform: 'translateX(-24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseSecure: {
          '0%, 100%': {
            opacity: '0.5',
            filter: 'drop-shadow(0 0 2px #22c55e)',
          },
          '50%': {
            opacity: '1',
            filter: 'drop-shadow(0 0 8px #22c55e) drop-shadow(0 0 2px #4ade80)',
          },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pingSlow: {
          '0%':        { transform: 'scale(1)',   opacity: '0.8' },
          '75%, 100%': { transform: 'scale(2.2)', opacity: '0' },
        },
        ringPulse: {
          '0%, 100%': { transform: 'scale(1)',   opacity: '1' },
          '50%':      { transform: 'scale(1.1)', opacity: '0.6' },
        },
      },

      animation: {
        fadeUp:          'fadeUp 0.25s ease-out both',
        fadeIn:          'fadeIn 0.2s ease-out both',
        slideInRight:    'slideInRight 0.3s ease-out both',
        slideInLeft:     'slideInLeft 0.3s ease-out both',
        'pulse-secure':  'pulseSecure 2s ease-in-out infinite',
        shimmer:         'shimmer 2s linear infinite',
        'ping-slow':     'pingSlow 2s cubic-bezier(0, 0, 0.2, 1) infinite',
        'ring-pulse':    'ringPulse 1.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
```

---

### 4b. `index.css` — Full Updated CSS

**Action**: Full file replacement.

```css
/* ── Google Fonts: Inter ─────────────────────────────────────────────────── */
@import url('https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,300;0,400;0,500;0,600;0,700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

/* ── Base Layer ──────────────────────────────────────────────────────────── */
@layer base {
  html,
  body,
  #root {
    @apply h-full;
  }

  body {
    @apply bg-slate-900 text-gray-100 font-sans antialiased;
    font-feature-settings: "cv02", "cv03", "cv04", "cv11";
  }

  * {
    @apply box-border;
  }

  ::-webkit-scrollbar {
    @apply w-1.5;
  }

  ::-webkit-scrollbar-track {
    @apply bg-slate-850;
  }

  ::-webkit-scrollbar-thumb {
    @apply bg-slate-600 rounded-full;
  }

  ::-webkit-scrollbar-thumb:hover {
    @apply bg-slate-500;
  }
}

/* ── Components Layer ────────────────────────────────────────────────────── */
@layer components {

  /* Glassmorphism surfaces */
  .glass {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }

  .glass-strong {
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
  }

  /* ── Button System ───────────────────────────────────────────────────── */
  .btn-primary {
    @apply inline-flex items-center justify-center gap-2
      px-6 py-3 rounded-xl
      bg-gradient-to-r from-brand-700 to-brand-500
      hover:from-brand-600 hover:to-brand-400
      text-white font-semibold text-sm
      transition-all duration-200
      shadow-lg shadow-brand-700/25
      hover:shadow-xl hover:shadow-brand-600/30
      hover:-translate-y-0.5
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400
      focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900
      disabled:opacity-50 disabled:cursor-not-allowed
      disabled:hover:translate-y-0 disabled:hover:shadow-none;
  }

  .btn-danger {
    @apply inline-flex items-center justify-center gap-2
      px-4 py-2 rounded-xl
      bg-danger-600 hover:bg-danger-500 active:bg-danger-700
      text-white font-medium text-sm
      transition-all duration-150
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-400;
  }

  .btn-success {
    @apply inline-flex items-center justify-center gap-2
      px-4 py-2 rounded-xl
      bg-secure-600 hover:bg-secure-500 active:bg-secure-700
      text-white font-medium text-sm
      transition-all duration-150
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secure-400;
  }

  .btn-ghost {
    @apply p-2 rounded-lg text-slate-500 hover:text-gray-100 hover:bg-slate-700/60
      transition-all duration-150
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50;
  }

  /* ── Input System ────────────────────────────────────────────────────── */
  .input-glass {
    @apply w-full
      bg-slate-800/70 border border-slate-600/50
      text-gray-100 placeholder-slate-500
      rounded-xl px-4 py-3 text-sm
      outline-none
      focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/40
      disabled:opacity-40 disabled:cursor-not-allowed
      transition-all duration-200;
  }

  /* ── Status Indicators ───────────────────────────────────────────────── */
  .dot-online {
    @apply w-2 h-2 rounded-full bg-secure-500 flex-shrink-0;
    box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.2), 0 0 6px rgba(34, 197, 94, 0.5);
  }

  .dot-waiting {
    @apply w-2 h-2 rounded-full bg-warning-400 flex-shrink-0 animate-pulse;
  }

  /* ── Loading Skeleton ────────────────────────────────────────────────── */
  .skeleton {
    background: linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.04) 0%,
      rgba(255, 255, 255, 0.09) 50%,
      rgba(255, 255, 255, 0.04) 100%
    );
    background-size: 200% 100%;
    @apply animate-shimmer rounded-lg;
  }

  /* ── Animated Home Page Background ──────────────────────────────────── */
  .home-bg {
    background:
      radial-gradient(ellipse 80% 50% at 50% -10%, rgba(99, 102, 241, 0.15) 0%, transparent 60%),
      radial-gradient(ellipse 60% 40% at 80% 80%,  rgba(79, 70, 229, 0.08) 0%, transparent 50%),
      #0d1117;
  }

  /* ── Gradient Border Avatar Ring ─────────────────────────────────────── */
  .avatar-ring {
    background: linear-gradient(135deg, #818cf8 0%, #a78bfa 50%, #6366f1 100%);
    padding: 2px;
    border-radius: 9999px;
  }
}
```

---

### 4c. `HomePage.tsx`

**Action**: Full file replacement.

#### Layout Overview

```
<body bg=home-bg>
  <div min-h-full flex-col items-center justify-center px-4 py-12 sm:py-20>
    │
    ├── [Hero section]
    │     ├── Shield icon container  — pulse-secure animated glow ring
    │     ├── <h1> "PrivateChat"     — text-title sm:text-display font-bold
    │     └── Tagline <p>            — text-caption text-slate-400 max-w-xs text-center
    │
    ├── [Feature badges row]          — flex-wrap justify-center gap-3 mb-10
    │     └── 4× pill cards           — glass rounded-full px-4 py-2 flex items-center gap-2
    │           icon (16px lucide) + label
    │
    ├── [CTA Button]                  — btn-primary text-base px-8 py-3.5 min-w-[200px]
    │     loading state: spinner + "Creating…" label
    │
    ├── [Invite URL card]             — glass rounded-2xl p-5 w-full max-w-lg mt-6
    │     "Share securely" label
    │     lock icon prefix + input (monospace, read-only)
    │     Copy button → triggers Toast
    │     Warning note (amber, small)
    │
    └── [Footer]                      — text-micro text-slate-600 mt-16
```

#### Hero Section — Exact Tailwind Classes

```
Outer wrapper:
  "min-h-full flex flex-col items-center justify-center px-4 py-12 sm:py-20 home-bg"

Shield icon outer glow wrapper (pulse-secure):
  "relative mb-6"

Shield icon ring (animated):
  "absolute inset-0 rounded-2xl bg-brand-500/20 animate-ping-slow"

Shield icon container:
  "relative inline-flex items-center justify-center w-16 h-16 rounded-2xl
   bg-gradient-to-br from-brand-700/30 to-brand-500/20
   border border-brand-500/30
   shadow-lg shadow-brand-700/20"

Shield icon svg:
  "w-8 h-8 text-brand-400 animate-pulse-secure"

Hero h1:
  "mt-4 text-title sm:text-display font-bold tracking-tight text-white text-center"

Tagline p:
  "mt-3 text-caption text-slate-400 max-w-xs text-center leading-relaxed"
```

#### Feature Badges — Exact Tailwind Classes

Each badge is a `<div>` (or `<span>`) container, rendered with a stagger animation delay (`animation-delay` via `style` prop):

```
Badge container (per item, stagger 0, 75ms, 150ms, 225ms):
  "flex items-center gap-2 px-4 py-2 rounded-full glass
   text-caption text-slate-300 font-medium
   hover:border-brand-500/30 hover:text-brand-300
   transition-all duration-200 animate-fadeIn"

Badge icon:
  "w-4 h-4 text-brand-400 flex-shrink-0"

Badge label:
  "text-caption font-medium"
```

Badge data array (import icons from `lucide-react`):
```tsx
const FEATURES = [
  { label: 'No sign-up',       icon: UserX,    delay: '0ms' },
  { label: 'E2E Encrypted',    icon: Lock,     delay: '75ms' },
  { label: 'Peer-to-Peer',     icon: Zap,      delay: '150ms' },
  { label: 'Self-Destructing', icon: Trash2,   delay: '225ms' },
] as const;
```

#### CTA Button — States

```
Idle:
  <button className="btn-primary text-base px-8 py-3.5 min-w-[200px]">
    Create Private Room
  </button>

Loading (disabled):
  <button className="btn-primary text-base px-8 py-3.5 min-w-[200px]" disabled>
    <svg className="w-4 h-4 animate-spin" .../>   {/* inline spinner */}
    Creating room…
  </button>
```

Inline spinner SVG pattern:
```tsx
<svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
  <path
    className="opacity-75"
    fill="currentColor"
    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
  />
</svg>
```

#### Invite URL Card — Exact Tailwind Classes

```
Card container:
  "mt-6 w-full max-w-lg glass rounded-2xl p-5 space-y-4 animate-fadeIn"

Card header text:
  "text-caption text-slate-400 font-medium"

Input row:
  "flex items-center gap-2"

Lock icon prefix container:
  "flex-shrink-0 w-9 h-9 rounded-lg bg-slate-700/60 flex items-center justify-center"

Lock icon:
  "w-4 h-4 text-brand-400"

URL input:
  "flex-1 bg-slate-850/80 border border-slate-600/50 text-slate-300
   text-micro font-mono rounded-lg px-3 py-2.5 outline-none truncate
   focus:ring-1 focus:ring-brand-500/40 transition-colors"

Copy button (idle):
  "flex-shrink-0 px-3 py-2 rounded-lg bg-brand-600 hover:bg-brand-500
   text-white text-caption font-medium transition-all duration-150
   flex items-center gap-1.5"

Copy button (copied — 2.5s):
  "flex-shrink-0 px-3 py-2 rounded-lg bg-secure-600
   text-white text-caption font-medium transition-all duration-150
   flex items-center gap-1.5"

Copy button icons:
  idle:   <Copy className="w-3.5 h-3.5" />
  copied: <Check className="w-3.5 h-3.5" />

Warning note:
  "flex items-start gap-2 text-micro text-warning-400/80"

Warning icon:
  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-warning-500" />
```

**Toast trigger**: When copy succeeds, call a `showToast("Link copied securely", "success")` handler. The Toast component renders at the app level (see §4m).

#### Footer

```
"mt-16 text-micro text-slate-600 text-center max-w-xs"
```

---

### 4d. `RoomPage.tsx`

**Action**: Full file replacement.

#### Layout Overview

```
<div "h-full flex flex-col bg-slate-950">
  │
  ├── <header glass>                  — RoomPage header bar
  │     left:  RoomID badge + StatusPill (new sub-component)
  │     right: ParticipantList + call buttons + [Session End button]
  │
  └── <main "flex-1 flex overflow-hidden">
        ├── ChatPanel (flex-1)
        └── CallPanel (conditional, w-80 sm:w-96)

  [IncomingCallModal — fixed overlay, z-50]
```

#### Header — Exact Tailwind Classes

```
<header className="flex items-center justify-between px-4 py-3 glass border-b-0 border-slate-600/30 flex-shrink-0 z-10">
```

Left cluster:
```
"flex items-center gap-3"

Room ID badge:
  "hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md
   bg-slate-800/80 border border-slate-600/30
   text-micro text-slate-400 font-mono"
  
  Hash icon: <Hash className="w-3 h-3 text-slate-500" />
  ID text: roomId truncated to 8 chars + "…"

StatusPill component: <StatusPill connected={isConnected} peerAlias={...} />
```

Right cluster:
```
"flex items-center gap-1.5"

Call buttons (see §4d sub below)

Session End button:
  <button
    onClick={() => setShowSessionEnd(true)}
    title="End session"
    className="btn-ghost ml-1"
  >
    <LogOut className="w-4 h-4 text-danger-400" />
  </button>
```

#### Call Buttons — State Variants

```
Idle + connected:
  Voice call:
    "btn-ghost" + <Phone className="w-4 h-4" />
  Video call:
    "btn-ghost" + <Video className="w-4 h-4" />

Active call:
  End button:
    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg
     bg-danger-600 hover:bg-danger-500
     text-white text-caption font-medium
     transition-colors"
    + <PhoneOff className="w-3.5 h-3.5" />
    + "End Call"
```

#### SessionEndModal trigger

`RoomPage` manages local state `showSessionEnd: boolean`. When true, renders `<SessionEndModal onConfirm={handleLeave} onCancel={() => setShowSessionEnd(false)} />`.

`handleLeave` must call `clearRoom()` from `useChatStore` then `navigate('/')`.

---

### 4e. `ChatPanel.tsx`

**Action**: Full file replacement.

#### Layout Overview

```
<div "flex-1 flex flex-col h-full min-w-0 bg-slate-950/50">
  │
  ├── Storage mode banner             — compact top strip (not bottom toggle)
  │
  ├── Message list area               — "flex-1 overflow-y-auto px-3 py-4 space-y-1"
  │     empty state → <EmptyChat>
  │     populated → {messages.map(<MessageItem>)} with animate-fadeUp
  │
  └── Input area                      — glass border-t
        ├── character counter         — top-right of textarea (absolute)
        ├── textarea                  — input-glass resize-none
        └── send button               — btn-primary (compact, icon only)
```

#### Storage Mode Banner — Exact Tailwind Classes

```
Banner container:
  "flex items-center justify-between px-4 py-1.5 flex-shrink-0
   bg-slate-850/60 border-b border-slate-600/30"

Left cluster (mode info):
  storageMode === StorageMode.Ephemeral:
    icon:  <Zap className="w-3.5 h-3.5 text-warning-400 animate-pulse-secure" />
    text:  "Ephemeral — RAM only"
    class: "flex items-center gap-1.5 text-micro text-warning-400/80 font-medium"

  storageMode === StorageMode.Temporary:
    icon:  <Database className="w-3.5 h-3.5 text-brand-400" />
    text:  "Temporary — 24h storage"
    class: "flex items-center gap-1.5 text-micro text-brand-400/80 font-medium"

Right cluster:
  <StorageModeToggle mode={storageMode} onChange={setStorageMode} />
```

#### Message List Area

```
Container:
  "flex-1 overflow-y-auto px-3 py-4 space-y-1 scroll-smooth"

Per message wrapper (adds stagger):
  "animate-fadeUp"
  style={{ animationDelay: `${Math.min(index * 20, 200)}ms` }}
  (Only apply delay for initial render; for new messages no delay needed)
```

#### Input Area — Exact Tailwind Classes

```
Input area wrapper:
  "flex-shrink-0 px-3 py-3 glass border-t-0 border-slate-600/20
   border border-transparent border-t border-slate-600/30"

Inner flex row:
  "flex items-end gap-2"

Textarea wrapper (relative for character counter):
  "relative flex-1"

Textarea:
  "input-glass resize-none !py-2.5 !rounded-xl leading-relaxed
   max-h-32 overflow-y-auto"
  rows={1}
  style={{ fieldSizing: 'content' }} // CSS auto-grow where supported

Character counter:
  "absolute bottom-2 right-3 text-micro pointer-events-none select-none"
  color: input.length > 450 ? "text-warning-400" : "text-slate-600"
  text: `${input.length}/500`

Send button (idle + has text):
  "flex-shrink-0 w-10 h-10 rounded-xl
   bg-gradient-to-br from-brand-600 to-brand-500
   hover:from-brand-500 hover:to-brand-400
   text-white flex items-center justify-center
   transition-all duration-200 shadow-md shadow-brand-700/30
   hover:shadow-lg hover:-translate-y-0.5
   disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"

Send icon:
  <Send className="w-4 h-4" /> (lucide-react)
```

---

### 4f. `MessageItem.tsx`

**Action**: Full file replacement.

#### Layout Overview

```
<div "flex flex-col animate-fadeUp" [isMine → items-end | items-start]>
  │
  ├── Sender row (micro text above bubble)
  │     alias + time
  │
  └── Bubble wrapper (relative — for shield icon + timestamp)
        ├── Bubble text
        ├── Shield micro-icon (absolute bottom-right-1 of bubble)
        └── Timestamp (absolute, fades on bubble hover)
```

#### My Messages — Exact Tailwind Classes

```
Bubble:
  "relative max-w-[75%] sm:max-w-[60%]
   px-4 py-2.5 rounded-2xl rounded-tr-sm
   bg-gradient-to-br from-brand-600 to-brand-700
   text-white text-body break-words
   shadow-md shadow-brand-800/30
   group"

Sender row (isMine):
  "flex items-center justify-end gap-1.5 mb-1 px-1"
  alias:  "text-micro text-slate-500 font-medium"
  bullet: "text-slate-600"
  time:   "text-micro text-slate-600" (style={{ fontVariantNumeric: 'tabular-nums' }})
```

#### Peer Messages — Exact Tailwind Classes

```
Bubble:
  "relative max-w-[75%] sm:max-w-[60%]
   px-4 py-2.5 rounded-2xl rounded-tl-sm
   glass text-gray-100 text-body break-words
   group"

Sender row (not isMine):
  "flex items-center gap-1.5 mb-1 px-1"
  (same text micro classes, left-aligned)
```

#### Shield Micro-Icon (PF-01)

```
Position:
  "absolute -bottom-1 -right-1
   w-4 h-4 flex items-center justify-center
   rounded-full bg-slate-800/90 border border-slate-600/40
   animate-pulse-secure"

Icon:
  <ShieldCheck className="w-2.5 h-2.5 text-secure-500" />
  (ShieldCheck from lucide-react)
```

#### Timestamp (hover-reveal)

Move timestamp inside `group` bubble, reveal on hover:

```
"absolute -bottom-5 right-0
 text-micro text-slate-600
 opacity-0 group-hover:opacity-100
 transition-opacity duration-150
 pointer-events-none select-none whitespace-nowrap"
style={{ fontVariantNumeric: 'tabular-nums' }}
```

> The parent `<div className="flex flex-col ... mb-5">` (add `mb-5` when connected, `mb-2` otherwise) creates space for hover timestamp without layout shift.

---

### 4g. `ParticipantList.tsx`

**Action**: Full file replacement.

#### Layout Overview

```
<div "flex items-center">
  │
  ├── Avatar stack (overlapping)       — negative margin stacking
  │     each avatar wrapped in avatar-ring gradient-border container
  │     online dot: bottom-right absolute
  │
  ├── Overflow count pill              — "+N" if > 4
  │
  └── Empty state                      — hidden (show nothing if 0 peers; StatusPill handles this)
```

#### Per-Avatar — Exact Tailwind Classes

```
Stack item wrapper (each):
  class: "-ml-2 first:ml-0 relative z-[{index}]"

avatar-ring outer:
  "avatar-ring w-7 h-7 shadow-md shadow-slate-950/50"

Avatar inner circle:
  "w-full h-full rounded-full bg-gradient-to-br from-brand-700 to-brand-500
   flex items-center justify-center text-micro font-semibold text-white"

Online pulse dot:
  "absolute -bottom-0.5 -right-0.5
   w-2 h-2 rounded-full bg-secure-500 border border-slate-900"
  + "relative" wrapper with ping:
    <span className="absolute inset-0 rounded-full bg-secure-400 animate-ping-slow" />

Avatar initials: p.alias.slice(0, 2).toUpperCase()
```

#### Overflow Count

```
"+N" count pill:
  "-ml-2 flex items-center justify-center
   w-7 h-7 rounded-full
   glass border border-slate-600/40
   text-micro text-slate-400 font-medium"
```

#### Empty State

When `participants.length === 0`: render nothing. The `StatusPill` in the header communicates waiting state.

---

### 4h. `StorageModeToggle.tsx`

**Action**: Full file replacement.

#### Layout Overview

Segmented pill control with two labeled segments:

```
<div "relative flex items-center glass rounded-full p-0.5 gap-0">
  │
  ├── Segment A: Ephemeral            — icon (Zap) + "Ephemeral"
  └── Segment B: Temporary            — icon (Database) + "Temporary"
```

#### Exact Tailwind Classes

```
Outer pill:
  "relative inline-flex items-center glass rounded-full p-0.5"
  (glass gives bg + border + blur)

Active segment:
  "flex items-center gap-1.5 px-3 py-1.5 rounded-full
   bg-gradient-to-r from-brand-700 to-brand-600
   text-white text-micro font-semibold
   transition-all duration-200 shadow-sm shadow-brand-700/40"

Inactive segment:
  "flex items-center gap-1.5 px-3 py-1.5 rounded-full
   text-slate-500 hover:text-slate-300
   text-micro font-medium
   cursor-pointer transition-all duration-200"

Segment icons (16px each):
  Ephemeral: <Zap className="w-3.5 h-3.5" />
  Temporary: <Database className="w-3.5 h-3.5" />
```

#### Interaction

Each segment is a `<button>` that calls `onChange(StorageMode.X)`. No wrapper toggle button needed. Keyboard accessible; both buttons are focusable.

---

### 4i. `CallPanel.tsx`

**Action**: Full file replacement.

#### Layout Overview

```
<div "flex flex-col bg-slate-950/95 border-l border-slate-600/30
      w-full sm:w-80 md:w-96 flex-shrink-0 animate-slideInRight">
  │
  ├── Header bar                  — "Call active" or "Connecting…" + CallTimer
  │
  ├── Remote video area           — flex-1, dark bg, centered
  │     no remote stream: centered avatar glyph + alias
  │     remote stream: video element w-full h-full object-cover
  │
  ├── Local video PiP             — absolute bottom-3 right-3 w-24 h-18
  │
  └── Controls bar                — 3 buttons: Mute, Camera, HangUp
```

#### Header Bar — Exact Tailwind Classes

```
"flex items-center justify-between px-4 py-3 glass border-b-0 border-slate-600/30 flex-shrink-0"

Left:
  "flex items-center gap-2"
  Status dot:
    callState === CallState.Active
      ? <span className="dot-online" />
      : <span className="w-2 h-2 rounded-full bg-warning-400 animate-ping-slow" />
  
  Status text:
    "text-caption font-medium text-slate-300"
    "Call active" | "Connecting…"

Right:
  <CallTimer active={callState === CallState.Active} />
```

#### Remote Video / No-Stream State

```
Container:
  "flex-1 bg-slate-950 relative flex items-center justify-center overflow-hidden"

No remote stream placeholder:
  "flex flex-col items-center gap-3 text-slate-600"
  <User className="w-12 h-12 opacity-40" />
  <span className="text-caption">Waiting for peer's video…</span>

Video element:
  "w-full h-full object-cover"

Local PiP:
  "absolute bottom-3 right-3 w-24 overflow-hidden
   rounded-xl border border-slate-600/50 shadow-lg bg-slate-900"
  aspect-ratio: 4/3 (add Tailwind's aspect-[4/3])
```

#### Controls Bar — Exact Tailwind Classes

```
Bar:
  "flex items-center justify-center gap-4 px-4 py-4
   glass border-t-0 border-slate-600/30 flex-shrink-0"

Mute button (toggle):
  muted:
    "w-12 h-12 rounded-full bg-slate-700 hover:bg-slate-600
     flex items-center justify-center
     text-white transition-all duration-150"
    icon: <MicOff className="w-5 h-5" />
  
  unmuted:
    "w-12 h-12 rounded-full glass hover:bg-slate-700/60
     flex items-center justify-center
     text-slate-300 hover:text-white transition-all duration-150"
    icon: <Mic className="w-5 h-5" />

Camera button (same pattern):
  off:   <VideoOff className="w-5 h-5" />, bg-slate-700
  on:    <Video className="w-5 h-5" />, glass

Hang up button:
  "w-14 h-14 rounded-full bg-danger-600 hover:bg-danger-500
   flex items-center justify-center
   text-white shadow-lg shadow-danger-800/40
   hover:shadow-danger-700/50
   hover:-translate-y-0.5
   transition-all duration-150"
  icon: <PhoneOff className="w-5 h-5" />
```

CallPanel manages local `isMuted: boolean` and `isCameraOff: boolean` state. Toggling mute/camera calls `localStream.getAudioTracks()[0].enabled = !isMuted` and `localStream.getVideoTracks()[0].enabled = !isCameraOff` respectively. **No props change** — this is UI-only local state.

---

### 4j. `IncomingCallModal.tsx`

**Action**: Full file replacement.

#### Layout Overview

```
<div "fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
  <div "glass-strong rounded-2xl p-6 w-80 max-w-[90vw] text-center space-y-5 animate-fadeUp">
    │
    ├── Ring animation wrapper        — relative, w-20 h-20 mx-auto
    │     outer ping ring             — animate-ring-pulse
    │     inner avatar circle         — gradient bg
    │     phone icon                  — centered
    │
    ├── Title + peer alias            — heading + caption
    │
    └── Button row                    — flex gap-3
          Decline (btn-danger)
          Accept (btn-success)
```

#### Peer Alias Display

`IncomingCallModal` does **not** receive peer alias as a prop (interface preserved). Instead, import `useChatStore` inside the component:

```tsx
const { participants } = useChatStore();
const peerAlias = participants[0]?.alias ?? 'Your peer';
```

#### Exact Tailwind Classes

```
Backdrop:
  "fixed inset-0 bg-slate-950/80 backdrop-blur-sm
   flex items-center justify-center z-50 animate-fadeIn"

Card:
  "glass-strong rounded-2xl p-6 w-80 max-w-[90vw]
   text-center space-y-5 animate-fadeUp"

Ring outer (animation):
  "relative w-20 h-20 mx-auto flex items-center justify-center"

Ping overlay:
  "absolute inset-0 rounded-full border-2 border-secure-400/50 animate-ring-pulse"

Ping overlay 2 (delay 0.75s):
  "absolute inset-0 rounded-full border border-secure-500/30 animate-ring-pulse"
  style={{ animationDelay: '0.75s' }}

Avatar circle:
  "w-16 h-16 rounded-full
   bg-gradient-to-br from-brand-600 to-brand-700
   flex items-center justify-center
   shadow-lg shadow-brand-800/50"

Phone icon:
  <Phone className="w-7 h-7 text-white" />

Title:
  "text-heading font-semibold text-white"
  text: "Incoming Call"

Peer alias sub-text:
  "text-caption text-slate-400"
  text: peerAlias

Button row:
  "flex gap-3 pt-1"

Decline button:
  "flex-1 btn-danger justify-center py-2.5"
  icon: <PhoneOff className="w-4 h-4" />
  label: "Decline"

Accept button:
  "flex-1 btn-success justify-center py-2.5"
  icon: <Phone className="w-4 h-4" />
  label: "Accept"
```

---

### 4k. NEW `EmptyChat.tsx`

**File**: `src/client/src/components/EmptyChat.tsx`

**Props interface**:
```tsx
interface EmptyChatProps {
  isConnected: boolean;
}
```

#### Complete Component

```tsx
import { Lock, ShieldCheck } from 'lucide-react';

interface EmptyChatProps {
  isConnected: boolean;
}

export default function EmptyChat({ isConnected }: EmptyChatProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12 select-none animate-fadeIn">
      {isConnected ? (
        <>
          {/* Connected, no messages yet */}
          <div className="relative mb-5">
            <div className="w-14 h-14 rounded-2xl bg-brand-700/20 border border-brand-500/20
                            flex items-center justify-center">
              <ShieldCheck className="w-7 h-7 text-brand-400 animate-pulse-secure" />
            </div>
          </div>
          <h3 className="text-heading font-semibold text-slate-200 mb-2">
            This conversation is secure
          </h3>
          <p className="text-caption text-slate-500 max-w-[220px] leading-relaxed">
            Messages are end-to-end encrypted and never leave your devices.
          </p>
          <p className="mt-4 text-caption text-brand-400/70 font-medium">
            Send a message to begin
          </p>
        </>
      ) : (
        <>
          {/* Not connected, waiting for peer */}
          <div className="relative mb-5">
            <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-600/40
                            flex items-center justify-center">
              <Lock className="w-7 h-7 text-slate-500" />
            </div>
            {/* Three animated dots */}
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-warning-400 opacity-60 animate-pulse"
                  style={{ animationDelay: `${i * 300}ms` }}
                />
              ))}
            </div>
          </div>
          <h3 className="text-heading font-semibold text-slate-300 mb-2">
            Waiting for peer
          </h3>
          <p className="text-caption text-slate-500 max-w-[220px] leading-relaxed">
            Share the room link to invite someone. The channel is ready and secure.
          </p>
        </>
      )}
    </div>
  );
}
```

---

### 4l. NEW `StatusPill.tsx`

**File**: `src/client/src/components/StatusPill.tsx`

**Props interface**:
```tsx
interface StatusPillProps {
  connected: boolean;
  peerAlias?: string;
}
```

#### Complete Component

```tsx
interface StatusPillProps {
  connected: boolean;
  peerAlias?: string;
}

export default function StatusPill({ connected, peerAlias }: StatusPillProps) {
  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full
        glass text-micro font-medium transition-all duration-500
        ${connected ? 'border-secure-500/20' : 'border-warning-400/20'}`}
    >
      {/* Status dot with ping aura */}
      <span className="relative flex items-center justify-center w-2 h-2">
        {connected ? (
          <>
            <span className="absolute inset-0 rounded-full bg-secure-400 animate-ping-slow" />
            <span className="dot-online" />
          </>
        ) : (
          <span className="dot-waiting" />
        )}
      </span>

      {/* Label */}
      <span className={connected ? 'text-secure-400' : 'text-warning-400'}>
        {connected
          ? `Secure · ${peerAlias ?? 'Peer'}`
          : 'Waiting for peer…'}
      </span>

      {/* Shield icon (only when connected) */}
      {connected && (
        <svg
          className="w-3 h-3 text-secure-500 animate-pulse-secure flex-shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0
               013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29
               9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571
               -.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
          />
        </svg>
      )}
    </div>
  );
}
```

#### Usage in `RoomPage.tsx`

```tsx
const peerAlias = participants[0]?.alias;
// ...
<StatusPill connected={isConnected} peerAlias={peerAlias} />
```

---

### 4m. NEW `Toast.tsx`

**File**: `src/client/src/components/Toast.tsx`

**Props interface**:
```tsx
interface ToastProps {
  message: string;
  type: 'success' | 'info' | 'warning';
  onDismiss: () => void;
}
```

The `Toast` component is self-dismissing after 2500ms via `useEffect`.

#### Complete Component

```tsx
import { useEffect } from 'react';
import { CheckCircle, Info, AlertTriangle } from 'lucide-react';

interface ToastProps {
  message: string;
  type: 'success' | 'info' | 'warning';
  onDismiss: () => void;
}

const ICONS = {
  success: CheckCircle,
  info:    Info,
  warning: AlertTriangle,
} as const;

const COLORS = {
  success: 'text-secure-400 border-secure-500/30',
  info:    'text-brand-400  border-brand-500/30',
  warning: 'text-warning-400 border-warning-500/30',
} as const;

export default function Toast({ message, type, onDismiss }: ToastProps) {
  useEffect(() => {
    const id = setTimeout(onDismiss, 2500);
    return () => clearTimeout(id);
  }, [onDismiss]);

  const Icon = ICONS[type];
  const colorClass = COLORS[type];

  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[100]
        flex items-center gap-2.5 px-4 py-3 rounded-xl
        glass-strong ${colorClass}
        text-caption font-medium text-gray-100
        shadow-xl animate-slideInRight`}
      role="status"
      aria-live="polite"
    >
      <Icon className={`w-4 h-4 flex-shrink-0 ${colorClass.split(' ')[0]}`} />
      {message}
    </div>
  );
}
```

#### Toast State Pattern in `HomePage.tsx`

```tsx
const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);

function showToast(message: string, type: 'success' | 'info' | 'warning') {
  setToast({ message, type });
}

// In handleCopy:
async function handleCopy() {
  if (!inviteUrl) return;
  await navigator.clipboard.writeText(inviteUrl);
  setCopied(true);
  showToast('Link copied securely', 'success');
  setTimeout(() => setCopied(false), 2000);
}

// In JSX (bottom of return, after all other elements):
{toast && (
  <Toast
    message={toast.message}
    type={toast.type}
    onDismiss={() => setToast(null)}
  />
)}
```

---

### 4n. NEW `CallTimer.tsx`

**File**: `src/client/src/components/CallTimer.tsx`

**Props interface**:
```tsx
interface CallTimerProps {
  active: boolean;
}
```

#### Complete Component

```tsx
import { useEffect, useState } from 'react';

interface CallTimerProps {
  active: boolean;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function CallTimer({ active }: CallTimerProps) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!active) {
      setSeconds(0);
      return;
    }
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [active]);

  if (!active) return null;

  return (
    <span
      className="text-micro text-slate-400 font-medium tabular-nums"
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {formatDuration(seconds)}
    </span>
  );
}
```

---

### 4o. NEW `SessionEndModal.tsx`

**File**: `src/client/src/components/SessionEndModal.tsx`

**Props interface**:
```tsx
interface SessionEndModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}
```

#### Complete Component

```tsx
import { Trash2, ShieldOff } from 'lucide-react';

interface SessionEndModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

export default function SessionEndModal({ onConfirm, onCancel }: SessionEndModalProps) {
  return (
    <div
      className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm
                 flex items-center justify-center z-50 animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-end-title"
    >
      <div className="glass-strong rounded-2xl p-6 w-sm max-w-[90vw] space-y-5 animate-fadeUp">
        {/* Icon */}
        <div className="flex items-center justify-center">
          <div className="w-14 h-14 rounded-2xl bg-danger-600/15 border border-danger-500/25
                          flex items-center justify-center">
            <Trash2 className="w-7 h-7 text-danger-400" />
          </div>
        </div>

        {/* Copy */}
        <div className="text-center space-y-2">
          <h2
            id="session-end-title"
            className="text-heading font-semibold text-white"
          >
            End this session?
          </h2>
          <p className="text-caption text-slate-400 leading-relaxed max-w-[260px] mx-auto">
            All messages, the encryption key, and the room link will be permanently destroyed.
            This cannot be undone.
          </p>
        </div>

        {/* Destruction details */}
        <div className="glass rounded-xl p-3 space-y-2">
          {[
            'Encryption key erased from memory',
            'All messages deleted locally',
            'Room link permanently invalidated',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2">
              <ShieldOff className="w-3.5 h-3.5 text-danger-400 mt-0.5 flex-shrink-0" />
              <span className="text-micro text-slate-400">{item}</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl glass
                       text-slate-300 hover:text-white
                       text-caption font-medium
                       border border-slate-600/40 hover:border-slate-500/60
                       transition-all duration-150"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 btn-danger justify-center py-2.5"
          >
            <Trash2 className="w-4 h-4" />
            End &amp; Destroy
          </button>
        </div>
      </div>
    </div>
  );
}
```

---

## 5. Responsive Breakpoint Strategy

Tailwind breakpoints in use: `sm` (640px), `md` (768px), `lg` (1024px).

| Element | `< 640px` (Mobile) | `640–1023px` (Tablet) | `1024px+` (Desktop) |
|---------|---------------------|----------------------|---------------------|
| `HomePage` hero h1 | `text-title` (30px) | `text-display` (48px) | `text-display` (48px) |
| `HomePage` feature badges | 2-column wrap | 4-column row | 4-column row |
| `HomePage` invite card | full-width | `max-w-lg` centered | `max-w-lg` centered |
| `RoomPage` header Room ID | hidden (`hidden sm:flex`) | visible | visible |
| `RoomPage` main area | `flex-col` (call stacks below) | `flex-row` | `flex-row` |
| `CallPanel` width | `w-full` (takes over when active) | `w-80` | `w-96` |
| `ParticipantList` | avatars only (no text labels) | avatars only | avatars only |
| `ChatPanel` input | same layout | same | same |
| `StorageModeToggle` | labels hidden on `< 360px`, use `hidden xs:inline` | full labels | full labels |
| `SessionEndModal` | `w-full rounded-t-2xl` (bottom sheet on mobile) | modal centered | modal centered |

### Mobile-Specific Notes

- `StorageModeToggle` on narrow screens: wrap label text in `<span className="hidden sm:inline">`. Icon alone is sufficient at very small sizes.
- `CallPanel` on mobile: When `callState !== Idle`, `CallPanel` renders as a full-screen overlay (`fixed inset-0`) rather than a side panel. Apply: `fixed inset-0 z-40 sm:relative sm:inset-auto sm:z-auto sm:w-80`.
- `SessionEndModal` on mobile: add `sm:max-w-sm` to the card and for `< sm` use bottom-sheet style:
  ```
  card additions: "sm:rounded-2xl rounded-t-2xl fixed bottom-0 sm:relative w-full sm:w-auto"
  backdrop: adds "items-end sm:items-center"
  ```

---

## 6. Glassmorphism Implementation Pattern

### Base CSS Definition (in `index.css` `@layer components`)

```css
.glass {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.glass-strong {
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}
```

### Where Each Component Uses Glass

| Component | Class used | Element |
|-----------|-----------|---------|
| `HomePage` invite URL card | `.glass` | `<div>` card container |
| `HomePage` feature badges | `.glass` | each badge pill |
| `RoomPage` header | `.glass` | `<header>` |
| `ChatPanel` input bar | `.glass` | input area wrapper |
| `ChatPanel` storage banner | none (solid bg) | banner row uses `bg-slate-850/60` |
| `MessageItem` peer bubbles | `.glass` | each peer bubble div |
| `StatusPill` | `.glass` | pill container |
| `CallPanel` header | `.glass` | header bar |
| `CallPanel` controls bar | `.glass` | controls container |
| `IncomingCallModal` backdrop | `backdrop-blur-sm` (Tailwind) | backdrop div |
| `IncomingCallModal` card | `.glass-strong` | card div |
| `SessionEndModal` backdrop | `backdrop-blur-sm` (Tailwind) | backdrop div |
| `SessionEndModal` card | `.glass-strong` | card div |
| `SessionEndModal` destruction list | `.glass` | inner details box |
| `StorageModeToggle` outer pill | `.glass` | pill container |
| `Toast` | `.glass-strong` | toast container |

### Performance Note

`backdrop-filter` is GPU-accelerated in all modern browsers. For devices that don't support it, the fallback is the opaque `background` value alone — this is acceptable degradation since the dark background is still legible.

---

## 7. Mermaid Component Interaction Diagram

```mermaid
flowchart TD
    App["App.tsx\n(Router)"]
    App --> HP["HomePage.tsx"]
    App --> RP["RoomPage.tsx"]

    HP --> Toast["Toast.tsx\n(auto-dismiss)"]

    RP --> Header["Header bar\n(inline in RoomPage)"]
    RP --> ChatPanel["ChatPanel.tsx"]
    RP --> CallPanel["CallPanel.tsx\n(conditional)"]
    RP --> ICM["IncomingCallModal.tsx\n(conditional)"]
    RP --> SEM["SessionEndModal.tsx\n(conditional, new)"]

    Header --> SPill["StatusPill.tsx\n(new)"]
    Header --> PList["ParticipantList.tsx"]

    ChatPanel --> SM["StorageModeToggle.tsx"]
    ChatPanel --> MList["Message list\n(map → MessageItem)"]
    ChatPanel --> Empty["EmptyChat.tsx\n(new)"]
    ChatPanel --> MI["MessageItem.tsx"]

    CallPanel --> CT["CallTimer.tsx\n(new)"]

    subgraph Store ["useChatStore (Zustand)"]
        direction LR
        S1["isConnected"]
        S2["participants"]
        S3["messages"]
        S4["storageMode"]
        S5["callState"]
        S6["peerId"]
    end

    RP -. reads .-> Store
    ChatPanel -. reads/writes .-> Store
    MList -. reads .-> Store
    ICM -. reads .-> Store
    SPill -. reads via props .-> S1
    SPill -. reads via props .-> S2

    subgraph Hooks
        H1["useRoom.ts"]
        H2["useCall.ts"]
    end

    RP --> H1
    RP --> H2
```

---

## 8. Migration Notes for Engineer

### 8.1 Token Mapping Table

| Old token | New token | Notes |
|-----------|-----------|-------|
| `bg-surface-900` | `bg-slate-900` | Page background |
| `bg-surface-800` | `bg-slate-800` | Card / panel background |
| `bg-surface-700` | `bg-slate-700` | Elevated / hover background |
| `bg-surface-600` | `bg-slate-600` | Borders, separator |
| `border-surface-600` | `border-slate-600` | All border utilities |
| `text-accent-500` | `text-brand-400` | Primary accent text |
| `bg-accent-500` | `bg-brand-600` | Solid accent fill (buttons) |
| `hover:bg-accent-400` | `hover:bg-brand-500` | Hover state for above |
| `focus:ring-accent-500` | `focus:ring-brand-500` | Focus rings |
| `bg-accent-500/10` | `bg-brand-600/15` | Tinted background |
| `bg-accent-500/20` | `bg-brand-600/20` | Avatar tinted bg |
| `border-accent-500/30` | `border-brand-500/30` | Tinted border |
| `text-accent-400` | `text-brand-400` | Lighter accent text |
| `accent-400` (any) | `brand-400` | All instances |

### 8.2 Files to Fully Replace

These files should be replaced in their entirety (no partial edits):

| File | Reason |
|------|--------|
| `src/client/tailwind.config.cjs` | Token system overhaul |
| `src/client/src/index.css` | Google Fonts import + new component classes |
| `src/client/src/components/HomePage.tsx` | Full redesign |
| `src/client/src/components/RoomPage.tsx` | Header restructure + new imports |
| `src/client/src/components/ChatPanel.tsx` | Storage banner + EmptyChat + input redesign |
| `src/client/src/components/MessageItem.tsx` | Bubble redesign + shield icon |
| `src/client/src/components/ParticipantList.tsx` | Avatar ring stacking |
| `src/client/src/components/StorageModeToggle.tsx` | Segmented pill redesign |
| `src/client/src/components/CallPanel.tsx` | Full redesign + CallTimer |
| `src/client/src/components/IncomingCallModal.tsx` | Peer alias + ring animation |

### 8.3 New Files to Create

| File | Status |
|------|--------|
| `src/client/src/components/EmptyChat.tsx` | New |
| `src/client/src/components/StatusPill.tsx` | New |
| `src/client/src/components/Toast.tsx` | New |
| `src/client/src/components/CallTimer.tsx` | New |
| `src/client/src/components/SessionEndModal.tsx` | New |

### 8.4 Files NOT to Touch

The following files must not be modified:

```
src/client/src/hooks/         → useCall.ts, useRoom.ts
src/client/src/services/      → all .ts files
src/client/src/store/         → useChatStore.ts
src/client/src/types/         → index.ts
src/client/src/App.tsx        → no changes needed
src/client/src/main.tsx       → no changes needed
src/server/                   → all files
```

> **Exception**: `App.tsx` may need a top-level `Toast` portal if a global toast queue is desired. The minimal approach (Toast in `HomePage` only, for PF-04) requires no `App.tsx` changes.

### 8.5 New lucide-react Icon Imports

The following icons must be imported in the listed components. `lucide-react` is already a project dependency — no `npm install` needed.

| Component | Icons needed |
|-----------|-------------|
| `HomePage.tsx` | `Lock`, `UserX`, `Zap`, `Trash2`, `Copy`, `Check`, `AlertTriangle` |
| `RoomPage.tsx` | `Hash`, `LogOut`, `Phone`, `PhoneOff`, `Video` |
| `ChatPanel.tsx` | `Send`, `Zap`, `Database` |
| `MessageItem.tsx` | `ShieldCheck` |
| `ParticipantList.tsx` | none (lucide not needed — initials only) |
| `StorageModeToggle.tsx` | `Zap`, `Database` |
| `CallPanel.tsx` | `Mic`, `MicOff`, `Video`, `VideoOff`, `PhoneOff`, `User` |
| `IncomingCallModal.tsx` | `Phone`, `PhoneOff` |
| `EmptyChat.tsx` | `Lock`, `ShieldCheck` |
| `SessionEndModal.tsx` | `Trash2`, `ShieldOff` |
| `Toast.tsx` | `CheckCircle`, `Info`, `AlertTriangle` |

### 8.6 Privacy-First Features Checklist

| ID | Feature | Implementation location |
|----|---------|------------------------|
| PF-01 | Shield micro-icon per message bubble | `MessageItem.tsx` — ShieldCheck icon, `animate-pulse-secure` |
| PF-02 | Secure connection animation on peer join | `StatusPill.tsx` — ping-slow aura on transition to connected |
| PF-03 | Storage mode cadence pulse | `ChatPanel.tsx` banner — Zap icon, `animate-pulse-secure` |
| PF-04 | "Link Copied Securely" toast | `HomePage.tsx` — Toast component on copy click |
| PF-05 | Session Destruction Ritual modal | `SessionEndModal.tsx` — triggered from RoomPage |
| PF-06 | Ephemeral countdown labels (P2 — defer) | Not yet implemented; placeholder noted in requirements |
| PF-07 | Peer-joined system announcement | Deliver as a `type: 'system'` message entry; `useChatStore` already supports this via `addMessage`. Add a call in `RoomPage` on `isConnected` transition: push a synthetic Message with `decryptedText: 'Peer joined · end-to-end encrypted'` and a special rendering branch in `MessageItem`. |

### 8.7 System Announcement for PF-07

The peer-joined system announcement (PF-07) should be triggered in `RoomPage.tsx` via a `useEffect` watching `isConnected`:

```tsx
const prevConnectedRef = useRef(false);
useEffect(() => {
  if (isConnected && !prevConnectedRef.current) {
    addMessage({
      id: `sys-${Date.now()}`,
      senderId: '__system__',
      senderAlias: 'System',
      encryptedPayload: '',
      decryptedText: '🔐 Peer joined · session is end-to-end encrypted',
      timestamp: Date.now(),
      expiresAt: 0,
    });
  }
  prevConnectedRef.current = isConnected;
}, [isConnected, addMessage]);
```

`MessageItem.tsx` renders a special system message style when `message.senderId === '__system__'`:
```
"flex justify-center my-3"
inner pill: "px-3 py-1.5 rounded-full glass text-micro text-secure-400 font-medium
             border border-secure-500/20 animate-fadeIn"
```

The `addMessage` function must be destructured from `useChatStore` in `RoomPage.tsx`.

---

*End of design-spec.md — all sections complete for Engineering handoff.*
