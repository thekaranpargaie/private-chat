interface IncomingCallModalProps {
  onAccept: () => void;
  onDecline: () => void;
  peerAlias?: string;
}

export default function IncomingCallModal({ onAccept, onDecline, peerAlias }: IncomingCallModalProps) {
  async function handleAccept() {
    await onAccept();
  }

  function handleDecline() {
    onDecline();
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeIn">
      <div className="glass-md rounded-2xl p-6 w-80 shadow-2xl text-center space-y-4">
        <div className="w-14 h-14 bg-secure-500/10 rounded-full flex items-center justify-center mx-auto animate-ringPulse">
          <svg
            className="w-7 h-7 text-secure-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-heading font-semibold text-white">Incoming Call</h2>
          {peerAlias && (
            <p className="text-caption text-brand-400 mt-0.5 font-medium">{peerAlias}</p>
          )}
        </div>
        <p className="text-caption text-gray-400">Your peer wants to start a call.</p>

        <div className="flex gap-3">
          <button
            onClick={handleDecline}
            className="flex-1 py-2 rounded-xl bg-danger-500 hover:bg-danger-400 text-white font-medium text-caption transition-colors"
          >
            Decline
          </button>
          <button
            onClick={handleAccept}
            className="flex-1 py-2 rounded-xl bg-secure-500 hover:bg-secure-400 text-white font-medium text-caption transition-colors"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
