import { useEffect, useRef, useState } from 'react';
import { CallState } from '../types/index.ts';

interface Props {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  callState: CallState;
  onHangUp: () => void;
  isVideoCall: boolean;
}

export default function CallPanel({
  localStream,
  remoteStream,
  callState,
  onHangUp,
  isVideoCall,
}: Props) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [isPIP, setIsPIP] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    localStream?.getAudioTracks().forEach((t) => {
      t.enabled = !isMuted;
    });
  }, [isMuted, localStream]);

  useEffect(() => {
    localStream?.getVideoTracks().forEach((t) => {
      t.enabled = !camOff;
    });
  }, [camOff, localStream]);

  // ── PIP floating widget ───────────────────────────────────────────────────
  if (isPIP) {
    return (
      <div className="fixed bottom-4 right-4 z-50 w-60 h-[135px] rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-slate-950">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-gray-600 text-xs">Connecting…</span>
          </div>
        )}
        {/* Overlay controls */}
        <div className="absolute inset-x-0 bottom-0 flex justify-between items-center px-2 py-1.5 bg-gradient-to-t from-black/70 to-transparent">
          <button
            onClick={() => setIsPIP(false)}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Restore fullscreen"
          >
            <MaximizeIcon />
          </button>
          <button
            onClick={() => setIsMuted((m) => !m)}
            className={`p-1.5 rounded-full transition-colors ${
              isMuted ? 'bg-danger-500 hover:bg-danger-400' : 'bg-white/10 hover:bg-white/20'
            } text-white`}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <MicOffIcon /> : <MicOnIcon />}
          </button>
          <button
            onClick={onHangUp}
            className="px-2.5 py-1 rounded-full bg-danger-500 hover:bg-danger-400 text-white text-xs font-semibold transition-colors"
          >
            End
          </button>
        </div>
      </div>
    );
  }

  // ── Fullscreen overlay ────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col">
      {/* Remote video fills screen */}
      <div className="flex-1 relative overflow-hidden">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-slate-950" />
        )}

        {/* Local PIP thumbnail */}
        {localStream && (
          <div className="absolute bottom-4 right-4 w-40 h-28 rounded-xl overflow-hidden border border-white/20 shadow-lg bg-slate-900">
            {camOff ? (
              <div className="w-full h-full flex items-center justify-center bg-slate-900">
                <CameraOffIcon className="w-8 h-8 text-gray-500" />
              </div>
            ) : (
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            )}
          </div>
        )}

        {/* Outgoing call overlay */}
        {callState === CallState.Outgoing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80">
            <div className="w-16 h-16 rounded-full bg-secure-500/20 flex items-center justify-center animate-pulse">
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
            <p className="text-white text-lg font-semibold mt-4">Calling…</p>
          </div>
        )}
      </div>

      {/* Controls bar */}
      <div className="px-6 py-4 flex items-center justify-center gap-4 bg-slate-900/80 backdrop-blur-sm">
        {/* Mute */}
        <button
          onClick={() => setIsMuted((m) => !m)}
          className={`p-3 rounded-full transition-colors ${
            isMuted
              ? 'bg-danger-500 hover:bg-danger-400'
              : 'bg-white/10 hover:bg-white/20'
          } text-white`}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? <MicOffIcon /> : <MicOnIcon />}
        </button>

        {/* Camera toggle — only for video calls */}
        {isVideoCall && (
          <button
            onClick={() => setCamOff((c) => !c)}
            className={`p-3 rounded-full transition-colors ${
              camOff
                ? 'bg-danger-500 hover:bg-danger-400'
                : 'bg-white/10 hover:bg-white/20'
            } text-white`}
            title={camOff ? 'Turn camera on' : 'Turn camera off'}
          >
            {camOff ? <CameraOffIcon /> : <CameraOnIcon />}
          </button>
        )}

        {/* PIP */}
        <button
          onClick={() => setIsPIP(true)}
          className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          title="Picture-in-picture"
        >
          <MinimizeIcon />
        </button>

        {/* End call */}
        <button
          onClick={onHangUp}
          className="px-6 py-3 rounded-full bg-danger-500 hover:bg-danger-400 text-white font-semibold transition-colors flex items-center gap-2"
        >
          <PhoneHangupIcon />
          <span>End Call</span>
        </button>
      </div>
    </div>
  );
}

// ─── Icon components ──────────────────────────────────────────────────────────

function MicOnIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
      />
    </svg>
  );
}

function MicOffIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.25 9.75L19.5 12m0 0l2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"
      />
    </svg>
  );
}

function CameraOnIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className ?? 'w-5 h-5'}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9A2.25 2.25 0 0013.5 7.5h-9A2.25 2.25 0 002.25 9.75v9A2.25 2.25 0 004.5 18.75z"
      />
    </svg>
  );
}

function CameraOffIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className ?? 'w-5 h-5'}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M12 18.75H4.5a2.25 2.25 0 01-2.25-2.25v-9a2.25 2.25 0 012.25-2.25h9M3 3l18 18"
      />
    </svg>
  );
}

function MinimizeIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25"
      />
    </svg>
  );
}

function MaximizeIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"
      />
    </svg>
  );
}

function PhoneHangupIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 3.75L18 6m0 0l2.25 2.25M18 6l2.25-2.25M18 6l-2.25 2.25M3 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 010 1.954L4.683 17.79C3.933 18.218 3 17.677 3 16.813V8.69z"
      />
    </svg>
  );
}

