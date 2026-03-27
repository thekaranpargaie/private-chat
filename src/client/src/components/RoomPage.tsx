import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoom } from '../hooks/useRoom.ts';
import { useCall } from '../hooks/useCall.ts';
import { useChatStore } from '../store/useChatStore.ts';
import ChatPanel from './ChatPanel.tsx';
import CallPanel from './CallPanel.tsx';
import IncomingCallModal from './IncomingCallModal.tsx';
import ParticipantList from './ParticipantList.tsx';
import { CallState } from '../types/index.ts';

export default function RoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();

  // Redirect if no room ID or no key in fragment
  useEffect(() => {
    if (!roomId) {
      navigate('/');
      return;
    }
    if (!window.location.hash) {
      navigate('/');
    }
  }, [roomId, navigate]);

  const { sendMessage, startCall, endCall, acceptCall, declineCall } = useRoom(roomId ?? '');
  const { callState, localStream, remoteStream, initiateCall, hangUp } = useCall(
    startCall,
    endCall,
  );

  const { isConnected, participants, setRoomId } = useChatStore();

  useEffect(() => {
    setRoomId(roomId ?? null);
    return () => setRoomId(null);
  }, [roomId, setRoomId]);

  if (!roomId) return null;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-surface-800 border-b border-surface-600">
        <div className="flex items-center gap-3">
          <div
            className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-yellow-400 animate-pulse'}`}
          />
          <span className="text-sm text-gray-300 font-medium">
            {isConnected ? 'Peer connected' : 'Waiting for peer…'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ParticipantList participants={participants} />

          {/* Call buttons */}
          {callState === CallState.Idle && isConnected && (
            <>
              <button
                onClick={() => void initiateCall(false)}
                title="Start voice call"
                className="p-2 rounded-lg hover:bg-surface-700 text-gray-400 hover:text-green-400 transition-colors"
              >
                <PhoneIcon />
              </button>
              <button
                onClick={() => void initiateCall(true)}
                title="Start video call"
                className="p-2 rounded-lg hover:bg-surface-700 text-gray-400 hover:text-green-400 transition-colors"
              >
                <VideoIcon />
              </button>
            </>
          )}

          {callState !== CallState.Idle && (
            <button
              onClick={hangUp}
              className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-medium transition-colors"
            >
              End Call
            </button>
          )}
        </div>
      </header>

      {/* Main area */}
      <div className="flex-1 flex overflow-hidden">
        <ChatPanel roomId={roomId} onSendMessage={sendMessage} />

        {(callState === CallState.Active || callState === CallState.Outgoing) && (
          <CallPanel
            localStream={localStream}
            remoteStream={remoteStream}
            callState={callState}
          />
        )}
      </div>

      {callState === CallState.Incoming && (
        <IncomingCallModal onAccept={acceptCall} onDecline={declineCall} />
      )}
    </div>
  );
}

function PhoneIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
      />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z"
      />
    </svg>
  );
}
