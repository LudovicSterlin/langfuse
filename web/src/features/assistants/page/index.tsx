import { useState } from "react";
import Page from "@/src/components/layouts/page";
import { api } from "@/src/utils/api";
import { ConversationList } from "../components/ConversationList";
import { ChatView } from "../components/ChatView";
import { showErrorToast } from "@/src/features/notifications/showErrorToast";

export default function AssistantPage() {
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);

  const utils = api.useUtils();

  // Fetch all conversations
  const { data: conversationsData, isLoading: isLoadingConversations } =
    api.assistantRouter.all.useQuery(
      { limit: 50 },
      {
        refetchOnWindowFocus: false,
      },
    );

  // Fetch selected conversation messages
  const { data: conversationData, isLoading: isLoadingMessages } =
    api.assistantRouter.byId.useQuery(
      { conversationId: selectedConversationId ?? "" },
      {
        enabled: !!selectedConversationId,
        refetchOnWindowFocus: false,
      },
    );

  // Create new conversation mutation
  const createConversation = api.assistantRouter.create.useMutation({
    onSuccess: (id) => {
      setSelectedConversationId(id);
      void utils.assistantRouter.all.invalidate();
    },
    onError: (error) => {
      showErrorToast("Failed to create conversation", error.message);
    },
  });

  // Send message mutation
  const sendMessage = api.assistantRouter.sendMessage.useMutation({
    onSuccess: () => {
      void utils.assistantRouter.byId.invalidate({
        conversationId: selectedConversationId ?? "",
      });
      void utils.assistantRouter.all.invalidate();
    },
    onError: (error) => {
      showErrorToast("Failed to send message", error.message);
    },
  });

  const handleNewConversation = () => {
    createConversation.mutate();
  };

  const handleSelectConversation = (id: string) => {
    setSelectedConversationId(id);
  };

  const handleSendMessage = (content: string) => {
    if (!selectedConversationId) return;
    sendMessage.mutate({
      conversationId: selectedConversationId,
      content,
    });
  };

  const conversations = conversationsData?.conversations ?? [];
  const messages = conversationData?.conversation?.messages ?? [];

  return (
    <Page
      withPadding={false}
      headerProps={{
        title: "Assistant",
        help: {
          description:
            "Chat with an AI assistant to get help with your LLM application development and debugging.",
        },
      }}
    >
      <div className="flex h-full">
        <ConversationList
          conversations={conversations}
          selectedId={selectedConversationId}
          onSelect={handleSelectConversation}
          onNewConversation={handleNewConversation}
          isLoading={isLoadingConversations || createConversation.isPending}
        />
        <div className="flex-1">
          {selectedConversationId ? (
            <ChatView
              messages={messages}
              onSendMessage={handleSendMessage}
              isLoading={isLoadingMessages}
              isSending={sendMessage.isPending}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <div className="text-center">
                <p className="mb-2">Select a conversation or start a new one</p>
                <p className="text-sm">
                  Click &quot;New Conversation&quot; to get started
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}
