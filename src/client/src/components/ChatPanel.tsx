import { useEffect, useRef, useState } from 'react';
import { useChatStore } from '../store/useChatStore.ts';
import { StorageMode } from '../types/index.ts';
import MessageItem from './MessageItem.tsx';
import StorageModeToggle from './StorageModeToggle.tsx';

interface Props {
  roomId: string;
  onSendMessage: (text: string) => Promise<void>;
}

export default function ChatPanel({ roomId: _roomId, onSendMessage }: Props) {
  const { messages, storageMode, setStorageMode, isConnected } = useChatStore();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend() {
    const text = input.trim();
    if (!text || !isConnected || sending) return;
    setSending(true);
    setInput('');
    try {
      await onSendMessage(text);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  }

  return (
    <div className="flex-1 flex flex-col h-full min-w-0">
      {/* Storage mode toggle */}
      <div className="px-4 py-2 bg-surface-800 border-b border-surface-600 flex items-center justify-between">
        <span className="text-xs text-gray-500">
          {storageMode === StorageMode.Ephemeral
            ? 'Ephemeral — messages lost on refresh'
            : 'Temporary — auto-deleted after 24 hours'}
        </span>
        <StorageModeToggle mode={storageMode} onChange={setStorageMode} />
      </div>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-600 select-none">
            <p className="text-sm">No messages yet.</p>
            {!isConnected && (
              <p className="text-xs mt-1">Share the room link to invite someone.</p>
            )}
          </div>
        )}
        {messages.map((msg) => (
          <MessageItem key={msg.id} message={msg} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="px-4 py-3 bg-surface-800 border-t border-surface-600">
        <div className="flex gap-2 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!isConnected}
            placeholder={isConnected ? 'Type a message… (Enter to send)' : 'Waiting for peer to connect…'}
            rows={1}
            className="flex-1 resize-none bg-surface-700 text-gray-100 placeholder-gray-500 rounded-xl px-4 py-3 text-sm outline-none focus:ring-1 focus:ring-accent-500 disabled:opacity-40 disabled:cursor-not-allowed"
          />
          <button
            onClick={handleSend}
            disabled={!isConnected || !input.trim() || sending}
            className="p-3 rounded-xl bg-accent-500 hover:bg-accent-400 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
            title="Send message"
          >
            <SendIcon />
          </button>
        </div>
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
      />
    </svg>
  );
}
