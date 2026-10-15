ALTER TABLE "article_shares" ADD COLUMN "email_status" text;--> statement-breakpoint
ALTER TABLE "article_shares" ADD COLUMN "emailed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "article_shares" ADD CONSTRAINT "shares_email_status" CHECK ("article_shares"."email_status" in ('sent','failed'));--> statement-breakpoint
UPDATE "article_shares" AS s
SET "email_status" = CASE WHEN d."state" = 'accepted' THEN 'sent' ELSE 'failed' END,
  "emailed_at" = coalesce(d."last_attempt_at", d."created_at")
FROM (
  SELECT DISTINCT ON ("share_id") "share_id", "state", "last_attempt_at", "created_at"
  FROM "email_deliveries"
  ORDER BY "share_id", "created_at" DESC, "id" DESC
) AS d
WHERE d."share_id" = s."id";--> statement-breakpoint
DROP TABLE "email_deliveries" CASCADE;
