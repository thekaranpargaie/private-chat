import { useCallback, useEffect, useRef } from 'react';

// ─── Public interface ────────────────────────────────────────────────────────

export interface SoundFXHandle {
  playRingtone: () => void;
  stopRingtone: () => void;
  playMessagePing: () => void;
  playCallConnected: () => void;
  playCallEnded: () => void;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useSoundFX(): SoundFXHandle {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ringtoneIntervalRef = useRef<number | null>(null);

  // Lazy AudioContext – created on first sound play to bypass autoplay policy
  const getAudioContext = useCallback((): AudioContext => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    // Resume if suspended (browser may suspend after inactivity)
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  // ── Private tone helper ──────────────────────────────────────────────────
  const playTone = useCallback(
    (
      freq: number,
      duration: number,
      gain: number,
      type: OscillatorType = 'sine',
      attackTime = 0.01,
    ) => {
      const ctx = getAudioContext();
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(gain, now + attackTime);
      // Hold, then fade out
      const releaseStart = Math.max(now + attackTime, now + duration - 0.05);
      gainNode.gain.setValueAtTime(gain, releaseStart);
      gainNode.gain.linearRampToValueAtTime(0, now + duration);

      osc.start(now);
      osc.stop(now + duration);
    },
    [getAudioContext],
  );

  // ── Ringtone ────────────────────────────────────────────────────────────
  const playRingtone = useCallback(() => {
    if (ringtoneIntervalRef.current !== null) return; // already ringing

    const ring = () => {
      playTone(440, 0.18, 0.4, 'sine', 0.01);
      setTimeout(() => playTone(480, 0.18, 0.4, 'sine', 0.01), 200);
    };

    ring(); // fire immediately
    ringtoneIntervalRef.current = window.setInterval(ring, 800);
  }, [playTone]);

  const stopRingtone = useCallback(() => {
    if (ringtoneIntervalRef.current !== null) {
      clearInterval(ringtoneIntervalRef.current);
      ringtoneIntervalRef.current = null;
    }
  }, []);

  // ── Message ping ─────────────────────────────────────────────────────────
  // 880 Hz, 50 ms attack, 200 ms total, gain 0.2
  const playMessagePing = useCallback(() => {
    playTone(880, 0.2, 0.2, 'sine', 0.05);
  }, [playTone]);

  // ── Call connected – rising two-note chime ────────────────────────────────
  // 523 Hz (C5) then 659 Hz (E5), gain 0.3
  const playCallConnected = useCallback(() => {
    playTone(523, 0.15, 0.3);
    setTimeout(() => playTone(659, 0.2, 0.3), 160);
  }, [playTone]);

  // ── Call ended – falling two-note tone ───────────────────────────────────
  // 440 Hz (A4) then 330 Hz (E4), gain 0.25
  const playCallEnded = useCallback(() => {
    playTone(440, 0.15, 0.25);
    setTimeout(() => playTone(330, 0.2, 0.25), 160);
  }, [playTone]);

  // ── Cleanup on unmount ───────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (ringtoneIntervalRef.current !== null) {
        clearInterval(ringtoneIntervalRef.current);
        ringtoneIntervalRef.current = null;
      }
      audioCtxRef.current?.close();
      audioCtxRef.current = null;
    };
  }, []);

  return {
    playRingtone,
    stopRingtone,
    playMessagePing,
    playCallConnected,
    playCallEnded,
  };
}
