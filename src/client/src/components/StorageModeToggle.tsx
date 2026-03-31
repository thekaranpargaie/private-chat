import { StorageMode } from '../types/index.ts';

interface Props {
  mode: StorageMode;
  onChange: (mode: StorageMode) => void;
}

export default function StorageModeToggle({ mode, onChange }: Props) {
  return (
    <div className="flex items-center glass rounded-lg p-0.5 gap-0.5">
      <button
        onClick={() => onChange(StorageMode.Ephemeral)}
        className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-micro font-medium transition-all duration-200 ${
          mode === StorageMode.Ephemeral
            ? 'brand-gradient text-white shadow-sm'
            : 'text-gray-500 hover:text-gray-300'
        }`}
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Ephemeral
      </button>
      <button
        onClick={() => onChange(StorageMode.Temporary)}
        className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-micro font-medium transition-all duration-200 ${
          mode === StorageMode.Temporary
            ? 'brand-gradient text-white shadow-sm'
            : 'text-gray-500 hover:text-gray-300'
        }`}
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 2.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
        </svg>
        24h
      </button>
    </div>
  );
}
