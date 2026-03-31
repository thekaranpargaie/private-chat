interface Props {
  isConnected: boolean;
}

export default function EmptyChat({ isConnected }: Props) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center select-none animate-fadeIn px-4">
      <div className="w-16 h-16 rounded-2xl glass flex items-center justify-center mb-4">
        <svg
          className={`w-8 h-8 ${isConnected ? 'text-brand-400' : 'text-gray-600'} ${isConnected ? 'animate-pulseSecure' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25-2.25v6.75a2.25 2.25 0 002.25 2.25z"
          />
        </svg>
      </div>
      {isConnected ? (
        <>
          <p className="text-body font-medium text-gray-300">End-to-end encrypted</p>
          <p className="text-caption text-gray-600 mt-1">Send the first message — only your peer can read it.</p>
        </>
      ) : (
        <>
          <p className="text-body font-medium text-gray-400">Waiting for peer</p>
          <p className="text-caption text-gray-600 mt-1">Share the invite link to start a secure session.</p>
          <div className="flex gap-1 mt-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-brand-500/40"
                style={{
                  animation: 'pulseSecure 1.5s ease-in-out infinite',
                  animationDelay: `${i * 0.3}s`,
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
