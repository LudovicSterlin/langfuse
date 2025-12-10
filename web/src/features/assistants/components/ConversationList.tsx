import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/utils/tailwind";
import { MessageSquarePlus, Trash2 } from "lucide-react";
import { type RouterOutputs } from "@/src/utils/api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/src/components/ui/alert-dialog";
import { useState } from "react";

type Conversation =
  RouterOutputs["assistantRouter"]["all"]["conversations"][number];

type ConversationListProps = {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNewConversation: () => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
};

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  onNewConversation,
  onDelete,
  isLoading = false,
}: ConversationListProps) {
  const [conversationToDelete, setConversationToDelete] = useState<
    string | null
  >(null);

  const handleDeleteClick = (conversationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConversationToDelete(conversationId);
  };

  const handleConfirmDelete = () => {
    if (conversationToDelete) {
      onDelete(conversationToDelete);
      setConversationToDelete(null);
    }
  };

  return (
    <>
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
              {conversations.map((conversation) => {
                // Use conversation name, fallback to id
                const displayName =
                  conversation.name ??
                  `Conversation ${conversation.id.slice(0, 8)}`;

                return (
                  <div
                    key={conversation.id}
                    className={cn(
                      "group relative w-full rounded-md transition-colors",
                      selectedId === conversation.id
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted",
                    )}
                  >
                    <button
                      onClick={() => onSelect(conversation.id)}
                      className="w-full px-3 py-2 text-left text-sm"
                    >
                      <div className="truncate pr-8 font-medium">
                        {displayName}
                      </div>
                      <div
                        className={cn(
                          "text-xs",
                          selectedId === conversation.id
                            ? "text-primary-foreground/80"
                            : "text-muted-foreground",
                        )}
                      >
                        {new Date(conversation.startedAt).toLocaleDateString()}{" "}
                        - {conversation._count.messages} messages
                      </div>
                    </button>
                    <button
                      onClick={(e) => handleDeleteClick(conversation.id, e)}
                      className={cn(
                        "absolute right-2 top-2 rounded p-1 opacity-0 transition-opacity hover:bg-destructive/10 group-hover:opacity-100",
                        selectedId === conversation.id
                          ? "text-primary-foreground hover:text-destructive"
                          : "text-muted-foreground hover:text-destructive",
                      )}
                      aria-label="Delete conversation"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <AlertDialog
        open={conversationToDelete !== null}
        onOpenChange={(open) => !open && setConversationToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConversationToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
