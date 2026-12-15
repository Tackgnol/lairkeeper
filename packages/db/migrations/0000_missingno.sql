CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"is_anonymous" boolean DEFAULT false,
	"logto_sub" text,
	"preferred_username" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_abilities" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"calling_key" text NOT NULL,
	"core" boolean DEFAULT false NOT NULL,
	"grants" jsonb,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_actions" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"attribute_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_adventurer_classes" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_attributes" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_callings" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"calling_type" text NOT NULL,
	"tagline" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_cycle_steps" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"step_order" integer NOT NULL,
	"phase_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_downtime_activities" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_dungeon_themes" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"tagline" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_gods" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_minion_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_minion_upgrades" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_raid_goals" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_raid_plans" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_rooms" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"name_key" text NOT NULL,
	"tier" integer,
	"theme_key" text,
	"acts_as" text,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_rules_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"campaign_id" text,
	"category" text NOT NULL,
	"name_key" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "adventurers" (
	"id" text PRIMARY KEY NOT NULL,
	"invasion_id" text NOT NULL,
	"name" text NOT NULL,
	"class_key" text NOT NULL,
	"tier" integer DEFAULT 1 NOT NULL,
	"slashes" integer DEFAULT 0 NOT NULL,
	"traits_note" text DEFAULT '' NOT NULL,
	"gm_notes" text DEFAULT '' NOT NULL,
	"figure_file" text DEFAULT 'adv-knight.png' NOT NULL,
	"token_file" text DEFAULT 'atok-knight.png' NOT NULL,
	"position_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campaign_events" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"seq" bigint NOT NULL,
	"actor_member_id" text,
	"type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"visibility" text DEFAULT 'all' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"theme_key" text DEFAULT 'stronghold' NOT NULL,
	"dungeon_tier" integer DEFAULT 0 NOT NULL,
	"hoard_gold" integer DEFAULT 0 NOT NULL,
	"cycle_number" integer DEFAULT 1 NOT NULL,
	"current_cycle_step" integer DEFAULT 0 NOT NULL,
	"session_number" integer DEFAULT 1 NOT NULL,
	"join_code" text NOT NULL,
	"seq" bigint DEFAULT 0 NOT NULL,
	"players_vote_on_raids" boolean DEFAULT false NOT NULL,
	"starting_action_dots" integer DEFAULT 7 NOT NULL,
	"last_recovery_summary" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"imps_downtime_detail" text DEFAULT '' NOT NULL,
	"imps_trait" text DEFAULT 'Surly' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaigns_join_code_unique" UNIQUE("join_code")
);
--> statement-breakpoint
CREATE TABLE "character_abilities" (
	"id" text PRIMARY KEY NOT NULL,
	"character_id" text NOT NULL,
	"ability_key" text NOT NULL,
	"name" text NOT NULL,
	"effect" text NOT NULL,
	"core" boolean DEFAULT false NOT NULL,
	"expended" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "characters" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"member_id" text NOT NULL,
	"calling_key" text NOT NULL,
	"race" text NOT NULL,
	"name" text NOT NULL,
	"look" text DEFAULT '' NOT NULL,
	"impulse" text DEFAULT '' NOT NULL,
	"revelry" text DEFAULT '' NOT NULL,
	"vile_friend" text DEFAULT '' NOT NULL,
	"stress" integer DEFAULT 0 NOT NULL,
	"feral" boolean DEFAULT false NOT NULL,
	"hearts" integer DEFAULT 2 NOT NULL,
	"gold" integer DEFAULT 0 NOT NULL,
	"wicked_xp" integer DEFAULT 0 NOT NULL,
	"reckless_xp" integer DEFAULT 0 NOT NULL,
	"shocked_attribute" text,
	"bloodied" boolean DEFAULT false NOT NULL,
	"dead" boolean DEFAULT false NOT NULL,
	"calling_state" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"action_ratings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"gear" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"supply" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"downtime_activity" text,
	"downtime_detail" text DEFAULT '' NOT NULL,
	"downtime_done" boolean DEFAULT false NOT NULL,
	"portrait_file" text DEFAULT 'pc-grizzik.png' NOT NULL,
	"race_token_file" text DEFAULT 'tok-race-demon.png' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clocks" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_scope_id" text NOT NULL,
	"name" text NOT NULL,
	"subtitle" text DEFAULT '' NOT NULL,
	"size" integer DEFAULT 6 NOT NULL,
	"filled" integer DEFAULT 0 NOT NULL,
	"character_id" text,
	"faction_id" text,
	"campaign_id" text,
	"gm_only" boolean DEFAULT false NOT NULL,
	"icon_file" text,
	CONSTRAINT "clocks_exactly_one_owner_chk" CHECK (((CASE WHEN "clocks"."character_id" IS NOT NULL THEN 1 ELSE 0 END) + (CASE WHEN "clocks"."faction_id" IS NOT NULL THEN 1 ELSE 0 END) + (CASE WHEN "clocks"."campaign_id" IS NOT NULL THEN 1 ELSE 0 END)) = 1)
);
--> statement-breakpoint
CREATE TABLE "compel_marks" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"session_number" integer DEFAULT 1 NOT NULL,
	"character_id" text,
	"kind" text NOT NULL,
	"key" text NOT NULL,
	"marked" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dungeon_features" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"room_id" text NOT NULL,
	"kind" text NOT NULL,
	"tier" integer DEFAULT 1 NOT NULL,
	"description" text NOT NULL,
	"parts" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"duty_member_id" text,
	"times_used_this_invasion" integer DEFAULT 0 NOT NULL,
	"token_file" text DEFAULT 'tok-trap-1.png' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dungeon_rooms" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"room_key" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"effect" text DEFAULT '' NOT NULL,
	"level" integer DEFAULT 1 NOT NULL,
	"x" integer DEFAULT 0 NOT NULL,
	"y" integer DEFAULT 0 NOT NULL,
	"width" integer DEFAULT 120 NOT NULL,
	"height" integer DEFAULT 76 NOT NULL,
	"tilt" double precision DEFAULT 0 NOT NULL,
	"tier" integer DEFAULT 1 NOT NULL,
	"is_building" boolean DEFAULT false NOT NULL,
	"build_filled" integer DEFAULT 0 NOT NULL,
	"build_size" integer DEFAULT 0 NOT NULL,
	"atmospheric_traits" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"glyph_file" text DEFAULT 'tok-room-guard.png' NOT NULL,
	"expended_once_per_cycle" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "duty_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"invasion_id" text NOT NULL,
	"feature_id" text NOT NULL,
	"room_id" text NOT NULL,
	"member_id" text NOT NULL,
	"pool" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"mode" text,
	"result" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "factions" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"short_name" text NOT NULL,
	"alignment" text DEFAULT 'neutral' NOT NULL,
	"stance" text DEFAULT '' NOT NULL,
	"tier" integer DEFAULT 1 NOT NULL,
	"map_x" double precision DEFAULT 50 NOT NULL,
	"map_y" double precision DEFAULT 50 NOT NULL,
	"gm_note" text DEFAULT '' NOT NULL,
	"last_roll_dice" jsonb,
	"last_roll_kept_index" integer,
	"last_roll_ticks" integer
);
--> statement-breakpoint
CREATE TABLE "fallout_records" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"cycle_number" integer NOT NULL,
	"kind" text NOT NULL,
	"pool" integer DEFAULT 2 NOT NULL,
	"review_state" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"last_roll" jsonb,
	"severity" text,
	"note" text DEFAULT '' NOT NULL,
	"random_entry" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gm_notes" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"scope" text DEFAULT 'session' NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invasions" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"name" text NOT NULL,
	"subtitle" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"current_room_id" text,
	"visited_room_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"major_invasion_index" integer,
	"engagement_roll" jsonb,
	"log" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "major_invasions" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	"tier" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'planned' NOT NULL,
	"token_file" text
);
--> statement-breakpoint
CREATE TABLE "master_plan_steps" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"position" integer NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"is_final_goal" boolean DEFAULT false NOT NULL,
	"completed" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"auth_user_id" text NOT NULL,
	"role" text NOT NULL,
	"display_name" text NOT NULL,
	"colour" text DEFAULT '#7E1A14' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "minion_packs" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"owner_character_id" text,
	"room_id" text,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"count" integer DEFAULT 5 NOT NULL,
	"job_key" text DEFAULT 'marauders' NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"token_file" text DEFAULT 'mtok-goblin.png' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pocketed_fallouts" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"kind" text NOT NULL,
	"severity" text NOT NULL,
	"slot_index" integer NOT NULL,
	"held" boolean DEFAULT false NOT NULL,
	"note" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "raid_votes" (
	"id" text PRIMARY KEY NOT NULL,
	"raid_id" text NOT NULL,
	"member_id" text NOT NULL,
	"target_faction_id" text,
	"plan_key" text,
	"locked" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "raids" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"cycle_number" integer NOT NULL,
	"target_faction_id" text,
	"goal" text DEFAULT 'Acquire materials for a room' NOT NULL,
	"plan_key" text DEFAULT 'stealth' NOT NULL,
	"good_loot_sources" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'planning' NOT NULL,
	"loot_dice" integer DEFAULT 0 NOT NULL,
	"adventurers_taken_out" integer DEFAULT 0 NOT NULL,
	"setup_completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "room_links" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"from_room_id" text NOT NULL,
	"to_room_id" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adventurers" ADD CONSTRAINT "adventurers_invasion_id_invasions_id_fk" FOREIGN KEY ("invasion_id") REFERENCES "public"."invasions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_events" ADD CONSTRAINT "campaign_events_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_events" ADD CONSTRAINT "campaign_events_actor_member_id_members_id_fk" FOREIGN KEY ("actor_member_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "character_abilities" ADD CONSTRAINT "character_abilities_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clocks" ADD CONSTRAINT "clocks_campaign_scope_id_campaigns_id_fk" FOREIGN KEY ("campaign_scope_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clocks" ADD CONSTRAINT "clocks_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clocks" ADD CONSTRAINT "clocks_faction_id_factions_id_fk" FOREIGN KEY ("faction_id") REFERENCES "public"."factions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clocks" ADD CONSTRAINT "clocks_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compel_marks" ADD CONSTRAINT "compel_marks_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compel_marks" ADD CONSTRAINT "compel_marks_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dungeon_features" ADD CONSTRAINT "dungeon_features_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dungeon_features" ADD CONSTRAINT "dungeon_features_room_id_dungeon_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."dungeon_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dungeon_features" ADD CONSTRAINT "dungeon_features_duty_member_id_members_id_fk" FOREIGN KEY ("duty_member_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dungeon_rooms" ADD CONSTRAINT "dungeon_rooms_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duty_requests" ADD CONSTRAINT "duty_requests_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duty_requests" ADD CONSTRAINT "duty_requests_invasion_id_invasions_id_fk" FOREIGN KEY ("invasion_id") REFERENCES "public"."invasions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duty_requests" ADD CONSTRAINT "duty_requests_feature_id_dungeon_features_id_fk" FOREIGN KEY ("feature_id") REFERENCES "public"."dungeon_features"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duty_requests" ADD CONSTRAINT "duty_requests_room_id_dungeon_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."dungeon_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duty_requests" ADD CONSTRAINT "duty_requests_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "factions" ADD CONSTRAINT "factions_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fallout_records" ADD CONSTRAINT "fallout_records_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gm_notes" ADD CONSTRAINT "gm_notes_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invasions" ADD CONSTRAINT "invasions_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invasions" ADD CONSTRAINT "invasions_current_room_id_dungeon_rooms_id_fk" FOREIGN KEY ("current_room_id") REFERENCES "public"."dungeon_rooms"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "major_invasions" ADD CONSTRAINT "major_invasions_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "master_plan_steps" ADD CONSTRAINT "master_plan_steps_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "minion_packs" ADD CONSTRAINT "minion_packs_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "minion_packs" ADD CONSTRAINT "minion_packs_owner_character_id_characters_id_fk" FOREIGN KEY ("owner_character_id") REFERENCES "public"."characters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "minion_packs" ADD CONSTRAINT "minion_packs_room_id_dungeon_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."dungeon_rooms"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pocketed_fallouts" ADD CONSTRAINT "pocketed_fallouts_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raid_votes" ADD CONSTRAINT "raid_votes_raid_id_raids_id_fk" FOREIGN KEY ("raid_id") REFERENCES "public"."raids"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raid_votes" ADD CONSTRAINT "raid_votes_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raid_votes" ADD CONSTRAINT "raid_votes_target_faction_id_factions_id_fk" FOREIGN KEY ("target_faction_id") REFERENCES "public"."factions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raids" ADD CONSTRAINT "raids_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raids" ADD CONSTRAINT "raids_target_faction_id_factions_id_fk" FOREIGN KEY ("target_faction_id") REFERENCES "public"."factions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_links" ADD CONSTRAINT "room_links_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_links" ADD CONSTRAINT "room_links_from_room_id_dungeon_rooms_id_fk" FOREIGN KEY ("from_room_id") REFERENCES "public"."dungeon_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_links" ADD CONSTRAINT "room_links_to_room_id_dungeon_rooms_id_fk" FOREIGN KEY ("to_room_id") REFERENCES "public"."dungeon_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ref_abilities_key_campaign_uidx" ON "ref_abilities" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_actions_key_campaign_uidx" ON "ref_actions" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_adventurer_classes_key_campaign_uidx" ON "ref_adventurer_classes" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_attributes_key_campaign_uidx" ON "ref_attributes" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_callings_key_campaign_uidx" ON "ref_callings" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_cycle_steps_key_campaign_uidx" ON "ref_cycle_steps" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_downtime_activities_key_campaign_uidx" ON "ref_downtime_activities" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_dungeon_themes_key_campaign_uidx" ON "ref_dungeon_themes" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_gods_key_campaign_uidx" ON "ref_gods" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_minion_jobs_key_campaign_uidx" ON "ref_minion_jobs" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_minion_upgrades_key_campaign_uidx" ON "ref_minion_upgrades" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_raid_goals_key_campaign_uidx" ON "ref_raid_goals" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_raid_plans_key_campaign_uidx" ON "ref_raid_plans" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_rooms_key_campaign_uidx" ON "ref_rooms" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_rules_documents_key_campaign_uidx" ON "ref_rules_documents" USING btree ("key","campaign_id");--> statement-breakpoint
CREATE INDEX "adventurers_invasion_idx" ON "adventurers" USING btree ("invasion_id");--> statement-breakpoint
CREATE UNIQUE INDEX "campaign_events_campaign_seq_uidx" ON "campaign_events" USING btree ("campaign_id","seq");--> statement-breakpoint
CREATE INDEX "character_abilities_character_idx" ON "character_abilities" USING btree ("character_id");--> statement-breakpoint
CREATE INDEX "characters_campaign_idx" ON "characters" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "characters_member_idx" ON "characters" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "clocks_scope_idx" ON "clocks" USING btree ("campaign_scope_id");--> statement-breakpoint
CREATE INDEX "clocks_character_idx" ON "clocks" USING btree ("character_id");--> statement-breakpoint
CREATE INDEX "clocks_faction_idx" ON "clocks" USING btree ("faction_id");--> statement-breakpoint
CREATE INDEX "clocks_campaign_idx" ON "clocks" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "compel_marks_campaign_idx" ON "compel_marks" USING btree ("campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "compel_marks_unique_uidx" ON "compel_marks" USING btree ("campaign_id","session_number","kind","key");--> statement-breakpoint
CREATE INDEX "dungeon_features_campaign_idx" ON "dungeon_features" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "dungeon_features_room_idx" ON "dungeon_features" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "dungeon_features_duty_idx" ON "dungeon_features" USING btree ("duty_member_id");--> statement-breakpoint
CREATE INDEX "dungeon_rooms_campaign_idx" ON "dungeon_rooms" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "duty_requests_campaign_idx" ON "duty_requests" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "duty_requests_member_idx" ON "duty_requests" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "duty_requests_invasion_idx" ON "duty_requests" USING btree ("invasion_id");--> statement-breakpoint
CREATE INDEX "factions_campaign_idx" ON "factions" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "fallout_records_campaign_idx" ON "fallout_records" USING btree ("campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gm_notes_campaign_scope_uidx" ON "gm_notes" USING btree ("campaign_id","scope");--> statement-breakpoint
CREATE INDEX "invasions_campaign_idx" ON "invasions" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "major_invasions_campaign_idx" ON "major_invasions" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "master_plan_steps_campaign_idx" ON "master_plan_steps" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "members_campaign_idx" ON "members" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "members_auth_user_idx" ON "members" USING btree ("auth_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "members_campaign_user_uidx" ON "members" USING btree ("campaign_id","auth_user_id");--> statement-breakpoint
CREATE INDEX "minion_packs_campaign_idx" ON "minion_packs" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "minion_packs_owner_idx" ON "minion_packs" USING btree ("owner_character_id");--> statement-breakpoint
CREATE INDEX "minion_packs_room_idx" ON "minion_packs" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "pocketed_fallouts_campaign_idx" ON "pocketed_fallouts" USING btree ("campaign_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pocketed_fallouts_slot_uidx" ON "pocketed_fallouts" USING btree ("campaign_id","kind","severity","slot_index");--> statement-breakpoint
CREATE INDEX "raid_votes_raid_idx" ON "raid_votes" USING btree ("raid_id");--> statement-breakpoint
CREATE UNIQUE INDEX "raid_votes_raid_member_uidx" ON "raid_votes" USING btree ("raid_id","member_id");--> statement-breakpoint
CREATE INDEX "raids_campaign_idx" ON "raids" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "raids_target_idx" ON "raids" USING btree ("target_faction_id");--> statement-breakpoint
CREATE INDEX "room_links_campaign_idx" ON "room_links" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "room_links_from_idx" ON "room_links" USING btree ("from_room_id");--> statement-breakpoint
CREATE INDEX "room_links_to_idx" ON "room_links" USING btree ("to_room_id");