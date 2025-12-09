import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/utils/tailwind";
import { MessageSquarePlus } from "lucide-react";
import { type RouterOutputs } from "@/src/utils/api";

type Conversation =
  RouterOutputs["assistantRouter"]["all"]["conversations"][number];

type ConversationListProps = {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNewConversation: () => void;
  isLoading?: boolean;
};

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  onNewConversation,
  isLoading = false,
}: ConversationListProps) {
  return (
    <div className="flex h-full w-64 flex-col border-r bg-muted/30">
      <div className="border-b p-3">
        <Button
          onClick={onNewConversation}
          className="w-full"
          variant="outline"
          disabled={isLoading}
        >
          <MessageSquarePlus className="mr-2 h-4 w-4" />
          New Conversation
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {conversations.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">
            No conversations yet
          </p>
        ) : (
          <div className="space-y-1">
            {conversations.map((conversation) => (
              <button
                key={conversation.id}
                onClick={() => onSelect(conversation.id)}
                className={cn(
                  "w-full rounded-md px-3 py-2 text-left text-sm transition-colors",
                  selectedId === conversation.id
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted",
                )}
              >
                <div className="truncate font-medium">
                  Conversation {conversation.id.slice(0, 8)}...
                </div>
                <div
                  className={cn(
                    "text-xs",
                    selectedId === conversation.id
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground",
                  )}
                >
                  {new Date(conversation.startedAt).toLocaleDateString()} -{" "}
                  {conversation._count.messages} messages
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
