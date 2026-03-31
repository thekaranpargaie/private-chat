interface Props {
  onConfirm: () => void;
  onCancel: () => void;
}

export default function SessionEndModal({ onConfirm, onCancel }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn"
      style={{ background: 'rgba(8, 12, 18, 0.8)', backdropFilter: 'blur(8px)' }}
    >
      <div className="glass-md rounded-2xl p-6 w-full max-w-sm space-y-4 animate-slideInRight">
        {/* Icon */}
        <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-danger-500/10 mx-auto">
          <svg className="w-6 h-6 text-danger-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
          </svg>
        </div>

        {/* Text */}
        <div className="text-center">
          <h2 className="text-heading text-white font-semibold">End this session?</h2>
          <p className="mt-1.5 text-caption text-gray-500 leading-relaxed">
            You will leave the room. Messages will be cleared from this device.
            The session cannot be resumed.
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl glass text-gray-300 text-caption font-semibold hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            Stay
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-danger-500 hover:bg-danger-400 text-white text-caption font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-400"
          >
            Leave Session
          </button>
        </div>
      </div>
    </div>
  );
}
