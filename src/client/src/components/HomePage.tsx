import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRoom } from '../services/roomService.ts';
import Toast from './Toast.tsx';

const FEATURES = [
  {
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25-2.25v6.75a2.25 2.25 0 002.25 2.25z" />
      </svg>
    ),
    label: 'No Sign-up',
  },
  {
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    ),
    label: 'E2E Encrypted',
  },
  {
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
      </svg>
    ),
    label: 'Peer-to-Peer',
  },
  {
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
      </svg>
    ),
    label: 'Self-Destructing',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [pendingRoomId, setPendingRoomId] = useState<string | null>(null);

  async function handleCreate() {
    setLoading(true);
    setError(null);
    try {
      const { roomId, inviteUrl: url } = await createRoom();
      setPendingRoomId(roomId);
      setInviteUrl(url);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setShowToast(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleEnterRoom() {
    if (!inviteUrl || !pendingRoomId) return;
    const fragment = inviteUrl.split('#')[1];
    navigate(`/room/${pendingRoomId}#${fragment}`);
  }

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-4 py-16 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full bg-brand-600/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 w-[300px] h-[300px] rounded-full bg-brand-500/5 blur-3xl" />
      </div>

      {/* Brand */}
      <div className="mb-10 text-center animate-fadeIn relative z-10">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl glass mb-5 relative">
          <svg
            className="w-10 h-10 text-brand-400 animate-pulseSecure"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
            />
          </svg>
        </div>
        <h1 className="text-4xl font-bold tracking-tight">
          <span className="brand-gradient-text">Private</span>
          <span className="text-white">Chat</span>
        </h1>
        <p className="mt-3 text-gray-400 text-body max-w-sm mx-auto leading-relaxed">
          Anonymous, end-to-end encrypted messaging.
          <br />
          <span className="text-gray-500">No accounts. No history. No traces.</span>
        </p>
      </div>

      {/* Feature badges */}
      <div className="flex flex-wrap justify-center gap-2 mb-10 animate-fadeIn relative z-10" style={{ animationDelay: '0.1s' }}>
        {FEATURES.map((f) => (
          <span
            key={f.label}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass text-gray-300 text-caption font-medium"
          >
            <span className="text-brand-400">{f.icon}</span>
            {f.label}
          </span>
        ))}
      </div>

      {/* CTA */}
      <div className="animate-fadeIn relative z-10" style={{ animationDelay: '0.2s' }}>
        {!inviteUrl && !pendingRoomId && (
          <button
            onClick={handleCreate}
            disabled={loading}
            className="group relative px-8 py-3.5 rounded-xl brand-gradient hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-body transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-600/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Creating room…
              </span>
            ) : (
              'Create Private Room'
            )}
          </button>
        )}

        {error && (
          <p className="mt-3 text-danger-400 text-caption text-center">{error}</p>
        )}
      </div>

      {/* Invite URL card */}
      {inviteUrl && (
        <div className="mt-6 w-full max-w-lg glass rounded-2xl p-5 space-y-3 animate-slideInRight relative z-10">
          <div className="flex items-center gap-2 text-secure-400">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
            <p className="text-caption font-medium">Secure invite link ready</p>
          </div>
          <div className="flex gap-2">
            <input
              readOnly
              value={inviteUrl}
              className="flex-1 bg-slate-800/60 text-gray-300 text-micro rounded-lg px-3 py-2.5 outline-none truncate border border-slate-700/50 focus:border-brand-500/50 transition-colors font-mono"
            />
            <button
              onClick={handleCopy}
              className={`px-4 py-2 rounded-lg text-white text-caption font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                copied
                  ? 'bg-secure-500/20 text-secure-400 border border-secure-500/30'
                  : 'brand-gradient hover:opacity-90'
              }`}
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
          </div>
          <p className="text-micro text-warning-400/80 flex items-center gap-1.5">
            <svg className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            The encryption key is in the URL fragment — never sent to the server.
          </p>
          <button
            onClick={handleEnterRoom}
            className="w-full py-2.5 rounded-xl brand-gradient text-white text-caption font-semibold transition-all duration-200 hover:opacity-90 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-600/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            Enter Room →
          </button>
        </div>
      )}

      {showToast && (
        <Toast
          message="Link copied securely to clipboard"
          type="success"
          onDismiss={() => setShowToast(false)}
        />
      )}
    </div>
  );
}
