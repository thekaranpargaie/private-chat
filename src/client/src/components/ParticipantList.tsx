import { Participant } from '../types/index.ts';

interface Props {
  participants: Participant[];
}

export default function ParticipantList({ participants }: Props) {
  return (
    <div className="flex items-center gap-1">
      {participants.slice(0, 4).map((p) => (
        <div
          key={p.id}
          title={p.alias}
          className="w-7 h-7 rounded-full bg-accent-500/20 border border-accent-500/30 flex items-center justify-center text-xs font-medium text-accent-400"
        >
          {p.alias.slice(0, 2).toUpperCase()}
        </div>
      ))}
      {participants.length > 4 && (
        <span className="text-xs text-gray-500">+{participants.length - 4}</span>
      )}
      {participants.length === 0 && (
        <span className="text-xs text-gray-600">No peers yet</span>
      )}
    </div>
  );
}
