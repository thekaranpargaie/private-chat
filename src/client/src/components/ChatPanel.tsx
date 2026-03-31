import { useEffect, useRef, useState } from 'react';
import { useChatStore } from '../store/useChatStore.ts';
import { StorageMode } from '../types/index.ts';
import MessageItem from './MessageItem.tsx';
import StorageModeToggle from './StorageModeToggle.tsx';
import EmptyChat from './EmptyChat.tsx';

interface Props {
  roomId: string;
  onSendMessage: (text: string) => Promise<void>;
}

export default function ChatPanel({ roomId: _roomId, onSendMessage }: Props) {
  const { messages, storageMode, setStorageMode, isConnected } = useChatStore();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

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
    <div className="flex-1 flex flex-col h-full min-w-0 bg-slate-950">
      {/* Storage mode banner */}
      <div className="px-4 py-2 border-b border-white/[0.04] flex items-center justify-between">
        <span className={`text-micro font-medium flex items-center gap-1.5 ${
          storageMode === StorageMode.Ephemeral ? 'text-warning-400/70' : 'text-secure-400/70'
        }`}>
          {storageMode === StorageMode.Ephemeral ? (
            <>
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Ephemeral — messages lost on refresh
            </>
          ) : (
            <>
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 2.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
              </svg>
              Temporary — auto-deleted after 24 h
            </>
          )}
        </span>
        <StorageModeToggle mode={storageMode} onChange={setStorageMode} />
      </div>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {messages.length === 0 ? (
          <EmptyChat isConnected={isConnected} />
        ) : (
          messages.map((msg) => (
            <MessageItem key={msg.id} message={msg} />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="px-3 py-3 border-t border-white/[0.04]">
        <div className="flex gap-2 items-end glass rounded-2xl px-3 py-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!isConnected}
            placeholder={
              isConnected
                ? 'Type a message… (Enter to send)'
                : 'Waiting for peer to connect…'
            }
            rows={1}
            className="flex-1 resize-none bg-transparent text-gray-100 placeholder-gray-600 text-body outline-none disabled:opacity-40 disabled:cursor-not-allowed py-1 max-h-32"
          />
          <button
            onClick={handleSend}
            disabled={!isConnected || !input.trim() || sending}
            className="p-2 rounded-xl brand-gradient disabled:opacity-30 disabled:cursor-not-allowed text-white transition-all duration-150 hover:opacity-90 hover:scale-105 active:scale-95 flex-shrink-0 mb-0.5"
            title="Send message"
          >
            <SendIcon />
          </button>
        </div>
        <p className="text-micro text-gray-700 text-right mt-1 pr-1">{input.length > 0 ? `${input.length} chars` : ''}</p>
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.269 20.876L5.999 12zm0 0h7.5" />
    </svg>
  );
}
