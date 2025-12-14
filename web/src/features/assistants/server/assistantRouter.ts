import { env } from "@/src/env.mjs";
import {
  authenticatedProcedure,
  createTRPCRouter,
} from "@/src/server/api/trpc";
import { optionalPaginationZod, SenderType } from "@langfuse/shared";
import { encrypt } from "@langfuse/shared/encryption";
import {
  ChatMessageRole,
  ChatMessageType,
  fetchLLMCompletion,
  LLMAdapter,
  logger,
  traceException,
  type AssistantTextMessage,
  type ChatMessage,
  type UserMessage,
} from "@langfuse/shared/src/server";
import { TRPCError } from "@trpc/server";
import { Langfuse } from "langfuse";
import * as z from "zod/v4";

export const conversationSendMessageSchema = z.object({
  conversationId: z.string(),
  content: z.string().min(1).max(5000),
});

export const assistantRouter = createTRPCRouter({
  // Create new conversation
  create: authenticatedProcedure.mutation(async ({ ctx }) => {
    // TODO:2025-12-09:@LudovicSterlin: handle creation permissions
    // if (!ctx.session.user.canCreateConversations)
    //   throw new TRPCError({
    //     code: "FORBIDDEN",
    //     message: "You do not have permission to create conversations",
    //   });

    const conversation = await ctx.prisma.conversation.create({
      data: {
        userId: ctx.session.user.id,
      },
    });

    return conversation.id;
  }),
  // Send message, get assistant reply
  sendMessage: authenticatedProcedure
    .input(conversationSendMessageSchema)
    .mutation(async ({ input, ctx }) => {
      // Verify conversation belongs to user
      const conversation = await ctx.prisma.conversation.findFirst({
        where: {
          id: input.conversationId,
          userId: ctx.session.user.id,
        },
      });

      if (!conversation) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Conversation not found",
        });
      }

      // Store user message
      const userMessage = await ctx.prisma.message.create({
        data: {
          conversationId: input.conversationId,
          content: input.content,
          sender: SenderType.USER,
        },
      });

      // Set conversation name from first message if not already set
      // TODO: Use LLM to generate a better name based on conversation content
      if (!conversation.name) {
        const truncatedName =
          input.content.length > 50
            ? input.content.slice(0, 50) + "..."
            : input.content;
        await ctx.prisma.conversation.update({
          where: { id: input.conversationId },
          data: { name: truncatedName },
        });
      }

      // Fetch conversation history for context
      const existingMessages = await ctx.prisma.message.findMany({
        where: { conversationId: input.conversationId },
        orderBy: { timestamp: "asc" },
      });

      // Build chat messages array for LLM
      const chatMessages: ChatMessage[] = existingMessages.map<
        AssistantTextMessage | UserMessage
      >((m) =>
        m.sender === SenderType.USER
          ? {
              role: ChatMessageRole.User,
              type: ChatMessageType.User,
              content: m.content,
            }
          : {
              role: ChatMessageRole.Assistant,
              type: ChatMessageType.AssistantText,
              content: m.content,
            },
      );

      // Add current user message
      chatMessages.push({
        role: ChatMessageRole.User,
        content: input.content,
        type: ChatMessageType.User,
      });

      // Initialize Langfuse for tracing LLM calls
      // Uses LANGFUSE_AI_FEATURES_PUBLIC_KEY, LANGFUSE_AI_FEATURES_SECRET_KEY, LANGFUSE_AI_FEATURES_HOST from env
      // For local dev, set these to point to your demo project API keys
      const langfuse = new Langfuse({
        secretKey: env.LANGFUSE_AI_FEATURES_SECRET_KEY,
        publicKey: env.LANGFUSE_AI_FEATURES_PUBLIC_KEY,
        baseUrl: env.LANGFUSE_AI_FEATURES_HOST,
      });

      const trace = langfuse.trace({
        name: "assistant-conversation",
        userId: ctx.session.user.id,
        sessionId: input.conversationId, // Link all messages in same conversation
        metadata: { conversationId: input.conversationId },
      });

      const model = "gemini-2.5-flash-lite";
      const generation = trace.generation({
        name: "assistant-response",
        input: chatMessages,
        model,
      });

      // Call LLM (with fallback if no API key)
      let assistantReply: string;

      if (env.ASSISTANT_DEFAULT_API_KEY) {
        try {
          assistantReply = await fetchLLMCompletion({
            streaming: false,
            messages: chatMessages,
            modelParams: {
              provider: "aistudio",
              adapter: LLMAdapter.GoogleAIStudio,
              model,
              temperature: 0.7,
              max_tokens: 1000,
            },
            llmConnection: {
              secretKey: encrypt(env.ASSISTANT_DEFAULT_API_KEY),
            },
          });
        } catch (error) {
          logger.error("Failed to call LLM", { error });
          traceException(error);
          assistantReply =
            "Sorry, I encountered an error while processing your request. Please try again.";
        }
      } else {
        assistantReply =
          "Configure ASSISTANT_DEFAULT_API_KEY in your environment to enable AI responses.";
      }

      generation.end({
        output: assistantReply,
      });

      // Store assistant message
      const assistantMessage = await ctx.prisma.message.create({
        data: {
          conversationId: input.conversationId,
          content: assistantReply,
          sender: SenderType.ASSISTANT,
        },
      });

      // Flush traces to Langfuse
      await langfuse.flushAsync();

      return {
        userMessage,
        assistantMessage,
      };
    }),
  // list all conversations for the user
  all: authenticatedProcedure
    .input(
      z.object({
        ...optionalPaginationZod,
      }),
    )
    .query(async ({ input, ctx }) => {
      try {
        // TODO:2025-12-09:@LudovicSterlin: FUTURE handle perms

        const userId = ctx.session.user.id;

        const conversations = await ctx.prisma.conversation.findMany({
          where: { userId },
          orderBy: { startedAt: "desc" },
          take: input.limit,
          skip:
            input.page && input.limit ? input.page * input.limit : undefined,
          include: {
            _count: {
              select: { messages: true },
            },
          },
        });

        return {
          conversations,
        };
      } catch (error) {
        logger.error(error);
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Fetching conversations failed.",
        });
      }
    }),
  // Delete conversation
  delete: authenticatedProcedure
    .input(z.object({ conversationId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.session.user.id;

      // Verify conversation belongs to user before deleting
      const conversation = await ctx.prisma.conversation.findFirst({
        where: {
          id: input.conversationId,
          userId,
        },
      });

      if (!conversation) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Conversation not found",
        });
      }

      // Delete conversation (messages cascade automatically via FK)
      await ctx.prisma.conversation.delete({
        where: { id: input.conversationId },
      });

      return { success: true };
    }),
  // get conversation history by id
  byId: authenticatedProcedure
    .input(z.object({ conversationId: z.string() }))
    .query(async ({ input, ctx }) => {
      try {
        // TODO:2025-12-09:@LudovicSterlin: handle perms

        const userId = ctx.session.user.id;
        const conversation = await ctx.prisma.conversation.findUnique({
          where: { id: input.conversationId, userId },
          include: { messages: true },
        });

        if (!conversation) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Conversation not found",
          });
        }

        return {
          conversation,
        };
      } catch (error) {
        logger.error(error);
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Fetching conversation history failed.",
        });
      }
    }),
});
