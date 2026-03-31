import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoom } from '../hooks/useRoom.ts';
import { useCall } from '../hooks/useCall.ts';
import { useChatStore } from '../store/useChatStore.ts';
import ChatPanel from './ChatPanel.tsx';
import CallPanel from './CallPanel.tsx';
import IncomingCallModal from './IncomingCallModal.tsx';
import ParticipantList from './ParticipantList.tsx';
import StatusPill from './StatusPill.tsx';
import SessionEndModal from './SessionEndModal.tsx';
import { CallState } from '../types/index.ts';

export default function RoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    if (!roomId) { navigate('/'); return; }
    if (!window.location.hash) { navigate('/'); }
  }, [roomId, navigate]);

  const { sendMessage, startCall, endCall, acceptCall, declineCall } = useRoom(roomId ?? '');
  const { callState, localStream, remoteStream, initiateCall, hangUp } = useCall(startCall, endCall);
  const { isConnected, participants, setRoomId } = useChatStore();
  const [showLeaveModal, setShowLeaveModal] = useState(false);

  useEffect(() => {
    setRoomId(roomId ?? null);
    return () => setRoomId(null);
  }, [roomId, setRoomId]);

  if (!roomId) return null;

  const peerAlias = participants.find(p => p.id !== 'self')?.alias;

  return (
    <div className="h-full flex flex-col bg-slate-950">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2.5 glass border-b border-white/[0.06] z-10">
        <div className="flex items-center gap-3">
          {/* Logo mark */}
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
            <span className="text-caption font-semibold text-gray-300 hidden sm:block">PrivateChat</span>
          </div>

          <div className="w-px h-4 bg-white/10 hidden sm:block" />

          <StatusPill connected={isConnected} peerAlias={peerAlias} />
        </div>

        <div className="flex items-center gap-1.5">
          <ParticipantList participants={participants} />

          {/* Call buttons */}
          {callState === CallState.Idle && isConnected && (
            <>
              <button
                onClick={() => void initiateCall(false)}
                title="Start voice call"
                className="p-2 rounded-lg hover:bg-white/[0.06] text-gray-500 hover:text-secure-400 transition-colors"
              >
                <PhoneIcon />
              </button>
              <button
                onClick={() => void initiateCall(true)}
                title="Start video call"
                className="p-2 rounded-lg hover:bg-white/[0.06] text-gray-500 hover:text-secure-400 transition-colors"
              >
                <VideoIcon />
              </button>
            </>
          )}

          {callState !== CallState.Idle && (
            <button
              onClick={hangUp}
              className="px-3 py-1.5 rounded-lg bg-danger-500 hover:bg-danger-400 text-white text-caption font-semibold transition-colors flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
              End Call
            </button>
          )}

          {/* Leave session */}
          <button
            onClick={() => setShowLeaveModal(true)}
            title="Leave session"
            className="p-2 rounded-lg hover:bg-white/[0.06] text-gray-600 hover:text-danger-400 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
            </svg>
          </button>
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
        <IncomingCallModal
          onAccept={() => void acceptCall()}
          onDecline={declineCall}
          peerAlias={peerAlias}
        />
      )}

      {showLeaveModal && (
        <SessionEndModal
          onConfirm={() => navigate('/')}
          onCancel={() => setShowLeaveModal(false)}
        />
      )}
    </div>
  );
}

function PhoneIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
    </svg>
  );
}
