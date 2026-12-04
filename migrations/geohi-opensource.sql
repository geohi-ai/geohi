/*
 Navicat Premium Dump SQL

 Source Server         : testpgsql
 Source Server Type    : PostgreSQL
 Source Server Version : 150005 (150005)
 Source Host           : 113.31.102.136:5433
 Source Catalog        : geohi-opensource
 Source Schema         : public

 Target Server Type    : PostgreSQL
 Target Server Version : 150005 (150005)
 File Encoding         : 65001

 Date: 05/12/2026 02:04:29
*/


-- ----------------------------
-- Table structure for account
-- ----------------------------
DROP TABLE IF EXISTS "public"."account";
CREATE TABLE "public"."account" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "account_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "provider_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "user_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "access_token" text COLLATE "pg_catalog"."default",
  "refresh_token" text COLLATE "pg_catalog"."default",
  "id_token" text COLLATE "pg_catalog"."default",
  "access_token_expires_at" timestamp(6),
  "refresh_token_expires_at" timestamp(6),
  "scope" text COLLATE "pg_catalog"."default",
  "password" text COLLATE "pg_catalog"."default",
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."account" OWNER TO "postgres";

-- ----------------------------
-- Table structure for action_item
-- ----------------------------
DROP TABLE IF EXISTS "public"."action_item";
CREATE TABLE "public"."action_item" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "title" text COLLATE "pg_catalog"."default" NOT NULL,
  "description" text COLLATE "pg_catalog"."default",
  "type" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'content'::text,
  "status" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'open'::text,
  "impact" int4 NOT NULL DEFAULT 0,
  "due_at" timestamp(6),
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."action_item" OWNER TO "postgres";

-- ----------------------------
-- Table structure for answer_claim
-- ----------------------------
DROP TABLE IF EXISTS "public"."answer_claim";
CREATE TABLE "public"."answer_claim" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "prompt_run_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "claim" text COLLATE "pg_catalog"."default" NOT NULL,
  "claim_type" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'general'::text,
  "sentiment" text COLLATE "pg_catalog"."default",
  "supported" bool,
  "confidence" int4 NOT NULL DEFAULT 0,
  "source_url" text COLLATE "pg_catalog"."default",
  "created_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."answer_claim" OWNER TO "postgres";

-- ----------------------------
-- Table structure for archived_experiment
-- ----------------------------
DROP TABLE IF EXISTS "public"."archived_experiment";
CREATE TABLE "public"."archived_experiment" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "title" text COLLATE "pg_catalog"."default" NOT NULL,
  "hypothesis" text COLLATE "pg_catalog"."default",
  "change_url" text COLLATE "pg_catalog"."default",
  "status" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'planned'::text,
  "before_snapshot_id" text COLLATE "pg_catalog"."default",
  "after_snapshot_id" text COLLATE "pg_catalog"."default",
  "result" text COLLATE "pg_catalog"."default",
  "confidence" int4 NOT NULL DEFAULT 0,
  "started_at" timestamp(6),
  "completed_at" timestamp(6),
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."archived_experiment" OWNER TO "postgres";

-- ----------------------------
-- Table structure for brand
-- ----------------------------
DROP TABLE IF EXISTS "public"."brand";
CREATE TABLE "public"."brand" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "name" text COLLATE "pg_catalog"."default" NOT NULL,
  "domain" text COLLATE "pg_catalog"."default" NOT NULL,
  "description" text COLLATE "pg_catalog"."default",
  "locale" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'en-US'::text,
  "is_active" bool NOT NULL DEFAULT true,
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL,
  "owner_id" text COLLATE "pg_catalog"."default" NOT NULL
)
;
ALTER TABLE "public"."brand" OWNER TO "postgres";

-- ----------------------------
-- Table structure for captures
-- ----------------------------
DROP TABLE IF EXISTS "public"."captures";
CREATE TABLE "public"."captures" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "provider" text COLLATE "pg_catalog"."default" NOT NULL,
  "query" text COLLATE "pg_catalog"."default" NOT NULL,
  "request" jsonb NOT NULL,
  "status" text COLLATE "pg_catalog"."default" NOT NULL,
  "result" jsonb,
  "error" text COLLATE "pg_catalog"."default",
  "created_at" timestamptz(6) NOT NULL DEFAULT now(),
  "updated_at" timestamptz(6) NOT NULL DEFAULT now(),
  "dispatch_pending" bool NOT NULL DEFAULT false,
  "progress" jsonb
)
;
ALTER TABLE "public"."captures" OWNER TO "postgres";

-- ----------------------------
-- Table structure for citation
-- ----------------------------
DROP TABLE IF EXISTS "public"."citation";
CREATE TABLE "public"."citation" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "prompt_run_id" text COLLATE "pg_catalog"."default",
  "url" text COLLATE "pg_catalog"."default" NOT NULL,
  "title" text COLLATE "pg_catalog"."default",
  "domain" text COLLATE "pg_catalog"."default" NOT NULL,
  "cited_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."citation" OWNER TO "postgres";

-- ----------------------------
-- Table structure for collection_capture
-- ----------------------------
DROP TABLE IF EXISTS "public"."collection_capture";
CREATE TABLE "public"."collection_capture" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "captured_at" timestamp(6) NOT NULL,
  "created_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."collection_capture" OWNER TO "postgres";

-- ----------------------------
-- Table structure for collection_schedule
-- ----------------------------
DROP TABLE IF EXISTS "public"."collection_schedule";
CREATE TABLE "public"."collection_schedule" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "name" text COLLATE "pg_catalog"."default" NOT NULL,
  "frequency" text COLLATE "pg_catalog"."default" NOT NULL,
  "run_time" text COLLATE "pg_catalog"."default" NOT NULL,
  "weekday" text COLLATE "pg_catalog"."default" NOT NULL,
  "timezone" text COLLATE "pg_catalog"."default" NOT NULL,
  "member_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "provider_ids" text[] COLLATE "pg_catalog"."default" NOT NULL,
  "prompt_scope" text COLLATE "pg_catalog"."default" NOT NULL,
  "enabled" bool NOT NULL DEFAULT true,
  "next_run" timestamptz(6),
  "last_job_id" text COLLATE "pg_catalog"."default",
  "created_at" timestamptz(6) NOT NULL DEFAULT now()
)
;
ALTER TABLE "public"."collection_schedule" OWNER TO "postgres";

-- ----------------------------
-- Table structure for competitor
-- ----------------------------
DROP TABLE IF EXISTS "public"."competitor";
CREATE TABLE "public"."competitor" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "name" text COLLATE "pg_catalog"."default" NOT NULL,
  "domain" text COLLATE "pg_catalog"."default",
  "mention_count" int4 NOT NULL DEFAULT 0,
  "average_position" int4,
  "observed_at" timestamp(6) NOT NULL,
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."competitor" OWNER TO "postgres";

-- ----------------------------
-- Table structure for competitor_monitor
-- ----------------------------
DROP TABLE IF EXISTS "public"."competitor_monitor";
CREATE TABLE "public"."competitor_monitor" (
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "revision" text COLLATE "pg_catalog"."default" NOT NULL,
  "websites" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "competitors" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "analyzed_at" timestamptz(6),
  "evidence" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "updated_at" timestamptz(6) NOT NULL DEFAULT now()
)
;
ALTER TABLE "public"."competitor_monitor" OWNER TO "postgres";

-- ----------------------------
-- Table structure for competitor_observation
-- ----------------------------
DROP TABLE IF EXISTS "public"."competitor_observation";
CREATE TABLE "public"."competitor_observation" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "collection_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "name" text COLLATE "pg_catalog"."default" NOT NULL,
  "domain" text COLLATE "pg_catalog"."default",
  "mention_count" int4 NOT NULL DEFAULT 0,
  "average_position" int4,
  "observed_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."competitor_observation" OWNER TO "postgres";

-- ----------------------------
-- Table structure for content_optimization_draft
-- ----------------------------
DROP TABLE IF EXISTS "public"."content_optimization_draft";
CREATE TABLE "public"."content_optimization_draft" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "prompt_id" text COLLATE "pg_catalog"."default",
  "target_website" text COLLATE "pg_catalog"."default",
  "title" text COLLATE "pg_catalog"."default" NOT NULL,
  "content" text COLLATE "pg_catalog"."default" NOT NULL,
  "optimized_prompt" text COLLATE "pg_catalog"."default",
  "locale" text COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamptz(6) NOT NULL DEFAULT now(),
  "updated_at" timestamptz(6) NOT NULL DEFAULT now(),
  "research" jsonb NOT NULL DEFAULT '{}'::jsonb
)
;
ALTER TABLE "public"."content_optimization_draft" OWNER TO "postgres";

-- ----------------------------
-- Table structure for entity_fact
-- ----------------------------
DROP TABLE IF EXISTS "public"."entity_fact";
CREATE TABLE "public"."entity_fact" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "fact_type" text COLLATE "pg_catalog"."default" NOT NULL,
  "value" text COLLATE "pg_catalog"."default" NOT NULL,
  "source_url" text COLLATE "pg_catalog"."default",
  "confidence" int4 NOT NULL DEFAULT 0,
  "status" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'active'::text,
  "observed_at" timestamp(6) NOT NULL,
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."entity_fact" OWNER TO "postgres";

-- ----------------------------
-- Table structure for menu
-- ----------------------------
DROP TABLE IF EXISTS "public"."menu";
CREATE TABLE "public"."menu" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "parent_id" text COLLATE "pg_catalog"."default",
  "name" text COLLATE "pg_catalog"."default" NOT NULL,
  "code" text COLLATE "pg_catalog"."default" NOT NULL,
  "path" text COLLATE "pg_catalog"."default",
  "icon" text COLLATE "pg_catalog"."default",
  "type" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'menu'::text,
  "sort" int4 NOT NULL DEFAULT 0,
  "visible" bool NOT NULL DEFAULT true,
  "created_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
)
;
ALTER TABLE "public"."menu" OWNER TO "postgres";

-- ----------------------------
-- Table structure for notification
-- ----------------------------
DROP TABLE IF EXISTS "public"."notification";
CREATE TABLE "public"."notification" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "user_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "title" text COLLATE "pg_catalog"."default" NOT NULL,
  "body" text COLLATE "pg_catalog"."default" NOT NULL,
  "type" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'info'::text,
  "read_at" timestamp(6),
  "created_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "data" jsonb
)
;
ALTER TABLE "public"."notification" OWNER TO "postgres";

-- ----------------------------
-- Table structure for observation_context
-- ----------------------------
DROP TABLE IF EXISTS "public"."observation_context";
CREATE TABLE "public"."observation_context" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "prompt_run_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "provider" text COLLATE "pg_catalog"."default" NOT NULL,
  "model" text COLLATE "pg_catalog"."default",
  "locale" text COLLATE "pg_catalog"."default",
  "region" text COLLATE "pg_catalog"."default",
  "search_enabled" bool,
  "prompt_version" text COLLATE "pg_catalog"."default",
  "metadata" jsonb
)
;
ALTER TABLE "public"."observation_context" OWNER TO "postgres";

-- ----------------------------
-- Table structure for permission
-- ----------------------------
DROP TABLE IF EXISTS "public"."permission";
CREATE TABLE "public"."permission" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "name" text COLLATE "pg_catalog"."default" NOT NULL,
  "code" text COLLATE "pg_catalog"."default" NOT NULL,
  "description" text COLLATE "pg_catalog"."default",
  "created_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
)
;
ALTER TABLE "public"."permission" OWNER TO "postgres";

-- ----------------------------
-- Table structure for project
-- ----------------------------
DROP TABLE IF EXISTS "public"."project";
CREATE TABLE "public"."project" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "workspace_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "name" text COLLATE "pg_catalog"."default" NOT NULL,
  "domain" text COLLATE "pg_catalog"."default" NOT NULL,
  "description" text COLLATE "pg_catalog"."default",
  "locale" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'en-US'::text,
  "is_active" bool NOT NULL DEFAULT true,
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."project" OWNER TO "postgres";

-- ----------------------------
-- Table structure for prompt
-- ----------------------------
DROP TABLE IF EXISTS "public"."prompt";
CREATE TABLE "public"."prompt" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "text" text COLLATE "pg_catalog"."default" NOT NULL,
  "category" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'general'::text,
  "intent" text COLLATE "pg_catalog"."default",
  "is_active" bool NOT NULL DEFAULT true,
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."prompt" OWNER TO "postgres";

-- ----------------------------
-- Table structure for prompt_run
-- ----------------------------
DROP TABLE IF EXISTS "public"."prompt_run";
CREATE TABLE "public"."prompt_run" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "prompt_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "provider" text COLLATE "pg_catalog"."default" NOT NULL,
  "model" text COLLATE "pg_catalog"."default",
  "answer" text COLLATE "pg_catalog"."default",
  "mentioned" bool NOT NULL DEFAULT false,
  "position" int4,
  "raw_response" jsonb,
  "ran_at" timestamp(6) NOT NULL,
  "collection_id" text COLLATE "pg_catalog"."default"
)
;
ALTER TABLE "public"."prompt_run" OWNER TO "postgres";

-- ----------------------------
-- Table structure for role
-- ----------------------------
DROP TABLE IF EXISTS "public"."role";
CREATE TABLE "public"."role" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "name" text COLLATE "pg_catalog"."default" NOT NULL,
  "code" text COLLATE "pg_catalog"."default" NOT NULL,
  "description" text COLLATE "pg_catalog"."default",
  "is_system" bool NOT NULL DEFAULT false,
  "created_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
)
;
ALTER TABLE "public"."role" OWNER TO "postgres";

-- ----------------------------
-- Table structure for role_menu
-- ----------------------------
DROP TABLE IF EXISTS "public"."role_menu";
CREATE TABLE "public"."role_menu" (
  "role_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "menu_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
)
;
ALTER TABLE "public"."role_menu" OWNER TO "postgres";

-- ----------------------------
-- Table structure for role_permission
-- ----------------------------
DROP TABLE IF EXISTS "public"."role_permission";
CREATE TABLE "public"."role_permission" (
  "role_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "permission_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
)
;
ALTER TABLE "public"."role_permission" OWNER TO "postgres";

-- ----------------------------
-- Table structure for session
-- ----------------------------
DROP TABLE IF EXISTS "public"."session";
CREATE TABLE "public"."session" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "expires_at" timestamp(6) NOT NULL,
  "token" text COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL,
  "ip_address" text COLLATE "pg_catalog"."default",
  "user_agent" text COLLATE "pg_catalog"."default",
  "user_id" text COLLATE "pg_catalog"."default" NOT NULL
)
;
ALTER TABLE "public"."session" OWNER TO "postgres";

-- ----------------------------
-- Table structure for source_profile
-- ----------------------------
DROP TABLE IF EXISTS "public"."source_profile";
CREATE TABLE "public"."source_profile" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "domain" text COLLATE "pg_catalog"."default" NOT NULL,
  "source_type" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'web'::text,
  "citation_count" int4 NOT NULL DEFAULT 0,
  "model_coverage" int4 NOT NULL DEFAULT 0,
  "authority" int4 NOT NULL DEFAULT 0,
  "last_cited_at" timestamp(6),
  "updated_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."source_profile" OWNER TO "postgres";

-- ----------------------------
-- Table structure for user
-- ----------------------------
DROP TABLE IF EXISTS "public"."user";
CREATE TABLE "public"."user" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "name" text COLLATE "pg_catalog"."default" NOT NULL,
  "email" text COLLATE "pg_catalog"."default" NOT NULL,
  "email_verified" bool NOT NULL DEFAULT false,
  "image" text COLLATE "pg_catalog"."default",
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL,
  "role" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'member'::text,
  "plan" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'free'::text,
  "banned" bool NOT NULL DEFAULT false
)
;
ALTER TABLE "public"."user" OWNER TO "postgres";

-- ----------------------------
-- Table structure for user_role
-- ----------------------------
DROP TABLE IF EXISTS "public"."user_role";
CREATE TABLE "public"."user_role" (
  "user_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "role_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
)
;
ALTER TABLE "public"."user_role" OWNER TO "postgres";

-- ----------------------------
-- Table structure for verification
-- ----------------------------
DROP TABLE IF EXISTS "public"."verification";
CREATE TABLE "public"."verification" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "identifier" text COLLATE "pg_catalog"."default" NOT NULL,
  "value" text COLLATE "pg_catalog"."default" NOT NULL,
  "expires_at" timestamp(6) NOT NULL,
  "created_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
)
;
ALTER TABLE "public"."verification" OWNER TO "postgres";

-- ----------------------------
-- Table structure for visibility_snapshot
-- ----------------------------
DROP TABLE IF EXISTS "public"."visibility_snapshot";
CREATE TABLE "public"."visibility_snapshot" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "brand_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "score" int4 NOT NULL,
  "mention_rate" int4 NOT NULL DEFAULT 0,
  "citation_count" int4 NOT NULL DEFAULT 0,
  "prompt_count" int4 NOT NULL DEFAULT 0,
  "captured_at" timestamp(6) NOT NULL,
  "collection_id" text COLLATE "pg_catalog"."default"
)
;
ALTER TABLE "public"."visibility_snapshot" OWNER TO "postgres";

-- ----------------------------
-- Table structure for waiting_list
-- ----------------------------
DROP TABLE IF EXISTS "public"."waiting_list";
CREATE TABLE "public"."waiting_list" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "email" text COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamp(6) NOT NULL DEFAULT now(),
  "consent_at" timestamp(6)
)
;
ALTER TABLE "public"."waiting_list" OWNER TO "postgres";

-- ----------------------------
-- Table structure for workspace
-- ----------------------------
DROP TABLE IF EXISTS "public"."workspace";
CREATE TABLE "public"."workspace" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "name" text COLLATE "pg_catalog"."default" NOT NULL,
  "slug" text COLLATE "pg_catalog"."default" NOT NULL,
  "owner_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "plan" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'free'::text,
  "created_at" timestamp(6) NOT NULL,
  "updated_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."workspace" OWNER TO "postgres";

-- ----------------------------
-- Table structure for workspace_invitation
-- ----------------------------
DROP TABLE IF EXISTS "public"."workspace_invitation";
CREATE TABLE "public"."workspace_invitation" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "workspace_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "invitee_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "invited_by_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "role" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'member'::text,
  "status" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'pending'::text,
  "created_at" timestamp(6) NOT NULL,
  "responded_at" timestamp(6)
)
;
ALTER TABLE "public"."workspace_invitation" OWNER TO "postgres";

-- ----------------------------
-- Table structure for workspace_member
-- ----------------------------
DROP TABLE IF EXISTS "public"."workspace_member";
CREATE TABLE "public"."workspace_member" (
  "id" text COLLATE "pg_catalog"."default" NOT NULL,
  "workspace_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "user_id" text COLLATE "pg_catalog"."default" NOT NULL,
  "role" text COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'member'::text,
  "created_at" timestamp(6) NOT NULL
)
;
ALTER TABLE "public"."workspace_member" OWNER TO "postgres";

-- ----------------------------
-- Indexes structure for table account
-- ----------------------------
CREATE UNIQUE INDEX "account_provider_account_idx" ON "public"."account" USING btree (
  "provider_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "account_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "account_user_id_idx" ON "public"."account" USING btree (
  "user_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table account
-- ----------------------------
ALTER TABLE "public"."account" ADD CONSTRAINT "account_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table action_item
-- ----------------------------
CREATE INDEX "action_item_brand_status_idx" ON "public"."action_item" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "status" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table action_item
-- ----------------------------
ALTER TABLE "public"."action_item" ADD CONSTRAINT "action_item_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table answer_claim
-- ----------------------------
CREATE INDEX "answer_claim_run_idx" ON "public"."answer_claim" USING btree (
  "prompt_run_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "answer_claim_support_idx" ON "public"."answer_claim" USING btree (
  "prompt_run_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "supported" "pg_catalog"."bool_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table answer_claim
-- ----------------------------
ALTER TABLE "public"."answer_claim" ADD CONSTRAINT "answer_claim_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table archived_experiment
-- ----------------------------
CREATE INDEX "archived_experiment_brand_status_idx" ON "public"."archived_experiment" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "status" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table archived_experiment
-- ----------------------------
ALTER TABLE "public"."archived_experiment" ADD CONSTRAINT "experiment_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table brand
-- ----------------------------
CREATE INDEX "brand_owner_id_idx" ON "public"."brand" USING btree (
  "owner_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table brand
-- ----------------------------
ALTER TABLE "public"."brand" ADD CONSTRAINT "brand_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table captures
-- ----------------------------
CREATE INDEX "captures_dispatch_pending_idx" ON "public"."captures" USING btree (
  "created_at" "pg_catalog"."timestamptz_ops" ASC NULLS LAST,
  "id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
) WHERE dispatch_pending;
CREATE INDEX "captures_provider_created_idx" ON "public"."captures" USING btree (
  "provider" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "created_at" "pg_catalog"."timestamptz_ops" DESC NULLS FIRST
);

-- ----------------------------
-- Checks structure for table captures
-- ----------------------------
ALTER TABLE "public"."captures" ADD CONSTRAINT "captures_status_check" CHECK (status = ANY (ARRAY['queued'::text, 'active'::text, 'completed'::text, 'failed'::text]));

-- ----------------------------
-- Primary Key structure for table captures
-- ----------------------------
ALTER TABLE "public"."captures" ADD CONSTRAINT "captures_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table citation
-- ----------------------------
CREATE INDEX "citation_brand_id_idx" ON "public"."citation" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "citation_prompt_run_id_idx" ON "public"."citation" USING btree (
  "prompt_run_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table citation
-- ----------------------------
ALTER TABLE "public"."citation" ADD CONSTRAINT "citation_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table collection_capture
-- ----------------------------
CREATE INDEX "collection_capture_brand_captured_idx" ON "public"."collection_capture" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "captured_at" "pg_catalog"."timestamp_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table collection_capture
-- ----------------------------
ALTER TABLE "public"."collection_capture" ADD CONSTRAINT "collection_capture_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table collection_schedule
-- ----------------------------
CREATE INDEX "collection_schedule_brand_idx" ON "public"."collection_schedule" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "created_at" "pg_catalog"."timestamptz_ops" DESC NULLS FIRST
);
CREATE INDEX "collection_schedule_due_idx" ON "public"."collection_schedule" USING btree (
  "next_run" "pg_catalog"."timestamptz_ops" ASC NULLS LAST
) WHERE enabled;

-- ----------------------------
-- Checks structure for table collection_schedule
-- ----------------------------
ALTER TABLE "public"."collection_schedule" ADD CONSTRAINT "collection_schedule_frequency_check" CHECK (frequency = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text]));
ALTER TABLE "public"."collection_schedule" ADD CONSTRAINT "collection_schedule_prompt_scope_check" CHECK (prompt_scope = ANY (ARRAY['tracked'::text, 'all'::text]));

-- ----------------------------
-- Primary Key structure for table collection_schedule
-- ----------------------------
ALTER TABLE "public"."collection_schedule" ADD CONSTRAINT "collection_schedule_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table competitor
-- ----------------------------
CREATE INDEX "competitor_brand_idx" ON "public"."competitor" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE UNIQUE INDEX "competitor_brand_name_idx" ON "public"."competitor" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "name" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table competitor
-- ----------------------------
ALTER TABLE "public"."competitor" ADD CONSTRAINT "competitor_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Primary Key structure for table competitor_monitor
-- ----------------------------
ALTER TABLE "public"."competitor_monitor" ADD CONSTRAINT "competitor_monitor_pkey" PRIMARY KEY ("brand_id");

-- ----------------------------
-- Indexes structure for table competitor_observation
-- ----------------------------
CREATE INDEX "competitor_observation_collection_mentions_idx" ON "public"."competitor_observation" USING btree (
  "collection_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "mention_count" "pg_catalog"."int4_ops" ASC NULLS LAST
);
CREATE UNIQUE INDEX "competitor_observation_collection_name_idx" ON "public"."competitor_observation" USING btree (
  "collection_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "name" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table competitor_observation
-- ----------------------------
ALTER TABLE "public"."competitor_observation" ADD CONSTRAINT "competitor_observation_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table content_optimization_draft
-- ----------------------------
CREATE INDEX "content_optimization_brand_created_idx" ON "public"."content_optimization_draft" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "created_at" "pg_catalog"."timestamptz_ops" DESC NULLS FIRST
);

-- ----------------------------
-- Primary Key structure for table content_optimization_draft
-- ----------------------------
ALTER TABLE "public"."content_optimization_draft" ADD CONSTRAINT "content_optimization_draft_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table entity_fact
-- ----------------------------
CREATE INDEX "entity_fact_brand_status_idx" ON "public"."entity_fact" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "status" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "entity_fact_brand_type_idx" ON "public"."entity_fact" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "fact_type" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table entity_fact
-- ----------------------------
ALTER TABLE "public"."entity_fact" ADD CONSTRAINT "entity_fact_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table menu
-- ----------------------------
CREATE INDEX "menu_parent_sort_idx" ON "public"."menu" USING btree (
  "parent_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "sort" "pg_catalog"."int4_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table menu
-- ----------------------------
ALTER TABLE "public"."menu" ADD CONSTRAINT "menu_code_key" UNIQUE ("code");

-- ----------------------------
-- Primary Key structure for table menu
-- ----------------------------
ALTER TABLE "public"."menu" ADD CONSTRAINT "menu_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table notification
-- ----------------------------
CREATE INDEX "notification_user_created_idx" ON "public"."notification" USING btree (
  "user_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "created_at" "pg_catalog"."timestamp_ops" ASC NULLS LAST
);
CREATE INDEX "notification_user_read_idx" ON "public"."notification" USING btree (
  "user_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "read_at" "pg_catalog"."timestamp_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table notification
-- ----------------------------
ALTER TABLE "public"."notification" ADD CONSTRAINT "notification_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table observation_context
-- ----------------------------
CREATE INDEX "observation_context_run_idx" ON "public"."observation_context" USING btree (
  "prompt_run_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table observation_context
-- ----------------------------
ALTER TABLE "public"."observation_context" ADD CONSTRAINT "observation_context_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table permission
-- ----------------------------
CREATE UNIQUE INDEX "permission_name_idx" ON "public"."permission" USING btree (
  "name" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table permission
-- ----------------------------
ALTER TABLE "public"."permission" ADD CONSTRAINT "permission_code_key" UNIQUE ("code");

-- ----------------------------
-- Primary Key structure for table permission
-- ----------------------------
ALTER TABLE "public"."permission" ADD CONSTRAINT "permission_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table project
-- ----------------------------
CREATE INDEX "project_workspace_id_idx" ON "public"."project" USING btree (
  "workspace_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table project
-- ----------------------------
ALTER TABLE "public"."project" ADD CONSTRAINT "project_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table prompt
-- ----------------------------
CREATE INDEX "prompt_brand_id_idx" ON "public"."prompt" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table prompt
-- ----------------------------
ALTER TABLE "public"."prompt" ADD CONSTRAINT "prompt_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table prompt_run
-- ----------------------------
CREATE INDEX "prompt_run_collection_idx" ON "public"."prompt_run" USING btree (
  "collection_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "prompt_run_prompt_id_idx" ON "public"."prompt_run" USING btree (
  "prompt_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "prompt_run_ran_at_idx" ON "public"."prompt_run" USING btree (
  "ran_at" "pg_catalog"."timestamp_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table prompt_run
-- ----------------------------
ALTER TABLE "public"."prompt_run" ADD CONSTRAINT "prompt_run_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table role
-- ----------------------------
CREATE UNIQUE INDEX "role_name_idx" ON "public"."role" USING btree (
  "name" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table role
-- ----------------------------
ALTER TABLE "public"."role" ADD CONSTRAINT "role_code_key" UNIQUE ("code");

-- ----------------------------
-- Primary Key structure for table role
-- ----------------------------
ALTER TABLE "public"."role" ADD CONSTRAINT "role_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table role_menu
-- ----------------------------
CREATE INDEX "role_menu_menu_id_idx" ON "public"."role_menu" USING btree (
  "menu_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table role_menu
-- ----------------------------
ALTER TABLE "public"."role_menu" ADD CONSTRAINT "role_menu_pkey" PRIMARY KEY ("role_id", "menu_id");

-- ----------------------------
-- Indexes structure for table role_permission
-- ----------------------------
CREATE INDEX "role_permission_permission_id_idx" ON "public"."role_permission" USING btree (
  "permission_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table role_permission
-- ----------------------------
ALTER TABLE "public"."role_permission" ADD CONSTRAINT "role_permission_pkey" PRIMARY KEY ("role_id", "permission_id");

-- ----------------------------
-- Indexes structure for table session
-- ----------------------------
CREATE INDEX "session_expires_at_idx" ON "public"."session" USING btree (
  "expires_at" "pg_catalog"."timestamp_ops" ASC NULLS LAST
);
CREATE INDEX "session_user_id_idx" ON "public"."session" USING btree (
  "user_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table session
-- ----------------------------
ALTER TABLE "public"."session" ADD CONSTRAINT "session_token_key" UNIQUE ("token");

-- ----------------------------
-- Primary Key structure for table session
-- ----------------------------
ALTER TABLE "public"."session" ADD CONSTRAINT "session_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table source_profile
-- ----------------------------
CREATE INDEX "source_profile_brand_authority_idx" ON "public"."source_profile" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "authority" "pg_catalog"."int4_ops" ASC NULLS LAST
);
CREATE UNIQUE INDEX "source_profile_brand_domain_idx" ON "public"."source_profile" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "domain" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table source_profile
-- ----------------------------
ALTER TABLE "public"."source_profile" ADD CONSTRAINT "source_profile_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table user
-- ----------------------------
CREATE INDEX "user_email_verified_idx" ON "public"."user" USING btree (
  "email_verified" "pg_catalog"."bool_ops" ASC NULLS LAST
);
CREATE INDEX "user_role_idx" ON "public"."user" USING btree (
  "role" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table user
-- ----------------------------
ALTER TABLE "public"."user" ADD CONSTRAINT "user_email_key" UNIQUE ("email");

-- ----------------------------
-- Primary Key structure for table user
-- ----------------------------
ALTER TABLE "public"."user" ADD CONSTRAINT "user_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table user_role
-- ----------------------------
CREATE INDEX "user_role_role_id_idx" ON "public"."user_role" USING btree (
  "role_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table user_role
-- ----------------------------
ALTER TABLE "public"."user_role" ADD CONSTRAINT "user_role_pkey" PRIMARY KEY ("user_id", "role_id");

-- ----------------------------
-- Indexes structure for table verification
-- ----------------------------
CREATE INDEX "verification_expires_at_idx" ON "public"."verification" USING btree (
  "expires_at" "pg_catalog"."timestamp_ops" ASC NULLS LAST
);
CREATE INDEX "verification_identifier_idx" ON "public"."verification" USING btree (
  "identifier" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table verification
-- ----------------------------
ALTER TABLE "public"."verification" ADD CONSTRAINT "verification_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table visibility_snapshot
-- ----------------------------
CREATE INDEX "visibility_snapshot_brand_captured_idx" ON "public"."visibility_snapshot" USING btree (
  "brand_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "captured_at" "pg_catalog"."timestamp_ops" ASC NULLS LAST
);
CREATE INDEX "visibility_snapshot_collection_idx" ON "public"."visibility_snapshot" USING btree (
  "collection_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table visibility_snapshot
-- ----------------------------
ALTER TABLE "public"."visibility_snapshot" ADD CONSTRAINT "visibility_snapshot_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table waiting_list
-- ----------------------------
ALTER TABLE "public"."waiting_list" ADD CONSTRAINT "waiting_list_email_key" UNIQUE ("email");

-- ----------------------------
-- Primary Key structure for table waiting_list
-- ----------------------------
ALTER TABLE "public"."waiting_list" ADD CONSTRAINT "waiting_list_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table workspace
-- ----------------------------
CREATE INDEX "workspace_owner_id_idx" ON "public"."workspace" USING btree (
  "owner_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table workspace
-- ----------------------------
ALTER TABLE "public"."workspace" ADD CONSTRAINT "workspace_slug_key" UNIQUE ("slug");

-- ----------------------------
-- Primary Key structure for table workspace
-- ----------------------------
ALTER TABLE "public"."workspace" ADD CONSTRAINT "workspace_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table workspace_invitation
-- ----------------------------
CREATE INDEX "workspace_invitation_invitee_status_idx" ON "public"."workspace_invitation" USING btree (
  "invitee_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "status" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "workspace_invitation_workspace_idx" ON "public"."workspace_invitation" USING btree (
  "workspace_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table workspace_invitation
-- ----------------------------
ALTER TABLE "public"."workspace_invitation" ADD CONSTRAINT "workspace_invitation_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table workspace_member
-- ----------------------------
CREATE INDEX "workspace_member_user_id_idx" ON "public"."workspace_member" USING btree (
  "user_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE UNIQUE INDEX "workspace_member_workspace_user_idx" ON "public"."workspace_member" USING btree (
  "workspace_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST,
  "user_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table workspace_member
-- ----------------------------
ALTER TABLE "public"."workspace_member" ADD CONSTRAINT "workspace_member_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Foreign Keys structure for table account
-- ----------------------------
ALTER TABLE "public"."account" ADD CONSTRAINT "account_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table action_item
-- ----------------------------
ALTER TABLE "public"."action_item" ADD CONSTRAINT "action_item_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table answer_claim
-- ----------------------------
ALTER TABLE "public"."answer_claim" ADD CONSTRAINT "answer_claim_prompt_run_id_fkey" FOREIGN KEY ("prompt_run_id") REFERENCES "public"."prompt_run" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table archived_experiment
-- ----------------------------
ALTER TABLE "public"."archived_experiment" ADD CONSTRAINT "experiment_after_snapshot_id_fkey" FOREIGN KEY ("after_snapshot_id") REFERENCES "public"."visibility_snapshot" ("id") ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "public"."archived_experiment" ADD CONSTRAINT "experiment_before_snapshot_id_fkey" FOREIGN KEY ("before_snapshot_id") REFERENCES "public"."visibility_snapshot" ("id") ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "public"."archived_experiment" ADD CONSTRAINT "experiment_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table brand
-- ----------------------------
ALTER TABLE "public"."brand" ADD CONSTRAINT "brand_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table citation
-- ----------------------------
ALTER TABLE "public"."citation" ADD CONSTRAINT "citation_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."citation" ADD CONSTRAINT "citation_prompt_run_id_fkey" FOREIGN KEY ("prompt_run_id") REFERENCES "public"."prompt_run" ("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table collection_capture
-- ----------------------------
ALTER TABLE "public"."collection_capture" ADD CONSTRAINT "collection_capture_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table collection_schedule
-- ----------------------------
ALTER TABLE "public"."collection_schedule" ADD CONSTRAINT "collection_schedule_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."collection_schedule" ADD CONSTRAINT "collection_schedule_last_job_id_fkey" FOREIGN KEY ("last_job_id") REFERENCES "public"."captures" ("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table competitor
-- ----------------------------
ALTER TABLE "public"."competitor" ADD CONSTRAINT "competitor_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table competitor_monitor
-- ----------------------------
ALTER TABLE "public"."competitor_monitor" ADD CONSTRAINT "competitor_monitor_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table competitor_observation
-- ----------------------------
ALTER TABLE "public"."competitor_observation" ADD CONSTRAINT "competitor_observation_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "public"."collection_capture" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table content_optimization_draft
-- ----------------------------
ALTER TABLE "public"."content_optimization_draft" ADD CONSTRAINT "content_optimization_draft_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."content_optimization_draft" ADD CONSTRAINT "content_optimization_draft_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "public"."prompt" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table entity_fact
-- ----------------------------
ALTER TABLE "public"."entity_fact" ADD CONSTRAINT "entity_fact_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table menu
-- ----------------------------
ALTER TABLE "public"."menu" ADD CONSTRAINT "menu_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "public"."menu" ("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table notification
-- ----------------------------
ALTER TABLE "public"."notification" ADD CONSTRAINT "notification_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table observation_context
-- ----------------------------
ALTER TABLE "public"."observation_context" ADD CONSTRAINT "observation_context_prompt_run_id_fkey" FOREIGN KEY ("prompt_run_id") REFERENCES "public"."prompt_run" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table project
-- ----------------------------
ALTER TABLE "public"."project" ADD CONSTRAINT "project_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table prompt
-- ----------------------------
ALTER TABLE "public"."prompt" ADD CONSTRAINT "prompt_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table prompt_run
-- ----------------------------
ALTER TABLE "public"."prompt_run" ADD CONSTRAINT "prompt_run_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "public"."collection_capture" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."prompt_run" ADD CONSTRAINT "prompt_run_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "public"."prompt" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table role_menu
-- ----------------------------
ALTER TABLE "public"."role_menu" ADD CONSTRAINT "role_menu_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "public"."menu" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."role_menu" ADD CONSTRAINT "role_menu_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."role" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table role_permission
-- ----------------------------
ALTER TABLE "public"."role_permission" ADD CONSTRAINT "role_permission_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "public"."permission" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."role_permission" ADD CONSTRAINT "role_permission_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."role" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table session
-- ----------------------------
ALTER TABLE "public"."session" ADD CONSTRAINT "session_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table source_profile
-- ----------------------------
ALTER TABLE "public"."source_profile" ADD CONSTRAINT "source_profile_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table user_role
-- ----------------------------
ALTER TABLE "public"."user_role" ADD CONSTRAINT "user_role_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."role" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."user_role" ADD CONSTRAINT "user_role_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table visibility_snapshot
-- ----------------------------
ALTER TABLE "public"."visibility_snapshot" ADD CONSTRAINT "visibility_snapshot_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brand" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."visibility_snapshot" ADD CONSTRAINT "visibility_snapshot_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "public"."collection_capture" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table workspace
-- ----------------------------
ALTER TABLE "public"."workspace" ADD CONSTRAINT "workspace_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table workspace_invitation
-- ----------------------------
ALTER TABLE "public"."workspace_invitation" ADD CONSTRAINT "workspace_invitation_invited_by_id_fkey" FOREIGN KEY ("invited_by_id") REFERENCES "public"."user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."workspace_invitation" ADD CONSTRAINT "workspace_invitation_invitee_id_fkey" FOREIGN KEY ("invitee_id") REFERENCES "public"."user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."workspace_invitation" ADD CONSTRAINT "workspace_invitation_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table workspace_member
-- ----------------------------
ALTER TABLE "public"."workspace_member" ADD CONSTRAINT "workspace_member_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."workspace_member" ADD CONSTRAINT "workspace_member_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
