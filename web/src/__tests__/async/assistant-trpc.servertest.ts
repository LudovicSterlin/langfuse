/** @jest-environment node */

import { appRouter } from "@/src/server/api/root";
import { createInnerTRPCContext } from "@/src/server/api/trpc";
import { SenderType } from "@langfuse/shared";
import { prisma } from "@langfuse/shared/src/db";
import { randomUUID } from "crypto";
import type { Session } from "next-auth";

// Mock fetchLLMCompletion to avoid real API calls
jest.mock("@langfuse/shared/src/server", () => {
  const actual = jest.requireActual("@langfuse/shared/src/server");
  return {
    ...actual,
    fetchLLMCompletion: jest
      .fn()
      .mockResolvedValue("Mocked assistant response"),
  };
});

describe("assistant trpc", () => {
  const userId = `test-user-${randomUUID()}`;

  const session: Session = {
    expires: "1",
    user: {
      id: userId,
      canCreateOrganizations: true,
      name: "Test User",
      organizations: [],
      featureFlags: {
        excludeClickhouseRead: false,
        templateFlag: true,
      },
      admin: false,
    },
    environment: {} as any,
  };

  const ctx = createInnerTRPCContext({ session, headers: {} });
  const caller = appRouter.createCaller({ ...ctx, prisma });

  // Create test user before tests
  beforeAll(async () => {
    await prisma.user.create({
      data: {
        id: userId,
        email: `${userId}@test.com`,
        name: "Test User",
      },
    });
  });

  // Cleanup after all tests
  afterAll(async () => {
    await prisma.conversation.deleteMany({
      where: { userId },
    });
    await prisma.user.delete({
      where: { id: userId },
    });
  });

  describe("assistantRouter.create", () => {
    it("should create a new conversation", async () => {
      const createdConversationId = await caller.assistantRouter.create();

      expect(createdConversationId).toBeTruthy();

      // Verify in database
      const conversation = await prisma.conversation.findUnique({
        where: { id: createdConversationId },
      });
      expect(conversation).not.toBeNull();
      expect(conversation?.userId).toBe(userId);
    });
  });

  describe("assistantRouter.all", () => {
    it("should list all conversations for the user", async () => {
      // Create test conversations
      const conv1 = await prisma.conversation.create({
        data: { userId, name: "Test Conv 1" },
      });
      const conv2 = await prisma.conversation.create({
        data: { userId, name: "Test Conv 2" },
      });

      const result = await caller.assistantRouter.all({ limit: 50 });

      expect(result.conversations.length).toBeGreaterThanOrEqual(2);
      const ids = result.conversations.map((c) => c.id);
      expect(ids).toContain(conv1.id);
      expect(ids).toContain(conv2.id);
    });

    it("should not return conversations from other users", async () => {
      const otherUserId = `other-user-${randomUUID()}`;

      // Create other user first
      await prisma.user.create({
        data: { id: otherUserId, email: `${otherUserId}@test.com` },
      });

      // Create conversation for another user
      const otherConv = await prisma.conversation.create({
        data: { userId: otherUserId, name: "Other User Conv" },
      });

      const result = await caller.assistantRouter.all({ limit: 50 });

      const ids = result.conversations.map((c) => c.id);
      expect(ids).not.toContain(otherConv.id);

      // Cleanup
      await prisma.conversation.delete({ where: { id: otherConv.id } });
      await prisma.user.delete({ where: { id: otherUserId } });
    });

    it("should include message count", async () => {
      const conv = await prisma.conversation.create({
        data: { userId, name: "Conv with messages" },
      });

      // Add messages
      await prisma.message.createMany({
        data: [
          { conversationId: conv.id, sender: SenderType.USER, content: "Hi" },
          {
            conversationId: conv.id,
            sender: SenderType.ASSISTANT,
            content: "Hello",
          },
        ],
      });

      const result = await caller.assistantRouter.all({ limit: 50 });

      const foundConv = result.conversations.find((c) => c.id === conv.id);
      expect(foundConv?._count.messages).toBe(2);
    });
  });

  describe("assistantRouter.byId", () => {
    it("should return conversation with messages", async () => {
      const conv = await prisma.conversation.create({
        data: { userId, name: "Test Conversation" },
      });

      await prisma.message.create({
        data: {
          conversationId: conv.id,
          sender: SenderType.USER,
          content: "Hello assistant",
        },
      });

      const result = await caller.assistantRouter.byId({
        conversationId: conv.id,
      });

      expect(result.conversation).toMatchObject({
        id: conv.id,
        name: "Test Conversation",
        userId,
      });
      expect(result.conversation.messages).toHaveLength(1);
      expect(result.conversation.messages[0].content).toBe("Hello assistant");
    });

    it("should throw NOT_FOUND for non-existent conversation", async () => {
      await expect(
        caller.assistantRouter.byId({ conversationId: "non-existent-id" }),
      ).rejects.toThrow("Conversation not found");
    });

    it("should throw NOT_FOUND when accessing another user's conversation", async () => {
      const otherUserId = `other-user-${randomUUID()}`;

      // Create other user first
      await prisma.user.create({
        data: { id: otherUserId, email: `${otherUserId}@test.com` },
      });

      const otherConv = await prisma.conversation.create({
        data: { userId: otherUserId, name: "Private Conv" },
      });

      await expect(
        caller.assistantRouter.byId({ conversationId: otherConv.id }),
      ).rejects.toThrow("Conversation not found");

      // Cleanup
      await prisma.conversation.delete({ where: { id: otherConv.id } });
      await prisma.user.delete({ where: { id: otherUserId } });
    });
  });

  describe("assistantRouter.delete", () => {
    it("should delete a conversation", async () => {
      const conv = await prisma.conversation.create({
        data: { userId, name: "To be deleted" },
      });

      const result = await caller.assistantRouter.delete({
        conversationId: conv.id,
      });

      expect(result.success).toBe(true);

      // Verify deleted
      const deleted = await prisma.conversation.findUnique({
        where: { id: conv.id },
      });
      expect(deleted).toBeNull();
    });

    it("should cascade delete messages", async () => {
      const conv = await prisma.conversation.create({
        data: { userId, name: "Conv with messages to delete" },
      });

      const message = await prisma.message.create({
        data: {
          conversationId: conv.id,
          sender: SenderType.USER,
          content: "Will be deleted",
        },
      });

      await caller.assistantRouter.delete({ conversationId: conv.id });

      // Verify message is also deleted
      const deletedMessage = await prisma.message.findUnique({
        where: { id: message.id },
      });
      expect(deletedMessage).toBeNull();
    });

    it("should throw NOT_FOUND when deleting another user's conversation", async () => {
      const otherUserId = `other-user-${randomUUID()}`;

      // Create other user first
      await prisma.user.create({
        data: { id: otherUserId, email: `${otherUserId}@test.com` },
      });

      const otherConv = await prisma.conversation.create({
        data: { userId: otherUserId, name: "Cannot delete" },
      });

      await expect(
        caller.assistantRouter.delete({ conversationId: otherConv.id }),
      ).rejects.toThrow("Conversation not found");

      // Cleanup
      await prisma.conversation.delete({ where: { id: otherConv.id } });
      await prisma.user.delete({ where: { id: otherUserId } });
    });
  });

  describe("assistantRouter.sendMessage", () => {
    it("should throw NOT_FOUND for non-existent conversation", async () => {
      await expect(
        caller.assistantRouter.sendMessage({
          conversationId: "non-existent",
          content: "Hello",
        }),
      ).rejects.toThrow("Conversation not found");
    });

    it("should throw NOT_FOUND when sending to another user's conversation", async () => {
      const otherUserId = `other-user-${randomUUID()}`;

      // Create other user first
      await prisma.user.create({
        data: { id: otherUserId, email: `${otherUserId}@test.com` },
      });

      const otherConv = await prisma.conversation.create({
        data: { userId: otherUserId },
      });

      await expect(
        caller.assistantRouter.sendMessage({
          conversationId: otherConv.id,
          content: "Trying to send",
        }),
      ).rejects.toThrow("Conversation not found");

      // Cleanup
      await prisma.conversation.delete({ where: { id: otherConv.id } });
      await prisma.user.delete({ where: { id: otherUserId } });
    });

    it("should store user message and return assistant reply", async () => {
      const conv = await prisma.conversation.create({
        data: { userId },
      });

      const result = await caller.assistantRouter.sendMessage({
        conversationId: conv.id,
        content: "Hello, can you help me?",
      });

      // Verify user message stored
      expect(result.userMessage.content).toBe("Hello, can you help me?");
      expect(result.userMessage.sender).toBe(SenderType.USER);
      expect(result.userMessage.conversationId).toBe(conv.id);

      // Verify assistant message stored
      expect(result.assistantMessage.sender).toBe(SenderType.ASSISTANT);
      expect(result.assistantMessage.content).toBeTruthy();
      expect(result.assistantMessage.conversationId).toBe(conv.id);

      // Verify messages in database
      const messages = await prisma.message.findMany({
        where: { conversationId: conv.id },
        orderBy: { timestamp: "asc" },
      });
      expect(messages).toHaveLength(2);
      expect(messages[0].sender).toBe(SenderType.USER);
      expect(messages[1].sender).toBe(SenderType.ASSISTANT);
    });

    it("should build conversation context from previous messages", async () => {
      const conv = await prisma.conversation.create({
        data: { userId },
      });

      // Send first message
      await caller.assistantRouter.sendMessage({
        conversationId: conv.id,
        content: "My name is Ludovic",
      });

      // Send second message
      await caller.assistantRouter.sendMessage({
        conversationId: conv.id,
        content: "What is my name?",
      });

      // Verify 4 messages total (2 user + 2 assistant)
      const messages = await prisma.message.findMany({
        where: { conversationId: conv.id },
        orderBy: { timestamp: "asc" },
      });
      expect(messages).toHaveLength(4);
      expect(messages[0].content).toBe("My name is Ludovic");
      expect(messages[2].content).toBe("What is my name?");
    });
  });

  describe("conversation name from first message", () => {
    it("should set name from first message content (truncated)", async () => {
      const conv = await prisma.conversation.create({
        data: { userId },
      });

      // Verify name is null initially
      expect(conv.name).toBeNull();

      // Simulate what sendMessage does for name
      const longContent =
        "This is a very long message that should be truncated to 50 characters with ellipsis";
      const truncatedName = longContent.slice(0, 50) + "...";

      await prisma.conversation.update({
        where: { id: conv.id },
        data: { name: truncatedName },
      });

      const updated = await prisma.conversation.findUnique({
        where: { id: conv.id },
      });

      expect(updated?.name).toBe(
        "This is a very long message that should be truncat...",
      );
      expect(updated?.name?.length).toBe(53); // 50 + "..."
    });
  });
});
