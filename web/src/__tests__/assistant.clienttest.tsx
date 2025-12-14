/**
 * @fileoverview Unit Tests for Assistant Chat Components
 *
 * Tests for:
 * - ChatInput: user input handling, send on Enter, disabled state
 * - ChatMessage: rendering user and assistant messages
 * - ChatView: message list rendering, loading states
 * - ConversationList: conversation display, selection, delete button
 *
 * Uses Jest and React Testing Library for component testing.
 */

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";

// Mock scrollIntoView which is not available in jsdom
Element.prototype.scrollIntoView = jest.fn();

import { ChatInput } from "@/src/features/assistants/components/ChatInput";
import { ChatMessage } from "@/src/features/assistants/components/ChatMessage";
import { ChatView } from "@/src/features/assistants/components/ChatView";
import { ConversationList } from "@/src/features/assistants/components/ConversationList";
import { SenderType } from "@langfuse/shared";

describe("ChatInput Component", () => {
  describe("Basic Rendering", () => {
    test("renders textarea and send button", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} />);

      expect(screen.getByRole("textbox")).toBeInTheDocument();
      expect(screen.getByRole("button")).toBeInTheDocument();
    });

    test("renders with custom placeholder", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} placeholder="Ask me anything..." />);

      expect(
        screen.getByPlaceholderText("Ask me anything..."),
      ).toBeInTheDocument();
    });

    test("renders default placeholder", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} />);

      expect(
        screen.getByPlaceholderText("Type a message..."),
      ).toBeInTheDocument();
    });
  });

  describe("User Input", () => {
    test("updates input value when typing", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} />);

      const textarea = screen.getByRole("textbox");
      fireEvent.change(textarea, { target: { value: "Hello world" } });

      expect(textarea).toHaveValue("Hello world");
    });

    test("calls onSend with message when button clicked", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} />);

      const textarea = screen.getByRole("textbox");
      fireEvent.change(textarea, { target: { value: "Test message" } });

      const button = screen.getByRole("button");
      fireEvent.click(button);

      expect(onSend).toHaveBeenCalledWith("Test message");
    });

    test("clears input after sending", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} />);

      const textarea = screen.getByRole("textbox");
      fireEvent.change(textarea, { target: { value: "Test message" } });
      fireEvent.click(screen.getByRole("button"));

      expect(textarea).toHaveValue("");
    });

    test("sends message on Enter key (without Shift)", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} />);

      const textarea = screen.getByRole("textbox");
      fireEvent.change(textarea, { target: { value: "Enter test" } });
      fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });

      expect(onSend).toHaveBeenCalledWith("Enter test");
    });

    test("does not send on Shift+Enter (allows multiline)", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} />);

      const textarea = screen.getByRole("textbox");
      fireEvent.change(textarea, { target: { value: "Line 1" } });
      fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });

      expect(onSend).not.toHaveBeenCalled();
    });

    test("does not send empty or whitespace-only messages", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} />);

      const textarea = screen.getByRole("textbox");
      fireEvent.change(textarea, { target: { value: "   " } });
      fireEvent.click(screen.getByRole("button"));

      expect(onSend).not.toHaveBeenCalled();
    });

    test("trims whitespace from message", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} />);

      const textarea = screen.getByRole("textbox");
      fireEvent.change(textarea, { target: { value: "  hello world  " } });
      fireEvent.click(screen.getByRole("button"));

      expect(onSend).toHaveBeenCalledWith("hello world");
    });
  });

  describe("Disabled State", () => {
    test("disables textarea when disabled prop is true", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} disabled={true} />);

      expect(screen.getByRole("textbox")).toBeDisabled();
    });

    test("does not call onSend when disabled", () => {
      const onSend = jest.fn();
      render(<ChatInput onSend={onSend} disabled={true} />);

      const textarea = screen.getByRole("textbox");
      fireEvent.change(textarea, { target: { value: "Test" } });
      fireEvent.keyDown(textarea, { key: "Enter" });

      expect(onSend).not.toHaveBeenCalled();
    });
  });
});

describe("ChatMessage Component", () => {
  const mockTimestamp = new Date("2024-01-15T10:30:00Z");

  describe("Rendering", () => {
    test("renders user message content", () => {
      render(
        <ChatMessage
          content="Hello from user"
          sender={SenderType.USER}
          timestamp={mockTimestamp}
        />,
      );

      expect(screen.getByText("Hello from user")).toBeInTheDocument();
    });

    test("renders assistant message content", () => {
      render(
        <ChatMessage
          content="Hello from assistant"
          sender={SenderType.ASSISTANT}
          timestamp={mockTimestamp}
        />,
      );

      expect(screen.getByText("Hello from assistant")).toBeInTheDocument();
    });

    test("displays formatted timestamp", () => {
      render(
        <ChatMessage
          content="Test"
          sender={SenderType.USER}
          timestamp={mockTimestamp}
        />,
      );

      // Check that some time format is displayed
      expect(screen.getByText(/\d{1,2}:\d{2}/)).toBeInTheDocument();
    });
  });

  describe("Styling", () => {
    test("user messages are right-aligned", () => {
      const { container } = render(
        <ChatMessage
          content="User message"
          sender={SenderType.USER}
          timestamp={mockTimestamp}
        />,
      );

      const messageWrapper = container.firstChild as HTMLElement;
      expect(messageWrapper).toHaveClass("flex-row-reverse");
    });

    test("assistant messages are left-aligned", () => {
      const { container } = render(
        <ChatMessage
          content="Assistant message"
          sender={SenderType.ASSISTANT}
          timestamp={mockTimestamp}
        />,
      );

      const messageWrapper = container.firstChild as HTMLElement;
      expect(messageWrapper).toHaveClass("flex-row");
    });
  });
});

describe("ChatView Component", () => {
  const mockMessages = [
    {
      id: "msg-1",
      content: "Hello",
      sender: SenderType.USER,
      timestamp: new Date("2024-01-15T10:00:00Z"),
      conversationId: "conv-1",
    },
    {
      id: "msg-2",
      content: "Hi there!",
      sender: SenderType.ASSISTANT,
      timestamp: new Date("2024-01-15T10:01:00Z"),
      conversationId: "conv-1",
    },
  ];

  describe("Message Rendering", () => {
    test("renders all messages", () => {
      render(<ChatView messages={mockMessages} onSendMessage={jest.fn()} />);

      expect(screen.getByText("Hello")).toBeInTheDocument();
      expect(screen.getByText("Hi there!")).toBeInTheDocument();
    });

    test("shows empty state when no messages", () => {
      render(<ChatView messages={[]} onSendMessage={jest.fn()} />);

      expect(
        screen.getByText("Start a conversation by sending a message"),
      ).toBeInTheDocument();
    });
  });

  describe("Loading States", () => {
    test("shows loading spinner when isLoading is true", () => {
      render(
        <ChatView messages={[]} onSendMessage={jest.fn()} isLoading={true} />,
      );

      // Loader2 icon should be present (has animate-spin class)
      const spinner = document.querySelector(".animate-spin");
      expect(spinner).toBeInTheDocument();
    });

    test("shows typing indicator when isSending is true", () => {
      render(
        <ChatView
          messages={mockMessages}
          onSendMessage={jest.fn()}
          isSending={true}
        />,
      );

      expect(screen.getByText("Assistant is typing...")).toBeInTheDocument();
    });
  });

  describe("Input Integration", () => {
    test("includes ChatInput component", () => {
      render(<ChatView messages={[]} onSendMessage={jest.fn()} />);

      expect(screen.getByRole("textbox")).toBeInTheDocument();
    });

    test("disables input when isSending", () => {
      render(
        <ChatView messages={[]} onSendMessage={jest.fn()} isSending={true} />,
      );

      expect(screen.getByRole("textbox")).toBeDisabled();
    });

    test("shows waiting placeholder when isSending", () => {
      render(
        <ChatView messages={[]} onSendMessage={jest.fn()} isSending={true} />,
      );

      expect(
        screen.getByPlaceholderText("Waiting for response..."),
      ).toBeInTheDocument();
    });
  });
});

describe("ConversationList Component", () => {
  const mockConversations = [
    {
      id: "conv-1",
      name: "First conversation",
      startedAt: new Date("2024-01-15T10:00:00Z"),
      userId: "user-1",
      _count: { messages: 5 },
    },
    {
      id: "conv-2",
      name: null,
      startedAt: new Date("2024-01-14T10:00:00Z"),
      userId: "user-1",
      _count: { messages: 2 },
    },
  ];

  describe("Rendering", () => {
    test("renders all conversations", () => {
      render(
        <ConversationList
          conversations={mockConversations}
          selectedId={null}
          onSelect={jest.fn()}
          onNewConversation={jest.fn()}
          onDelete={jest.fn()}
        />,
      );

      expect(screen.getByText("First conversation")).toBeInTheDocument();
      // Second conversation should show fallback name
      expect(screen.getByText(/Conversation conv-2/)).toBeInTheDocument();
    });

    test("shows empty state when no conversations", () => {
      render(
        <ConversationList
          conversations={[]}
          selectedId={null}
          onSelect={jest.fn()}
          onNewConversation={jest.fn()}
          onDelete={jest.fn()}
        />,
      );

      expect(screen.getByText("No conversations yet")).toBeInTheDocument();
    });

    test("displays message count for each conversation", () => {
      render(
        <ConversationList
          conversations={mockConversations}
          selectedId={null}
          onSelect={jest.fn()}
          onNewConversation={jest.fn()}
          onDelete={jest.fn()}
        />,
      );

      expect(screen.getByText(/5 messages/)).toBeInTheDocument();
      expect(screen.getByText(/2 messages/)).toBeInTheDocument();
    });

    test("displays conversation dates", () => {
      render(
        <ConversationList
          conversations={mockConversations}
          selectedId={null}
          onSelect={jest.fn()}
          onNewConversation={jest.fn()}
          onDelete={jest.fn()}
        />,
      );

      // Dates should be formatted (e.g., "1/15/2024" or "15/01/2024" depending on locale)
      expect(
        screen.getByText(/1\/15\/2024|15\/01\/2024|15\.01\.2024/),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/1\/14\/2024|14\/01\/2024|14\.01\.2024/),
      ).toBeInTheDocument();
    });

    test("renders New Conversation button", () => {
      render(
        <ConversationList
          conversations={[]}
          selectedId={null}
          onSelect={jest.fn()}
          onNewConversation={jest.fn()}
          onDelete={jest.fn()}
        />,
      );

      expect(
        screen.getByRole("button", { name: /New Conversation/ }),
      ).toBeInTheDocument();
    });
  });

  describe("Selection", () => {
    test("calls onSelect when conversation clicked", () => {
      const onSelect = jest.fn();
      render(
        <ConversationList
          conversations={mockConversations}
          selectedId={null}
          onSelect={onSelect}
          onNewConversation={jest.fn()}
          onDelete={jest.fn()}
        />,
      );

      fireEvent.click(screen.getByText("First conversation"));

      expect(onSelect).toHaveBeenCalledWith("conv-1");
    });

    test("calls onNewConversation when button clicked", () => {
      const onNewConversation = jest.fn();
      render(
        <ConversationList
          conversations={[]}
          selectedId={null}
          onSelect={jest.fn()}
          onNewConversation={onNewConversation}
          onDelete={jest.fn()}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /New Conversation/ }));

      expect(onNewConversation).toHaveBeenCalled();
    });
  });

  describe("Delete Functionality", () => {
    test("renders delete button for each conversation", () => {
      render(
        <ConversationList
          conversations={mockConversations}
          selectedId={null}
          onSelect={jest.fn()}
          onNewConversation={jest.fn()}
          onDelete={jest.fn()}
        />,
      );

      const deleteButtons = screen.getAllByLabelText("Delete conversation");
      expect(deleteButtons).toHaveLength(2);
    });

    test("shows confirmation dialog when delete clicked", () => {
      render(
        <ConversationList
          conversations={mockConversations}
          selectedId={null}
          onSelect={jest.fn()}
          onNewConversation={jest.fn()}
          onDelete={jest.fn()}
        />,
      );

      const deleteButtons = screen.getAllByLabelText("Delete conversation");
      fireEvent.click(deleteButtons[0]);

      expect(screen.getByText("Delete conversation?")).toBeInTheDocument();
      expect(
        screen.getByText("This action cannot be undone."),
      ).toBeInTheDocument();
    });

    test("calls onDelete when confirmed", () => {
      const onDelete = jest.fn();
      render(
        <ConversationList
          conversations={mockConversations}
          selectedId={null}
          onSelect={jest.fn()}
          onNewConversation={jest.fn()}
          onDelete={onDelete}
        />,
      );

      // Click delete button
      const deleteButtons = screen.getAllByLabelText("Delete conversation");
      fireEvent.click(deleteButtons[0]);

      // Click confirm in dialog
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));

      expect(onDelete).toHaveBeenCalledWith("conv-1");
    });

    test("does not call onDelete when cancelled", () => {
      const onDelete = jest.fn();
      render(
        <ConversationList
          conversations={mockConversations}
          selectedId={null}
          onSelect={jest.fn()}
          onNewConversation={jest.fn()}
          onDelete={onDelete}
        />,
      );

      // Click delete button
      const deleteButtons = screen.getAllByLabelText("Delete conversation");
      fireEvent.click(deleteButtons[0]);

      // Click cancel in dialog
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(onDelete).not.toHaveBeenCalled();
    });
  });
});
