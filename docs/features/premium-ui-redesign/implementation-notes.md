# Implementation Notes — Premium UI Redesign

## Summary

Full visual overhaul of the client layer. Zero backend changes. All 10 existing component files and 2 config files were updated; 3 new components were created.

---

## Files Changed

### Config / Styles
| File | Change |
|------|--------|
| `src/client/tailwind.config.cjs` | Replaced entire palette; added `brand`, `secure`, `danger`, `warning` scales; removed `surface`/`accent`; added custom font sizes and 8 new keyframe/animation definitions |
| `src/client/src/index.css` | Added Inter font import; replaced `surface` tokens with `slate`; added `.glass`, `.glass-md`, `.brand-gradient`, `.brand-gradient-text` utility classes; added hover scrollbar style |

### Components — Full Replacements
| File | Key Changes |
|------|-------------|
| `src/client/src/components/HomePage.tsx` | Ambient glow background; animated brand logo with `pulseSecure`; feature badges with SVG icons; spinner in CTA button; slide-in invite card with warning note; `Toast` integration; `showToast` state added |
| `src/client/src/components/RoomPage.tsx` | Glass header with brand logo mark; `StatusPill` replacing raw dot+text; `peerAlias` derived from participants; call buttons use `secure`/`danger` tokens; `End Call` button has icon; `IncomingCallModal` receives `peerAlias` |
| `src/client/src/components/ChatPanel.tsx` | Storage mode banner with icon per mode; `EmptyChat` component replaces bare text; glass input row with char counter; send button uses `brand-gradient`; `bg-slate-950` background |
| `src/client/src/components/MessageItem.tsx` | `animate-fadeUp` on each bubble; own messages use `brand-gradient`; peer messages use `glass`; hover lock-icon encryption indicator |
| `src/client/src/components/ParticipantList.tsx` | Stacked avatar layout (negative margin); `brand-gradient` avatars; `animate-ringPulse` per avatar; green online dot; hides when empty |
| `src/client/src/components/StorageModeToggle.tsx` | Replaced binary toggle switch with segmented button control; each option has an icon; active option uses `brand-gradient` |
| `src/client/src/components/CallPanel.tsx` | `glass` container replaces `bg-surface-800`; `border-white/[0.06]` border; status dot with `pulseSecure`; `bg-slate-900` video area; `border-slate-700/50` PiP border |
| `src/client/src/components/IncomingCallModal.tsx` | Added optional `peerAlias?: string` prop; aligned modal with `glass-md`; peer name shown in `brand-400`; `animate-fadeIn` on overlay; `animate-ringPulse` on avatar; `danger`/`secure` button colors |

### New Components
| File | Purpose |
|------|---------|
| `src/client/src/components/EmptyChat.tsx` | Shown when message list is empty; different text/icon state for connected vs waiting; animated waiting dots |
| `src/client/src/components/StatusPill.tsx` | Glass pill in room header showing connection state; pulsing dot for waiting state; shows peer alias when connected |
| `src/client/src/components/Toast.tsx` | Self-dismissing toast (2.5 s); `success`/`info`/`warning` variants; bottom-center fixed; `glass-md` + `slideInRight` animation |

---

## Token Migration

| Old token | New token |
|-----------|-----------|
| `bg-surface-900` | `bg-slate-950` |
| `bg-surface-800` | `bg-slate-900` / `.glass` |
| `bg-surface-700` | `bg-slate-800` / `.glass` |
| `bg-surface-600` | `bg-slate-700` |
| `border-surface-600` | `border-white/[0.06]` or `border-slate-700/50` |
| `bg-accent-500` / `hover:bg-accent-400` | `.brand-gradient` / `hover:opacity-90` |
| `text-accent-*` | `text-brand-*` |
| `bg-green-*` | `bg-secure-*` |
| `bg-red-*` | `bg-danger-*` |
| `text-yellow-*` | `text-warning-*` |
| `text-xs` | `text-caption` or `text-micro` |
| `text-sm` | `text-body` or `text-caption` |

---

## Deviations from Design Spec

| Deviation | Reason |
|-----------|--------|
| `IncomingCallModal` `onAccept` prop type remains `() => Promise<void>` (not `() => void`) | The existing `useRoom` hook returns `acceptCall` as async; callers wrap with `void` at the call site. Changing the type would require touching `hooks/useRoom.ts` which is out of scope. |
| `StorageModeToggle` interaction model changed from toggle→segmented control | Segmented control is a strict improvement; both modes are now explicitly labeled and independently clickable, removing ambiguity from a binary toggle. |
| `ParticipantList` returns `null` when empty instead of showing "No peers yet" text | Design spec omits a no-peers state; null is cleaner and avoids orphaned text in the header. |
