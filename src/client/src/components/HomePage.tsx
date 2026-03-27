import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRoom } from '../services/roomService.ts';

export default function HomePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleCreate() {
    setLoading(true);
    setError(null);
    try {
      const { roomId, inviteUrl: url } = await createRoom();
      setInviteUrl(url);
      // Navigate creator into the room immediately
      // The fragment (#key) is preserved because we navigate programmatically
      const fragment = url.split('#')[1];
      navigate(`/room/${roomId}#${fragment}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-4 py-16">
      {/* Brand */}
      <div className="mb-10 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent-500/10 mb-4">
          <svg
            className="w-8 h-8 text-accent-500"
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
        <h1 className="text-3xl font-bold tracking-tight text-white">PrivateChat</h1>
        <p className="mt-2 text-gray-400 max-w-sm">
          Anonymous, end-to-end encrypted messaging. No accounts. No history. No traces.
        </p>
      </div>

      {/* Feature badges */}
      <div className="flex flex-wrap justify-center gap-2 mb-10">
        {['No sign-up', 'E2E Encrypted', 'Peer-to-Peer', 'Self-Destructing'].map((f) => (
          <span
            key={f}
            className="px-3 py-1 rounded-full bg-surface-700 text-gray-300 text-xs font-medium"
          >
            {f}
          </span>
        ))}
      </div>

      {/* CTA */}
      {!inviteUrl && (
        <button
          onClick={handleCreate}
          disabled={loading}
          className="px-8 py-3 rounded-xl bg-accent-500 hover:bg-accent-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
        >
          {loading ? 'Creating room…' : 'Create Private Room'}
        </button>
      )}

      {/* Invite URL */}
      {inviteUrl && (
        <div className="mt-6 w-full max-w-lg bg-surface-800 rounded-xl p-4 space-y-3">
          <p className="text-sm text-gray-400">Share this link to invite someone:</p>
          <div className="flex gap-2">
            <input
              readOnly
              value={inviteUrl}
              className="flex-1 bg-surface-700 text-gray-200 text-xs rounded-lg px-3 py-2 outline-none truncate"
            />
            <button
              onClick={handleCopy}
              className="px-3 py-2 rounded-lg bg-accent-500 hover:bg-accent-400 text-white text-sm font-medium transition-colors"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p className="text-xs text-yellow-400/80">
            ⚠ Treat this link as a secret — anyone with it can join the room.
          </p>
        </div>
      )}

      {error && (
        <p className="mt-4 text-sm text-red-400">{error}</p>
      )}

      {/* Footer */}
      <p className="mt-16 text-xs text-gray-600">
        Messages are never stored on any server. The encryption key exists only in your URL.
      </p>
    </div>
  );
}
