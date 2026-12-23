DROP INDEX "fallout_records_campaign_idx";--> statement-breakpoint
ALTER TABLE "fallout_records" ADD COLUMN "pocketed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- A campaign used to reuse its newest record of each kind for ever; two first clicks at once could add a spare that was never shown.
DELETE FROM "fallout_records" old USING "fallout_records" shown
WHERE shown."campaign_id" = old."campaign_id" AND shown."kind" = old."kind"
	AND (shown."created_at", shown."id") > (old."created_at", old."id");--> statement-breakpoint
-- What the screen shows now belongs to the cycle being played.
UPDATE "fallout_records" f SET "cycle_number" = c."cycle_number" FROM "campaigns" c WHERE c."id" = f."campaign_id";--> statement-breakpoint
CREATE UNIQUE INDEX "fallout_records_cycle_kind_uidx" ON "fallout_records" USING btree ("campaign_id","cycle_number","kind");
