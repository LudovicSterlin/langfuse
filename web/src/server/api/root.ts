import { cloudBillingRouter } from "@/src/ee/features/billing/server/cloudBillingRouter";
import { spendAlertRouter } from "@/src/ee/features/billing/server/spendAlertRouter";
import { uiCustomizationRouter } from "@/src/ee/features/ui-customization/uiCustomizationRouter";
import { queueAssignmentRouter } from "@/src/features/annotation-queues/server/annotationQueueAssignmentsRouter";
import { queueItemRouter } from "@/src/features/annotation-queues/server/annotationQueueItemsRouter";
import { queueRouter } from "@/src/features/annotation-queues/server/annotationQueuesRouter";
import { assistantRouter } from "@/src/features/assistants/server/assistantRouter";
import { credentialsRouter } from "@/src/features/auth-credentials/server/credentialsRouter";
import { automationsRouter } from "@/src/features/automations/server/router";
import { backgroundMigrationsRouter } from "@/src/features/background-migrations/server/background-migrations-router";
import { batchExportRouter } from "@/src/features/batch-exports/server/batchExport";
import { blobStorageIntegrationRouter } from "@/src/features/blobstorage-integration/blobstorage-integration-router";
import { cloudStatusRouter } from "@/src/features/cloud-status-notification/server/cloud-status-router";
import { dashboardRouter } from "@/src/features/dashboard/server/dashboard-router";
import { datasetRouter } from "@/src/features/datasets/server/dataset-router";
import { defaultEvalModelRouter } from "@/src/features/evals/server/defaultEvalModelRouter";
import { evalRouter } from "@/src/features/evals/server/router";
import { eventsRouter } from "@/src/features/events/server/eventsRouter";
import { experimentsRouter } from "@/src/features/experiments/server/router";
import { llmApiKeyRouter } from "@/src/features/llm-api-key/server/router";
import { llmSchemaRouter } from "@/src/features/llm-schemas/server/router";
import { llmToolRouter } from "@/src/features/llm-tools/server/router";
import { mixpanelIntegrationRouter } from "@/src/features/mixpanel-integration/mixpanel-integration-router";
import { naturalLanguageFilterRouter } from "@/src/features/natural-language-filters/server/router";
import { organizationsRouter } from "@/src/features/organizations/server/organizationRouter";
import { posthogIntegrationRouter } from "@/src/features/posthog-integration/posthog-integration-router";
import { projectsRouter } from "@/src/features/projects/server/projectsRouter";
import { promptRouter } from "@/src/features/prompts/server/routers/promptRouter";
import { organizationApiKeysRouter } from "@/src/features/public-api/server/organizationApiKeyRouter";
import { projectApiKeysRouter } from "@/src/features/public-api/server/projectApiKeyRouter";
import { membersRouter } from "@/src/features/rbac/server/membersRouter";
import { scoreAnalyticsRouter } from "@/src/features/score-analytics/server/scoreAnalyticsRouter";
import { slackRouter } from "@/src/features/slack/server/router";
import { plainRouter } from "@/src/features/support-chat/trpc/plainRouter";
import { tableRouter } from "@/src/features/table/server/tableRouter";
import { commentReactionsRouter } from "@/src/server/api/routers/commentReactions";
import { commentsRouter } from "@/src/server/api/routers/comments";
import { mediaRouter } from "@/src/server/api/routers/media";
import { modelRouter } from "@/src/server/api/routers/models";
import { notificationPreferencesRouter } from "@/src/server/api/routers/notificationPreferences";
import { observationsRouter } from "@/src/server/api/routers/observations";
import { publicRouter } from "@/src/server/api/routers/public";
import { scoreConfigsRouter } from "@/src/server/api/routers/scoreConfigs";
import { sessionRouter } from "@/src/server/api/routers/sessions";
import { surveysRouter } from "@/src/server/api/routers/surveys";
import { TableViewPresetsRouter } from "@/src/server/api/routers/tableViewPresets";
import { userAccountRouter } from "@/src/server/api/routers/userAccount";
import { userRouter } from "@/src/server/api/routers/users";
import { utilsRouter } from "@/src/server/api/routers/utilities";
import { createTRPCRouter } from "@/src/server/api/trpc";
import { auditLogsRouter } from "./routers/auditLogs";
import { dashboardWidgetRouter } from "./routers/dashboardWidgets";
import { generationsRouter } from "./routers/generations";
import { scoresRouter } from "./routers/scores";
import { traceRouter } from "./routers/traces";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  annotationQueues: queueRouter,
  annotationQueueItems: queueItemRouter,
  annotationQueueAssignments: queueAssignmentRouter,
  assistantRouter: assistantRouter,
  batchExport: batchExportRouter,
  traces: traceRouter,
  sessions: sessionRouter,
  generations: generationsRouter,
  events: eventsRouter,
  scores: scoresRouter,
  scoreAnalytics: scoreAnalyticsRouter,
  scoreConfigs: scoreConfigsRouter,
  dashboard: dashboardRouter,
  organizations: organizationsRouter,
  organizationApiKeys: organizationApiKeysRouter,
  projects: projectsRouter,
  users: userRouter,
  userAccount: userAccountRouter,
  projectApiKeys: projectApiKeysRouter,
  members: membersRouter,
  datasets: datasetRouter,
  cloudBilling: cloudBillingRouter,
  spendAlerts: spendAlertRouter,
  observations: observationsRouter,
  prompts: promptRouter,
  models: modelRouter,
  evals: evalRouter,
  defaultLlmModel: defaultEvalModelRouter,
  experiments: experimentsRouter,
  posthogIntegration: posthogIntegrationRouter,
  mixpanelIntegration: mixpanelIntegrationRouter,
  blobStorageIntegration: blobStorageIntegrationRouter,
  llmApiKey: llmApiKeyRouter,
  llmSchemas: llmSchemaRouter,
  llmTools: llmToolRouter,
  public: publicRouter,
  credentials: credentialsRouter,
  utilities: utilsRouter,
  uiCustomization: uiCustomizationRouter,
  comments: commentsRouter,
  commentReactions: commentReactionsRouter,
  media: mediaRouter,
  backgroundMigrations: backgroundMigrationsRouter,
  auditLogs: auditLogsRouter,
  table: tableRouter,
  cloudStatus: cloudStatusRouter,
  dashboardWidgets: dashboardWidgetRouter,
  TableViewPresets: TableViewPresetsRouter,
  automations: automationsRouter,
  slack: slackRouter,
  plainRouter: plainRouter,
  surveys: surveysRouter,
  naturalLanguageFilters: naturalLanguageFilterRouter,
  notificationPreferences: notificationPreferencesRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
