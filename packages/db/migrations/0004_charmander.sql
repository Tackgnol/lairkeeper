DROP INDEX "fallout_records_campaign_idx";--> statement-breakpoint
ALTER TABLE "fallout_records" ADD COLUMN "pocketed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- A campaign used to reuse its newest record of each kind for ever; two first clicks at once could add a spare that was never shown.
DELETE FROM "fallout_records" old USING "fallout_records" shown
WHERE shown."campaign_id" = old."campaign_id" AND shown."kind" = old."kind"
	AND (shown."created_at", shown."id") > (old."created_at", old."id");--> statement-breakpoint
-- What the screen shows now belongs to the cycle being played.
UPDATE "fallout_records" f SET "cycle_number" = c."cycle_number" FROM "campaigns" c WHERE c."id" = f."campaign_id";--> statement-breakpoint
-- Pocketing events name a slot but not a record. A slot still held since this cycle began counts as this cycle's
-- fallout; a guess that is wrong costs the GM one click on the GM screen, not a second slot for one outcome.
UPDATE "fallout_records" f SET "pocketed" = true WHERE EXISTS (
	SELECT 1 FROM "pocketed_fallouts" p
	JOIN "campaign_events" e ON e."campaign_id" = p."campaign_id" AND e."type" = 'fallout.pocketed'
		AND e."payload" @> jsonb_build_object('kind', p."kind", 'severity', p."severity", 'slotIndex', p."slot_index", 'pocketed', true)
	WHERE p."campaign_id" = f."campaign_id" AND p."kind" = f."kind" AND p."held"
		AND e."seq" > COALESCE((
			SELECT min(s."seq") FROM "campaign_events" s
			WHERE s."campaign_id" = f."campaign_id" AND s."type" = 'cycle.step_advanced'
				AND s."payload" @> jsonb_build_object('cycleNumber', f."cycle_number", 'step', 0)
		), 0)
);--> statement-breakpoint
CREATE UNIQUE INDEX "fallout_records_cycle_kind_uidx" ON "fallout_records" USING btree ("campaign_id","cycle_number","kind");
