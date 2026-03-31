import { useEffect, useRef } from 'react';
import { CallState } from '../types/index.ts';

interface Props {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  callState: CallState;
}

export default function CallPanel({ localStream, remoteStream, callState }: Props) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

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

  return (
    <div className="w-80 glass border-l border-white/[0.06] flex flex-col">
      <div className="px-4 py-3 border-b border-white/[0.06]">
        <p className="text-caption font-medium text-gray-300 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-secure-500 animate-pulseSecure" />
          {callState === CallState.Active ? 'Call active' : 'Connecting…'}
        </p>
      </div>

      {/* Remote video */}
      <div className="flex-1 bg-slate-900 relative flex items-center justify-center">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-gray-600 text-caption text-center px-4">
            <p>Waiting for peer's video…</p>
          </div>
        )}

        {/* Local video PiP */}
        {localStream && (
          <div className="absolute bottom-3 right-3 w-24 h-18 rounded-lg overflow-hidden border border-slate-700/50 shadow-lg bg-slate-900">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>
    </div>
  );
}
