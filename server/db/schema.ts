import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'

// Better Auth core tables. Keep these names and columns aligned with the Drizzle adapter.
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  role: text('role').notNull().default('member'),
  banned: boolean('banned').notNull().default(false),
  plan: text('plan').notNull().default('free'),
  createdAt: timestamp('created_at').notNull(),
  updatedAt: timestamp('updated_at').notNull()
}, (table) => [index('user_email_verified_idx').on(table.emailVerified)])

// Platform RBAC tables. The legacy user.role column remains for Better Auth
// compatibility; userRole is the source of truth for many-to-many assignments.
export const role = pgTable('role', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  description: text('description'),
  isSystem: boolean('is_system').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => [uniqueIndex('role_name_idx').on(table.name)])

export const menu = pgTable('menu', {
  id: text('id').primaryKey(),
  parentId: text('parent_id'),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  path: text('path'),
  icon: text('icon'),
  type: text('type').notNull().default('menu'),
  sort: integer('sort').notNull().default(0),
  visible: boolean('visible').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => [index('menu_parent_sort_idx').on(table.parentId, table.sort)])

export const permission = pgTable('permission', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => [uniqueIndex('permission_name_idx').on(table.name)])

export const userRole = pgTable('user_role', {
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  roleId: text('role_id').notNull().references(() => role.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').notNull().defaultNow()
}, (table) => [
  uniqueIndex('user_role_user_role_idx').on(table.userId, table.roleId),
  index('user_role_role_id_idx').on(table.roleId)
])

export const roleMenu = pgTable('role_menu', {
  roleId: text('role_id').notNull().references(() => role.id, { onDelete: 'cascade' }),
  menuId: text('menu_id').notNull().references(() => menu.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').notNull().defaultNow()
}, (table) => [
  uniqueIndex('role_menu_role_menu_idx').on(table.roleId, table.menuId),
  index('role_menu_menu_id_idx').on(table.menuId)
])

export const rolePermission = pgTable('role_permission', {
  roleId: text('role_id').notNull().references(() => role.id, { onDelete: 'cascade' }),
  permissionId: text('permission_id').notNull().references(() => permission.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').notNull().defaultNow()
}, (table) => [
  uniqueIndex('role_permission_role_permission_idx').on(table.roleId, table.permissionId),
  index('role_permission_permission_id_idx').on(table.permissionId)
])

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').notNull(),
  updatedAt: timestamp('updated_at').notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' })
}, (table) => [index('session_user_id_idx').on(table.userId), index('session_expires_at_idx').on(table.expiresAt)])

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').notNull(),
  updatedAt: timestamp('updated_at').notNull()
}, (table) => [
  uniqueIndex('account_provider_account_idx').on(table.providerId, table.accountId),
  index('account_user_id_idx').on(table.userId)
])

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => [index('verification_identifier_idx').on(table.identifier), index('verification_expires_at_idx').on(table.expiresAt)])

export const registrationSettings = pgTable('registration_settings', {
  id: text('id').primaryKey(),
  activationRequired: boolean('activation_required').notNull().default(false)
})

export const activationCode = pgTable('activation_code', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  description: text('description').notNull().default(''),
  enabled: boolean('enabled').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  firstUsedAt: timestamp('first_used_at')
}, (table) => [index('activation_code_created_idx').on(table.createdAt, table.id)])

export const waitingList = pgTable('waiting_list', {
  id: text('id').primaryKey(), email: text('email').notNull().unique(), consentAt: timestamp('consent_at'), createdAt: timestamp('created_at').notNull().defaultNow()
})

export const notification = pgTable('notification', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  type: text('type').notNull().default('info'),
  data: jsonb('data'),
  readAt: timestamp('read_at'),
  createdAt: timestamp('created_at').notNull().defaultNow()
}, (table) => [index('notification_user_created_idx').on(table.userId, table.createdAt), index('notification_user_read_idx').on(table.userId, table.readAt)])

// GEO product data model. Ingestion jobs can populate these tables later without
// coupling the dashboard to a particular search provider.
export const brand = pgTable('brand', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  domain: text('domain').notNull(),
  description: text('description'),
  locale: text('locale').notNull().default('en-US'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull(),
  updatedAt: timestamp('updated_at').notNull()
}, (table) => [index('brand_owner_id_idx').on(table.ownerId)])

export const prompt = pgTable('prompt', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull().references(() => brand.id, { onDelete: 'cascade' }),
  text: text('text').notNull(),
  category: text('category').notNull().default('general'),
  intent: text('intent'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull(),
  updatedAt: timestamp('updated_at').notNull()
}, (table) => [index('prompt_brand_id_idx').on(table.brandId)])

export const collectionCapture = pgTable('collection_capture', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull().references(() => brand.id, { onDelete: 'cascade' }),
  capturedAt: timestamp('captured_at').notNull(),
  createdAt: timestamp('created_at').notNull()
}, (table) => [index('collection_capture_brand_captured_idx').on(table.brandId, table.capturedAt)])

export const promptRun = pgTable('prompt_run', {
  id: text('id').primaryKey(),
  promptId: text('prompt_id').notNull().references(() => prompt.id, { onDelete: 'cascade' }),
  collectionId: text('collection_id').references(() => collectionCapture.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(),
  model: text('model'),
  answer: text('answer'),
  mentioned: boolean('mentioned').notNull().default(false),
  position: integer('position'),
  rawResponse: jsonb('raw_response'),
  ranAt: timestamp('ran_at').notNull()
}, (table) => [index('prompt_run_prompt_id_idx').on(table.promptId), index('prompt_run_ran_at_idx').on(table.ranAt), index('prompt_run_collection_idx').on(table.collectionId)])

export const visibilitySnapshot = pgTable('visibility_snapshot', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull().references(() => brand.id, { onDelete: 'cascade' }),
  collectionId: text('collection_id').references(() => collectionCapture.id, { onDelete: 'cascade' }),
  score: integer('score').notNull(),
  mentionRate: integer('mention_rate').notNull().default(0),
  citationCount: integer('citation_count').notNull().default(0),
  promptCount: integer('prompt_count').notNull().default(0),
  capturedAt: timestamp('captured_at').notNull()
}, (table) => [index('visibility_snapshot_brand_captured_idx').on(table.brandId, table.capturedAt), index('visibility_snapshot_collection_idx').on(table.collectionId)])

export const citation = pgTable('citation', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull().references(() => brand.id, { onDelete: 'cascade' }),
  promptRunId: text('prompt_run_id').references(() => promptRun.id, { onDelete: 'set null' }),
  url: text('url').notNull(),
  title: text('title'),
  domain: text('domain').notNull(),
  citedAt: timestamp('cited_at').notNull()
}, (table) => [index('citation_brand_id_idx').on(table.brandId), index('citation_prompt_run_id_idx').on(table.promptRunId)])

export const actionItem = pgTable('action_item', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull().references(() => brand.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  type: text('type').notNull().default('content'),
  status: text('status').notNull().default('open'),
  impact: integer('impact').notNull().default(0),
  dueAt: timestamp('due_at'),
  createdAt: timestamp('created_at').notNull(),
  updatedAt: timestamp('updated_at').notNull()
}, (table) => [index('action_item_brand_status_idx').on(table.brandId, table.status)])

// Structured analysis data is written by the external collection service.
// Keeping these tables separate from prompt_run makes the dashboard provider-agnostic.
export const entityFact = pgTable('entity_fact', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull().references(() => brand.id, { onDelete: 'cascade' }),
  factType: text('fact_type').notNull(),
  value: text('value').notNull(),
  sourceUrl: text('source_url'),
  confidence: integer('confidence').notNull().default(0),
  status: text('status').notNull().default('active'),
  observedAt: timestamp('observed_at').notNull(),
  createdAt: timestamp('created_at').notNull(),
  updatedAt: timestamp('updated_at').notNull()
}, (table) => [index('entity_fact_brand_type_idx').on(table.brandId, table.factType), index('entity_fact_brand_status_idx').on(table.brandId, table.status)])

export const competitor = pgTable('competitor', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull().references(() => brand.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  domain: text('domain'),
  mentionCount: integer('mention_count').notNull().default(0),
  averagePosition: integer('average_position'),
  observedAt: timestamp('observed_at').notNull(),
  createdAt: timestamp('created_at').notNull(),
  updatedAt: timestamp('updated_at').notNull()
}, (table) => [index('competitor_brand_idx').on(table.brandId), uniqueIndex('competitor_brand_name_idx').on(table.brandId, table.name)])

export const competitorObservation = pgTable('competitor_observation', {
  id: text('id').primaryKey(),
  collectionId: text('collection_id').notNull().references(() => collectionCapture.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  domain: text('domain'),
  mentionCount: integer('mention_count').notNull().default(0),
  averagePosition: integer('average_position'),
  observedAt: timestamp('observed_at').notNull()
}, (table) => [uniqueIndex('competitor_observation_collection_name_idx').on(table.collectionId, table.name), index('competitor_observation_collection_mentions_idx').on(table.collectionId, table.mentionCount)])

export const observationContext = pgTable('observation_context', {
  id: text('id').primaryKey(),
  promptRunId: text('prompt_run_id').notNull().references(() => promptRun.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(),
  model: text('model'),
  locale: text('locale'),
  region: text('region'),
  searchEnabled: boolean('search_enabled'),
  promptVersion: text('prompt_version'),
  metadata: jsonb('metadata')
}, (table) => [index('observation_context_run_idx').on(table.promptRunId)])

export const answerClaim = pgTable('answer_claim', {
  id: text('id').primaryKey(),
  promptRunId: text('prompt_run_id').notNull().references(() => promptRun.id, { onDelete: 'cascade' }),
  claim: text('claim').notNull(),
  claimType: text('claim_type').notNull().default('general'),
  sentiment: text('sentiment'),
  supported: boolean('supported'),
  confidence: integer('confidence').notNull().default(0),
  sourceUrl: text('source_url'),
  createdAt: timestamp('created_at').notNull()
}, (table) => [index('answer_claim_run_idx').on(table.promptRunId), index('answer_claim_support_idx').on(table.promptRunId, table.supported)])

export const sourceProfile = pgTable('source_profile', {
  id: text('id').primaryKey(),
  brandId: text('brand_id').notNull().references(() => brand.id, { onDelete: 'cascade' }),
  domain: text('domain').notNull(),
  sourceType: text('source_type').notNull().default('web'),
  citationCount: integer('citation_count').notNull().default(0),
  modelCoverage: integer('model_coverage').notNull().default(0),
  authority: integer('authority').notNull().default(0),
  lastCitedAt: timestamp('last_cited_at'),
  updatedAt: timestamp('updated_at').notNull()
}, (table) => [uniqueIndex('source_profile_brand_domain_idx').on(table.brandId, table.domain), index('source_profile_brand_authority_idx').on(table.brandId, table.authority)])
