-- Asking for a roll used to add a request every time. Keep the first one, whose dice were fixed when the
-- defense was sprung, and close the rest along with any left waiting by an invasion that has ended.
UPDATE "duty_requests" d SET "status" = 'cancelled'
WHERE d."status" = 'pending' AND (
	EXISTS (SELECT 1 FROM "invasions" i WHERE i."id" = d."invasion_id" AND NOT i."active")
	OR EXISTS (
		SELECT 1 FROM "duty_requests" e
		WHERE e."invasion_id" = d."invasion_id" AND e."feature_id" = d."feature_id" AND e."status" = 'pending'
			AND (e."created_at", e."id") < (d."created_at", d."id")
	)
);--> statement-breakpoint
CREATE UNIQUE INDEX "duty_requests_waiting_uidx" ON "duty_requests" USING btree ("invasion_id","feature_id") WHERE "duty_requests"."status" = 'pending';
