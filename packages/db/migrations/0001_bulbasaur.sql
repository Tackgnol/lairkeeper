ALTER TABLE "raids" ADD COLUMN "kind" text DEFAULT 'ordinary' NOT NULL;--> statement-breakpoint
ALTER TABLE "raids" ADD COLUMN "succeeded" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "raids" ADD COLUMN "tier_raise_pending" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Raids resolved before kinds existed all counted as the setup for a pillage.
UPDATE "raids" SET "kind" = 'setup', "succeeded" = true WHERE "setup_completed" AND "status" = 'resolved';--> statement-breakpoint
-- An open raid could carry the flag from a resolved raid it overwrote; restore that setup raid as history.
INSERT INTO "raids" ("id", "campaign_id", "cycle_number", "status", "kind", "succeeded", "created_at")
SELECT DISTINCT ON (r."campaign_id") gen_random_uuid()::text, r."campaign_id", r."cycle_number", 'resolved', 'setup', true, r."created_at" - interval '1 second'
FROM "raids" r
WHERE r."setup_completed" AND r."status" <> 'resolved' AND NOT EXISTS (
	SELECT 1 FROM "raids" s WHERE s."campaign_id" = r."campaign_id" AND s."kind" = 'setup'
)
ORDER BY r."campaign_id", r."created_at";
