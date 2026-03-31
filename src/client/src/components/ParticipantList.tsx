import { Participant } from '../types/index.ts';

interface Props {
  participants: Participant[];
}

export default function ParticipantList({ participants }: Props) {
  if (participants.length === 0) return null;

  return (
    <div className="flex items-center">
      {participants.slice(0, 4).map((p, i) => (
        <div
          key={p.id}
          title={p.alias}
          className="relative w-7 h-7 rounded-full brand-gradient border-2 border-slate-950 flex items-center justify-center text-micro font-semibold text-white animate-ringPulse"
          style={{ marginLeft: i > 0 ? '-6px' : '0', animationDelay: `${i * 0.3}s` }}
        >
          {p.alias.slice(0, 2).toUpperCase()}
          {/* Online indicator */}
          <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-secure-500 border border-slate-950" />
        </div>
      ))}
      {participants.length > 4 && (
        <span className="text-micro text-gray-500 ml-1.5">+{participants.length - 4}</span>
      )}
    </div>
  );
}
