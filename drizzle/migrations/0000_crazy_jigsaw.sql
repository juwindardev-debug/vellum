CREATE TYPE "public"."approval_action" AS ENUM('submitted', 'approved', 'rejected', 'returned', 'commented');--> statement-breakpoint
CREATE TYPE "public"."approval_status" AS ENUM('pending', 'approved', 'rejected', 'returned');--> statement-breakpoint
CREATE TYPE "public"."audit_result" AS ENUM('success', 'pending', 'denied', 'failed');--> statement-breakpoint
CREATE TYPE "public"."document_status" AS ENUM('current', 'expiring_soon', 'expired', 'in_review', 'archived');--> statement-breakpoint
CREATE TYPE "public"."entity_status" AS ENUM('active', 'dormant');--> statement-breakpoint
CREATE TYPE "public"."invitation_status" AS ENUM('pending', 'accepted', 'revoked', 'expired');--> statement-breakpoint
CREATE TYPE "public"."membership_status" AS ENUM('active', 'invited', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."obligation_status" AS ENUM('open', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."ownership_type" AS ENUM('direct', 'indirect');--> statement-breakpoint
CREATE TYPE "public"."priority" AS ENUM('high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "public"."relationship_type" AS ENUM('ordinary_shares', 'preference_shares', 'beneficial', 'trust');--> statement-breakpoint
CREATE TYPE "public"."task_status" AS ENUM('not_started', 'in_progress', 'blocked', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."upload_status" AS ENUM('none', 'pending_review', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('verified', 'needs_review', 'stale');--> statement-breakpoint
CREATE TABLE "approval_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"approval_id" uuid NOT NULL,
	"action" "approval_action" NOT NULL,
	"actor_user_id" text,
	"actor_name" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approval_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"approval_id" uuid NOT NULL,
	"field" text NOT NULL,
	"before" text DEFAULT '' NOT NULL,
	"proposed" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approval_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"title" text NOT NULL,
	"change_type" text NOT NULL,
	"status" "approval_status" DEFAULT 'pending' NOT NULL,
	"priority" "priority" DEFAULT 'medium' NOT NULL,
	"requester_user_id" text NOT NULL,
	"requester_name" text NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decision_deadline" date,
	"entity_id" uuid,
	"asset_id" uuid,
	"document_id" uuid,
	"reason" text DEFAULT '' NOT NULL,
	"reviewer_guidance" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"decided_by_user_id" text,
	"decided_by_name" text,
	"decided_at" timestamp with time zone,
	"decision_note" text,
	CONSTRAINT "uq_approvals_ws_id" UNIQUE("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "asset_valuations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"asset_id" uuid NOT NULL,
	"date" date NOT NULL,
	"value" numeric(20, 2) NOT NULL,
	"source" text DEFAULT '' NOT NULL,
	"status" "verification_status" DEFAULT 'verified' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"entity_id" uuid NOT NULL,
	"reported_value" numeric(20, 2) NOT NULL,
	"currency" char(3) DEFAULT 'IDR' NOT NULL,
	"valuation_date" date NOT NULL,
	"valuation_source" text DEFAULT '' NOT NULL,
	"verification" "verification_status" DEFAULT 'verified' NOT NULL,
	"ownership_percent" numeric(7, 4) DEFAULT '100' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text,
	"updated_by" text,
	"archived_at" timestamp with time zone,
	CONSTRAINT "uq_assets_ws_id" UNIQUE("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" bigserial NOT NULL,
	"workspace_id" uuid NOT NULL,
	"actor_user_id" text,
	"actor_name" text DEFAULT '' NOT NULL,
	"actor_role" text DEFAULT '' NOT NULL,
	"category" text NOT NULL,
	"action" text NOT NULL,
	"target_type" text DEFAULT '' NOT NULL,
	"target_id" text DEFAULT '' NOT NULL,
	"target_name" text DEFAULT '' NOT NULL,
	"entity_id" uuid,
	"summary" text DEFAULT '' NOT NULL,
	"result" "audit_result" DEFAULT 'success' NOT NULL,
	"context" text DEFAULT '' NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_access_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"user_id" text,
	"action" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"version_label" text NOT NULL,
	"recorded_date" date NOT NULL,
	"recorded_by" text DEFAULT '' NOT NULL,
	"change_summary" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'current' NOT NULL,
	"object_key" text,
	"content_type" text,
	"byte_size" integer,
	"sha256" text,
	"verification_status" "upload_status" DEFAULT 'none' NOT NULL,
	"uploaded_at" timestamp with time zone,
	CONSTRAINT "uq_document_versions_ws_id" UNIQUE("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"type" text NOT NULL,
	"file_name" text NOT NULL,
	"file_extension" text DEFAULT 'PDF' NOT NULL,
	"size_label" text DEFAULT '' NOT NULL,
	"version_label" text DEFAULT 'v1' NOT NULL,
	"entity_id" uuid,
	"asset_id" uuid,
	"issue_date" date NOT NULL,
	"expiry_date" date,
	"recorded_date" date NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" "document_status" DEFAULT 'current' NOT NULL,
	"classification" text DEFAULT 'Internal' NOT NULL,
	"access_scope_label" text DEFAULT '' NOT NULL,
	"owner" text DEFAULT '' NOT NULL,
	"source_label" text DEFAULT '' NOT NULL,
	"has_synthetic_preview" boolean DEFAULT true NOT NULL,
	"preview_kind" text DEFAULT 'generic' NOT NULL,
	"object_key" text,
	"upload_status" "upload_status" DEFAULT 'none' NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "uq_documents_ws_id" UNIQUE("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "entity_history_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"entity_id" uuid NOT NULL,
	"date" date NOT NULL,
	"actor" text NOT NULL,
	"summary" text NOT NULL,
	"kind" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "legal_entities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"name" text NOT NULL,
	"legal_name" text NOT NULL,
	"type" text NOT NULL,
	"ownership_type" "ownership_type" DEFAULT 'direct' NOT NULL,
	"ownership_percent" numeric(7, 4) DEFAULT '0' NOT NULL,
	"parent_id" uuid,
	"jurisdiction" text NOT NULL,
	"registration_ref" text NOT NULL,
	"incorporation_date" date NOT NULL,
	"status" "entity_status" DEFAULT 'active' NOT NULL,
	"primary_contact" text DEFAULT '' NOT NULL,
	"currency" char(3) DEFAULT 'IDR' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text,
	"updated_by" text,
	"archived_at" timestamp with time zone,
	CONSTRAINT "uq_legal_entities_ws_id" UNIQUE("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "liabilities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"name" text NOT NULL,
	"entity_id" uuid,
	"amount" numeric(20, 2) NOT NULL,
	"currency" char(3) DEFAULT 'IDR' NOT NULL,
	"as_of" date NOT NULL,
	"source" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "operational_obligations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT '' NOT NULL,
	"entity_id" uuid,
	"asset_id" uuid,
	"document_id" uuid,
	"owner" text DEFAULT '' NOT NULL,
	"due_date" date NOT NULL,
	"reminder_lead_days" integer DEFAULT 30 NOT NULL,
	"status" "obligation_status" DEFAULT 'open' NOT NULL,
	"priority" "priority" DEFAULT 'medium' NOT NULL,
	"source_ref" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_obligations_ws_id" UNIQUE("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "operational_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"status" "task_status" DEFAULT 'not_started' NOT NULL,
	"priority" "priority" DEFAULT 'medium' NOT NULL,
	"category" text DEFAULT '' NOT NULL,
	"assignee" text DEFAULT '' NOT NULL,
	"entity_id" uuid,
	"asset_id" uuid,
	"document_id" uuid,
	"due_date" date NOT NULL,
	"activity" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text,
	"updated_by" text,
	CONSTRAINT "uq_tasks_ws_id" UNIQUE("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "owner_parties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"type" text DEFAULT 'individual' NOT NULL,
	"display_name" text NOT NULL,
	"role" text DEFAULT '' NOT NULL,
	"jurisdiction" text DEFAULT '' NOT NULL,
	CONSTRAINT "uq_owner_parties_ws_id" UNIQUE("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "ownership_relationships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"owner_party_id" uuid NOT NULL,
	"owner_party_type" text DEFAULT 'entity' NOT NULL,
	"owned_entity_id" uuid NOT NULL,
	"direct_percent" numeric(7, 4) NOT NULL,
	"relationship_type" "relationship_type" DEFAULT 'ordinary_shares' NOT NULL,
	"effective_from" date NOT NULL,
	"effective_to" date,
	"verification" "verification_status" DEFAULT 'verified' NOT NULL,
	CONSTRAINT "uq_ownership_ws_id" UNIQUE("workspace_id","id")
);
--> statement-breakpoint
CREATE TABLE "report_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"report_id" text NOT NULL,
	"filters" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"generated_by_user_id" text,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"row_count" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "role_permissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"permission" text NOT NULL,
	CONSTRAINT "uq_role_permissions" UNIQUE("workspace_id","role_id","permission")
);
--> statement-breakpoint
CREATE TABLE "workspace_invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"email" text NOT NULL,
	"role_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"status" "invitation_status" DEFAULT 'pending' NOT NULL,
	"invited_by_user_id" text,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"accepted_at" timestamp with time zone,
	CONSTRAINT "uq_invitations_token_hash" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "workspace_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"user_id" text,
	"role_id" uuid NOT NULL,
	"display_name" text NOT NULL,
	"email" text NOT NULL,
	"status" "membership_status" DEFAULT 'active' NOT NULL,
	"mfa" boolean DEFAULT false NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_active_at" timestamp with time zone,
	CONSTRAINT "uq_memberships_ws_user" UNIQUE("workspace_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "workspace_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"is_system" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_workspace_roles_ws_id" UNIQUE("workspace_id","id"),
	CONSTRAINT "uq_workspace_roles_ws_key" UNIQUE("workspace_id","key")
);
--> statement-breakpoint
CREATE TABLE "workspace_settings" (
	"workspace_id" uuid PRIMARY KEY NOT NULL,
	"as_of_date" date NOT NULL,
	"data_freshness" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"legal_name" text NOT NULL,
	"descriptor" text DEFAULT 'Private Office Workspace' NOT NULL,
	"region" text DEFAULT 'Asia Pacific / Singapore' NOT NULL,
	"plan" text DEFAULT 'Private Office (demonstration)' NOT NULL,
	"reporting_currency" char(3) DEFAULT 'IDR' NOT NULL,
	"data_residency" text DEFAULT 'ap-southeast (demonstration)' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "approval_actions" ADD CONSTRAINT "fk_approval_actions_request" FOREIGN KEY ("workspace_id","approval_id") REFERENCES "public"."approval_requests"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_changes" ADD CONSTRAINT "fk_approval_changes_request" FOREIGN KEY ("workspace_id","approval_id") REFERENCES "public"."approval_requests"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_requests" ADD CONSTRAINT "fk_approvals_entity" FOREIGN KEY ("workspace_id","entity_id") REFERENCES "public"."legal_entities"("workspace_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_valuations" ADD CONSTRAINT "asset_valuations_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_valuations" ADD CONSTRAINT "fk_valuations_asset" FOREIGN KEY ("workspace_id","asset_id") REFERENCES "public"."assets"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "assets_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "fk_assets_entity" FOREIGN KEY ("workspace_id","entity_id") REFERENCES "public"."legal_entities"("workspace_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_access_events" ADD CONSTRAINT "document_access_events_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_access_events" ADD CONSTRAINT "fk_document_access_document" FOREIGN KEY ("workspace_id","document_id") REFERENCES "public"."documents"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_versions" ADD CONSTRAINT "document_versions_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_versions" ADD CONSTRAINT "fk_document_versions_document" FOREIGN KEY ("workspace_id","document_id") REFERENCES "public"."documents"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "fk_documents_entity" FOREIGN KEY ("workspace_id","entity_id") REFERENCES "public"."legal_entities"("workspace_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "fk_documents_asset" FOREIGN KEY ("workspace_id","asset_id") REFERENCES "public"."assets"("workspace_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entity_history_events" ADD CONSTRAINT "entity_history_events_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entity_history_events" ADD CONSTRAINT "fk_entity_history_entity" FOREIGN KEY ("workspace_id","entity_id") REFERENCES "public"."legal_entities"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legal_entities" ADD CONSTRAINT "legal_entities_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "liabilities" ADD CONSTRAINT "liabilities_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operational_obligations" ADD CONSTRAINT "operational_obligations_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operational_obligations" ADD CONSTRAINT "fk_obligations_entity" FOREIGN KEY ("workspace_id","entity_id") REFERENCES "public"."legal_entities"("workspace_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operational_tasks" ADD CONSTRAINT "operational_tasks_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operational_tasks" ADD CONSTRAINT "fk_tasks_entity" FOREIGN KEY ("workspace_id","entity_id") REFERENCES "public"."legal_entities"("workspace_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "owner_parties" ADD CONSTRAINT "owner_parties_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_relationships" ADD CONSTRAINT "ownership_relationships_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_relationships" ADD CONSTRAINT "fk_ownership_owned_entity" FOREIGN KEY ("workspace_id","owned_entity_id") REFERENCES "public"."legal_entities"("workspace_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_runs" ADD CONSTRAINT "report_runs_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_permissions" ADD CONSTRAINT "fk_role_permissions_role" FOREIGN KEY ("workspace_id","role_id") REFERENCES "public"."workspace_roles"("workspace_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "workspace_invitations_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_invitations" ADD CONSTRAINT "fk_invitations_role" FOREIGN KEY ("workspace_id","role_id") REFERENCES "public"."workspace_roles"("workspace_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_memberships" ADD CONSTRAINT "workspace_memberships_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_memberships" ADD CONSTRAINT "fk_memberships_role" FOREIGN KEY ("workspace_id","role_id") REFERENCES "public"."workspace_roles"("workspace_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_roles" ADD CONSTRAINT "workspace_roles_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_settings" ADD CONSTRAINT "workspace_settings_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_approval_actions_ws_apv" ON "approval_actions" USING btree ("workspace_id","approval_id");--> statement-breakpoint
CREATE INDEX "ix_approval_changes_ws_apv" ON "approval_changes" USING btree ("workspace_id","approval_id");--> statement-breakpoint
CREATE INDEX "ix_approvals_ws" ON "approval_requests" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_approvals_status" ON "approval_requests" USING btree ("workspace_id","status");--> statement-breakpoint
CREATE INDEX "ix_valuations_ws_asset" ON "asset_valuations" USING btree ("workspace_id","asset_id");--> statement-breakpoint
CREATE INDEX "ix_assets_ws" ON "assets" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_assets_entity" ON "assets" USING btree ("workspace_id","entity_id");--> statement-breakpoint
CREATE INDEX "ix_audit_events_ws" ON "audit_events" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_audit_events_ws_at" ON "audit_events" USING btree ("workspace_id","at");--> statement-breakpoint
CREATE INDEX "ix_audit_events_category" ON "audit_events" USING btree ("workspace_id","category");--> statement-breakpoint
CREATE INDEX "ix_document_access_ws_doc" ON "document_access_events" USING btree ("workspace_id","document_id");--> statement-breakpoint
CREATE INDEX "ix_document_versions_ws_doc" ON "document_versions" USING btree ("workspace_id","document_id");--> statement-breakpoint
CREATE INDEX "ix_documents_ws" ON "documents" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_documents_entity" ON "documents" USING btree ("workspace_id","entity_id");--> statement-breakpoint
CREATE INDEX "ix_entity_history_ws" ON "entity_history_events" USING btree ("workspace_id","entity_id");--> statement-breakpoint
CREATE INDEX "ix_legal_entities_ws" ON "legal_entities" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_liabilities_ws" ON "liabilities" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_obligations_ws" ON "operational_obligations" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_tasks_ws" ON "operational_tasks" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_tasks_assignee" ON "operational_tasks" USING btree ("workspace_id","assignee");--> statement-breakpoint
CREATE INDEX "ix_owner_parties_ws" ON "owner_parties" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_ownership_ws" ON "ownership_relationships" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_ownership_owned" ON "ownership_relationships" USING btree ("workspace_id","owned_entity_id");--> statement-breakpoint
CREATE INDEX "ix_ownership_owner" ON "ownership_relationships" USING btree ("workspace_id","owner_party_id");--> statement-breakpoint
CREATE INDEX "ix_report_runs_ws" ON "report_runs" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_role_permissions_ws" ON "role_permissions" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_invitations_ws" ON "workspace_invitations" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_memberships_ws" ON "workspace_memberships" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ix_memberships_user" ON "workspace_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ix_workspace_roles_ws" ON "workspace_roles" USING btree ("workspace_id");