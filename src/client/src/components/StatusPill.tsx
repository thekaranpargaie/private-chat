interface Props {
  connected: boolean;
  peerAlias?: string;
}

export default function StatusPill({ connected, peerAlias }: Props) {
  return (
    <div className="flex items-center gap-1.5 px-2.5 py-1 glass rounded-full">
      <div className="relative flex items-center justify-center w-2 h-2">
        <span
          className={`absolute w-2 h-2 rounded-full ${connected ? 'bg-secure-500' : 'bg-warning-400'} ${
            !connected ? 'animate-pingSlow' : ''
          }`}
        />
        <span className={`relative w-1.5 h-1.5 rounded-full ${connected ? 'bg-secure-400' : 'bg-warning-500'}`} />
      </div>
      <span className={`text-micro font-medium ${connected ? 'text-secure-400' : 'text-warning-400'}`}>
        {connected ? (peerAlias ? `Secure · ${peerAlias}` : 'Secure channel') : 'Waiting for peer…'}
      </span>
    </div>
  );
}
