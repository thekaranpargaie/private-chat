import { Message } from '../types/index.ts';
import { useChatStore } from '../store/useChatStore.ts';

interface Props {
  message: Message;
}

export default function MessageItem({ message }: Props) {
  const { peerId } = useChatStore();
  const isMine = message.senderId === peerId;

  const time = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`flex flex-col animate-fadeUp ${isMine ? 'items-end' : 'items-start'}`}>
      <span className="text-micro text-gray-600 mb-1 px-1">
        {message.senderAlias} · {time}
      </span>
      <div className={`relative group max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-body break-words ${
        isMine
          ? 'brand-gradient text-white rounded-tr-sm'
          : 'glass text-gray-100 rounded-tl-sm'
      }`}>
        {message.decryptedText}

        {/* Encryption indicator */}
        <div className="absolute -bottom-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="w-4 h-4 rounded-full bg-slate-900 flex items-center justify-center">
            <svg
              className="w-2.5 h-2.5 text-secure-400 animate-pulseSecure"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25-2.25v6.75a2.25 2.25 0 002.25 2.25z" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
