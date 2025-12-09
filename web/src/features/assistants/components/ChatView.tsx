import { useEffect, useRef } from "react";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { Loader2 } from "lucide-react";
import { type RouterOutputs } from "@/src/utils/api";

type Message =
  RouterOutputs["assistantRouter"]["byId"]["conversation"]["messages"][number];

type ChatViewProps = {
  messages: Message[];
  onSendMessage: (content: string) => void;
  isLoading?: boolean;
  isSending?: boolean;
};

export function ChatView({
  messages,
  onSendMessage,
  isLoading = false,
  isSending = false,
}: ChatViewProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-muted-foreground">
              Start a conversation by sending a message
            </p>
          </div>
        ) : (
          <div className="space-y-2 py-4">
            {messages.map((message) => (
              <ChatMessage
                key={message.id}
                content={message.content}
                sender={message.sender}
                timestamp={message.timestamp}
              />
            ))}
            {isSending && (
              <div className="flex items-center gap-2 p-4 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Assistant is typing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>
      <ChatInput
        onSend={onSendMessage}
        disabled={isSending}
        placeholder={
          isSending ? "Waiting for response..." : "Type a message..."
        }
      />
    </div>
  );
}
