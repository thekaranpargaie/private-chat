import { StorageMode } from '../types/index.ts';

interface Props {
  mode: StorageMode;
  onChange: (mode: StorageMode) => void;
}

export default function StorageModeToggle({ mode, onChange }: Props) {
  function toggle() {
    onChange(mode === StorageMode.Ephemeral ? StorageMode.Temporary : StorageMode.Ephemeral);
  }

  const isTemporary = mode === StorageMode.Temporary;

  return (
    <button
      onClick={toggle}
      title={isTemporary ? 'Switch to Ephemeral (RAM only)' : 'Switch to Temporary (24h IndexedDB)'}
      className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
        isTemporary ? 'bg-accent-500' : 'bg-surface-600'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          isTemporary ? 'translate-x-5' : 'translate-x-1'
        }`}
      />
    </button>
  );
}
