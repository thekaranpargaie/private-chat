import { useCallback } from 'react';
import { useChatStore } from '../store/useChatStore.ts';
import { CallState } from '../types/index.ts';

/**
 * useCall — Thin hook that exposes call state from the Zustand store
 * and delegates start/end to the room hook (passed as props).
 */
export function useCall(
  startCallFn: (video: boolean) => Promise<void>,
  endCallFn: () => void,
) {
  const { callState, localStream, remoteStream, setCallState } = useChatStore();

  const initiateCall = useCallback(
    async (video = false) => {
      await startCallFn(video);
      setCallState(CallState.Outgoing);
    },
    [startCallFn, setCallState],
  );

  const acceptCall = useCallback(
    async () => {
      // For the answering side, media is started by the offer handler in useRoom.
      // This just updates UI state.
      setCallState(CallState.Active);
    },
    [setCallState],
  );

  const hangUp = useCallback(() => {
    endCallFn();
    setCallState(CallState.Idle);
  }, [endCallFn, setCallState]);

  return { callState, localStream, remoteStream, initiateCall, acceptCall, hangUp };
}
