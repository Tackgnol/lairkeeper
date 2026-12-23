ALTER TABLE "characters" ADD COLUMN "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
UPDATE "characters" SET "active" = false WHERE "dead";--> statement-breakpoint
-- A double click could give a member several living characters. The oldest is the one their screens show; the GM can swap it.
UPDATE "characters" spare SET "active" = false FROM "characters" kept
WHERE kept."member_id" = spare."member_id" AND kept."active"
	AND (kept."created_at", kept."id") < (spare."created_at", spare."id");--> statement-breakpoint
ALTER TABLE "characters" DROP COLUMN "dead";--> statement-breakpoint
CREATE UNIQUE INDEX "characters_active_member_uidx" ON "characters" USING btree ("member_id") WHERE "characters"."active";
