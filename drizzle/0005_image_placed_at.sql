ALTER TABLE "article_images" ADD COLUMN "placed_at" timestamp with time zone;--> statement-breakpoint
-- Existing uploads are all older than the pending window, so marking them placed changes no count.
UPDATE "article_images" SET "placed_at" = "created_at";
