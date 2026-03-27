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
    <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
      <span className="text-xs text-gray-500 mb-1 px-1">
        {message.senderAlias} · {time}
      </span>
      <div
        className={`max-w-xs lg:max-w-sm px-4 py-2 rounded-2xl text-sm break-words ${
          isMine
            ? 'bg-accent-500 text-white rounded-tr-sm'
            : 'bg-surface-700 text-gray-100 rounded-tl-sm'
        }`}
      >
        {message.decryptedText}
      </div>
    </div>
  );
}
