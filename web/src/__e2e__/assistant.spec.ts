import { expect, test } from "@playwright/test";

/**
 * E2E Test: Assistant Feature - Full User Flow
 *
 * Tests the complete assistant workflow:
 * 1. Login
 * 2. Navigate to Assistant
 * 3. Create a new conversation
 * 4. Send 2 messages
 * 5. Verify conversation name is set from first message
 * 6. Delete the conversation
 */
test.describe("Assistant Feature", () => {
  // Increase timeout for LLM API calls (2 minutes)
  test.describe.configure({ timeout: 120000 });

  test.beforeEach(async ({ page }) => {
    // Login
    await page.goto("/auth/sign-in");
    await page.fill('input[name="email"]', "demo@langfuse.com");
    await page.fill('input[type="password"]', "password");
    await page.click(
      'button[data-testid="submit-email-password-sign-in-form"]',
    );
    await page.waitForTimeout(2000);
    await expect(page).toHaveURL("/");
  });

  test("complete conversation flow: create, send messages, delete", async ({
    page,
  }) => {
    // Navigate to Assistant page
    await page.goto("/assistant");
    await page.waitForTimeout(1000);

    // Verify we're on the assistant page
    await expect(
      page.getByRole("heading", { name: "Assistant" }),
    ).toBeVisible();

    // Click "New Conversation" button
    await page.click('button:has-text("New Conversation")');
    await page.waitForTimeout(500);

    // Verify textarea is available
    const textarea = page.locator("textarea");
    await expect(textarea).toBeVisible();

    // Send first message
    const firstMessage = "Hello, this is my first test message";
    await textarea.fill(firstMessage);
    await textarea.press("Enter");

    // Wait for response (LLM call or fallback)
    await page.waitForTimeout(20000); // Allow time for LLM API call

    // Verify first message appears in chat area (use locator('p') to target message content, not sidebar)
    await expect(
      page.locator("p").filter({ hasText: firstMessage }),
    ).toBeVisible();

    // Verify assistant response appears (either real LLM response or fallback message)
    // The assistant message container should have some content
    const assistantMessages = page.locator('[class*="bg-muted"]');
    await expect(assistantMessages.first()).toBeVisible();

    // Verify conversation name is set in the sidebar (truncated first message)
    await expect(
      page.locator('[class*="truncate"]').filter({ hasText: "Hello" }),
    ).toBeVisible();

    // Send second message
    await textarea.fill("This is my second message");
    await textarea.press("Enter");
    await page.waitForTimeout(20000); // Allow time for LLM API call

    // Verify second message and response (in chat area)
    await expect(
      page.locator("p").filter({ hasText: "This is my second message" }),
    ).toBeVisible();

    // Verify we have at least 4 messages (2 user + 2 assistant)
    // Each message has a <p> with whitespace-pre-wrap class
    const messageCount = await page.locator("p.whitespace-pre-wrap").count();
    expect(messageCount).toBeGreaterThanOrEqual(4);

    // Delete the conversation
    // Hover over conversation to reveal delete button
    const conversationItem = page.locator('[class*="group"]').first();
    await conversationItem.hover();

    // Click delete button
    await page.click('button[aria-label="Delete conversation"]');

    // Confirm deletion in dialog
    await expect(page.getByText("Delete conversation?")).toBeVisible();
    await page.click('button:has-text("Delete")');

    await page.waitForTimeout(500);

    // Verify conversation is deleted (should show empty state or no selection)
    await expect(
      page.getByText("Select a conversation or start a new one"),
    ).toBeVisible();
  });

  test("conversation name updates from first message", async ({ page }) => {
    await page.goto("/assistant");
    await page.waitForTimeout(1000);

    // Create new conversation
    await page.click('button:has-text("New Conversation")');
    await page.waitForTimeout(500);

    // Send a message with specific content to verify naming
    const textarea = page.locator("textarea");
    const testMessage = "Testing conversation naming feature";
    await textarea.fill(testMessage);
    await textarea.press("Enter");

    await page.waitForTimeout(20000); // Allow time for LLM API call

    // Verify the conversation in the sidebar shows the message content as name
    const sidebar = page.locator('[class*="w-64"]'); // ConversationList width
    await expect(sidebar.getByText(/Testing conversation/)).toBeVisible();
  });
});
