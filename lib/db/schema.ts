import { pgTable, uuid, varchar, timestamp, text, decimal, integer, jsonb, pgEnum, primaryKey, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import type { AdapterAccount } from 'next-auth/adapters';

// =============================================================================
// ENUMS
// =============================================================================

export const userRoleEnum = pgEnum('user_role', ['owner', 'admin', 'read_write', 'read_only']);
export const journeyTypeEnum = pgEnum('journey_type', ['prototype', 'live']);
export const journeyStatusEnum = pgEnum('journey_status', ['draft', 'analyzing', 'completed', 'failed']);
export const platformTypeEnum = pgEnum('platform_type', ['mobile_app', 'mobile_web', 'tablet', 'desktop']);
export const journeySubtypeEnum = pgEnum('journey_subtype', ['onboarding', 'checkout', 'activation', 'retention', 'referral', 'upgrade', 'other']);
export const invitationStatusEnum = pgEnum('invitation_status', ['pending', 'accepted', 'expired', 'revoked']);
export const jobRoleEnum = pgEnum('job_role', [
  'product_manager',
  'product_designer',
  'ux_researcher',
  'growth_manager',
  'cpo',
  'ceo',
  'engineer',
  'data_analyst',
  'other'
]);

// =============================================================================
// NEXTAUTH TABLES
// =============================================================================

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  emailVerified: timestamp('email_verified', { mode: 'date' }),
  image: text('image'),
  password: varchar('password', { length: 255 }),
  jobRole: jobRoleEnum('job_role'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const accounts = pgTable('accounts', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 255 }).$type<AdapterAccount['type']>().notNull(),
  provider: varchar('provider', { length: 255 }).notNull(),
  providerAccountId: varchar('provider_account_id', { length: 255 }).notNull(),
  refresh_token: text('refresh_token'),
  access_token: text('access_token'),
  expires_at: integer('expires_at'),
  token_type: varchar('token_type', { length: 255 }),
  scope: varchar('scope', { length: 255 }),
  id_token: text('id_token'),
  session_state: varchar('session_state', { length: 255 }),
}, (account) => ({
  compoundKey: primaryKey({ columns: [account.provider, account.providerAccountId] }),
}));

export const sessions = pgTable('sessions', {
  sessionToken: varchar('session_token', { length: 255 }).notNull().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires', { mode: 'date' }).notNull(),
});

export const verificationTokens = pgTable('verification_tokens', {
  identifier: varchar('identifier', { length: 255 }).notNull(),
  token: varchar('token', { length: 255 }).notNull(),
  expires: timestamp('expires', { mode: 'date' }).notNull(),
}, (vt) => ({
  compoundKey: primaryKey({ columns: [vt.identifier, vt.token] }),
}));

// =============================================================================
// COMPANIES
// =============================================================================

export const companies = pgTable('companies', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  industry: varchar('industry', { length: 100 }).notNull(),
  geography: varchar('geography', { length: 50 }).notNull(),
  companySize: varchar('company_size', { length: 50 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  uniqueName: uniqueIndex('idx_companies_name_unique').on(table.name),
}));

// =============================================================================
// TEAMS
// =============================================================================

export const teams = pgTable('teams', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  uniqueNamePerCompany: uniqueIndex('idx_teams_company_name_unique').on(table.companyId, table.name),
}));

// =============================================================================
// TEAM MEMBERS
// =============================================================================

export const teamMembers = pgTable('team_members', {
  id: uuid('id').primaryKey().defaultRandom(),
  teamId: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }).notNull(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  role: userRoleEnum('role').default('read_write').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('idx_team_members_user_id').on(table.userId),
  teamIdIdx: index('idx_team_members_team_id').on(table.teamId),
}));

// =============================================================================
// OUTCOMES — MVP 3 (schema ready, UI comes later)
// =============================================================================

export const outcomes = pgTable('outcomes', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  description: text('description').notNull(),
  targetMetric: varchar('target_metric', { length: 255 }).notNull(),
  timeframe: varchar('timeframe', { length: 50 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// =============================================================================
// KEY RESULTS — MVP 3 (schema ready, UI comes later)
// =============================================================================

export const keyResults = pgTable('key_results', {
  id: uuid('id').primaryKey().defaultRandom(),
  teamId: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }).notNull(),
  outcomeId: uuid('outcome_id').references(() => outcomes.id, { onDelete: 'set null' }),
  description: text('description').notNull(),
  targetMetric: varchar('target_metric', { length: 255 }).notNull(),
  timeframe: varchar('timeframe', { length: 50 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// =============================================================================
// JOURNEYS
// =============================================================================

export const journeys = pgTable('journeys', {
  id: uuid('id').primaryKey().defaultRandom(),
  teamId: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  type: journeyTypeEnum('type').default('live').notNull(),
  subtype: journeySubtypeEnum('subtype').notNull(),
  platformType: platformTypeEnum('platform_type').default('desktop').notNull(),
  status: journeyStatusEnum('status').default('draft').notNull(),
  // Context overrides (inherits from company if null)
  industryOverride: varchar('industry_override', { length: 100 }),
  geographyOverride: varchar('geography_override', { length: 50 }),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  archivedAt: timestamp('archived_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  teamIdIdx: index('idx_journeys_team_id').on(table.teamId),
  statusIdx: index('idx_journeys_status').on(table.status),
  createdAtIdx: index('idx_journeys_created_at').on(table.createdAt),
}));

// =============================================================================
// JOURNEY STEPS
// =============================================================================

export const journeySteps = pgTable('journey_steps', {
  id: uuid('id').primaryKey().defaultRandom(),
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  stepOrder: integer('step_order').notNull(),
  screenshotUrl: text('screenshot_url'),
  conversionRate: decimal('conversion_rate', { precision: 5, scale: 2 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  journeyIdIdx: index('idx_journey_steps_journey_id').on(table.journeyId),
}));

// =============================================================================
// JOURNEY ANALYSES
// =============================================================================

export const journeyAnalyses = pgTable('journey_analyses', {
  id: uuid('id').primaryKey().defaultRandom(),
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'cascade' }).notNull(),
  globalScore: integer('global_score'),           // 0-100 overall funnel score
  summary: text('summary'),                        // AI-generated summary
  frictionPoints: jsonb('friction_points').notNull(),
  recommendations: jsonb('recommendations').notNull(),
  benchmarkData: jsonb('benchmark_data'),
  analyzedAt: timestamp('analyzed_at').defaultNow().notNull(),
  aiModel: varchar('ai_model', { length: 50 }),
  aiTokensInput: integer('ai_tokens_input'),
  aiTokensOutput: integer('ai_tokens_output'),
  aiCostUsd: decimal('ai_cost_usd', { precision: 10, scale: 4 }),
  processingTimeMs: integer('processing_time_ms'),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  journeyIdIdx: index('idx_journey_analyses_journey_id').on(table.journeyId),
  analyzedAtIdx: index('idx_journey_analyses_analyzed_at').on(table.analyzedAt),
}));

// =============================================================================
// JOURNEY → KEY RESULT MAPPINGS — MVP 3
// =============================================================================

export const journeyKrMappings = pgTable('journey_kr_mappings', {
  journeyId: uuid('journey_id').references(() => journeys.id, { onDelete: 'cascade' }).notNull(),
  keyResultId: uuid('key_result_id').references(() => keyResults.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  compoundKey: primaryKey({ columns: [table.journeyId, table.keyResultId] }),
  journeyIdIdx: index('idx_journey_kr_journey_id').on(table.journeyId),
  keyResultIdIdx: index('idx_journey_kr_key_result_id').on(table.keyResultId),
}));

// =============================================================================
// BENCHMARK DATA
// =============================================================================

export const benchmarkData = pgTable('benchmark_data', {
  id: uuid('id').primaryKey().defaultRandom(),
  journeySubtype: journeySubtypeEnum('journey_subtype').notNull(),
  industry: varchar('industry', { length: 100 }).notNull(),
  geography: varchar('geography', { length: 50 }).notNull(),
  platformType: platformTypeEnum('platform_type').notNull(),
  stepType: varchar('step_type', { length: 50 }),     // null = journey-level; set = step-level
  metricName: varchar('metric_name', { length: 100 }).notNull(),
  percentiles: jsonb('percentiles').notNull(),         // { p25, p50, p75, p90 }
  sampleSize: integer('sample_size').notNull(),
  collectedAt: timestamp('collected_at').defaultNow().notNull(),
}, (table) => ({
  lookupIdx: index('idx_benchmark_lookup').on(
    table.journeySubtype, table.industry, table.geography, table.platformType, table.metricName
  ),
}));

// =============================================================================
// INVITATIONS
// =============================================================================

export const invitations = pgTable('invitations', {
  id: uuid('id').primaryKey().defaultRandom(),
  teamId: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  role: userRoleEnum('role').notNull(),
  invitedBy: uuid('invited_by').references(() => users.id, { onDelete: 'set null' }),
  token: varchar('token', { length: 255 }).notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  status: invitationStatusEnum('status').notNull().default('pending'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  teamIdIdx: index('idx_invitations_team_id').on(table.teamId),
  tokenIdx: index('idx_invitations_token').on(table.token),
  statusIdx: index('idx_invitations_status').on(table.status),
}));

// =============================================================================
// RELATIONS
// =============================================================================

export const companiesRelations = relations(companies, ({ many }) => ({
  teams: many(teams),
  outcomes: many(outcomes),
}));

export const teamsRelations = relations(teams, ({ one, many }) => ({
  company: one(companies, { fields: [teams.companyId], references: [companies.id] }),
  members: many(teamMembers),
  journeys: many(journeys),
  keyResults: many(keyResults),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  team: one(teams, { fields: [teamMembers.teamId], references: [teams.id] }),
  user: one(users, { fields: [teamMembers.userId], references: [users.id] }),
}));

export const outcomesRelations = relations(outcomes, ({ one, many }) => ({
  company: one(companies, { fields: [outcomes.companyId], references: [companies.id] }),
  keyResults: many(keyResults),
}));

export const keyResultsRelations = relations(keyResults, ({ one, many }) => ({
  team: one(teams, { fields: [keyResults.teamId], references: [teams.id] }),
  outcome: one(outcomes, { fields: [keyResults.outcomeId], references: [outcomes.id] }),
  journeyMappings: many(journeyKrMappings),
}));

export const journeysRelations = relations(journeys, ({ one, many }) => ({
  team: one(teams, { fields: [journeys.teamId], references: [teams.id] }),
  createdBy: one(users, { fields: [journeys.createdBy], references: [users.id] }),
  steps: many(journeySteps),
  analyses: many(journeyAnalyses),
  krMappings: many(journeyKrMappings),
}));

export const journeyStepsRelations = relations(journeySteps, ({ one }) => ({
  journey: one(journeys, { fields: [journeySteps.journeyId], references: [journeys.id] }),
}));

export const journeyAnalysesRelations = relations(journeyAnalyses, ({ one }) => ({
  journey: one(journeys, { fields: [journeyAnalyses.journeyId], references: [journeys.id] }),
}));

export const journeyKrMappingsRelations = relations(journeyKrMappings, ({ one }) => ({
  journey: one(journeys, { fields: [journeyKrMappings.journeyId], references: [journeys.id] }),
  keyResult: one(keyResults, { fields: [journeyKrMappings.keyResultId], references: [keyResults.id] }),
}));

export const invitationsRelations = relations(invitations, ({ one }) => ({
  team: one(teams, { fields: [invitations.teamId], references: [teams.id] }),
  invitedBy: one(users, { fields: [invitations.invitedBy], references: [users.id] }),
}));
