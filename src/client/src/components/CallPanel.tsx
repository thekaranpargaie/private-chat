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
    <div className="w-80 bg-surface-800 border-l border-surface-600 flex flex-col">
      <div className="px-4 py-3 border-b border-surface-600">
        <p className="text-sm font-medium text-gray-300">
          {callState === CallState.Active ? 'Call active' : 'Connecting…'}
        </p>
      </div>

      {/* Remote video */}
      <div className="flex-1 bg-surface-900 relative flex items-center justify-center">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-gray-600 text-sm text-center px-4">
            <p>Waiting for peer's video…</p>
          </div>
        )}

        {/* Local video PiP */}
        {localStream && (
          <div className="absolute bottom-3 right-3 w-24 h-18 rounded-lg overflow-hidden border border-surface-600 shadow-lg bg-surface-900">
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
