CREATE TABLE "article_documents" (
	"article_id" uuid PRIMARY KEY NOT NULL,
	"content" jsonb NOT NULL,
	"content_text" text DEFAULT '' NOT NULL,
	"excerpt" text DEFAULT '' NOT NULL,
	CONSTRAINT "article_documents_root" CHECK (jsonb_typeof("article_documents"."content") = 'object' and "article_documents"."content"->>'type' = 'doc'),
	CONSTRAINT "article_documents_size" CHECK (octet_length("article_documents"."content"::text) <= 262144)
);
--> statement-breakpoint
CREATE TABLE "articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"title" text DEFAULT 'Untitled' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"document_mode" text DEFAULT 'local' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "articles_title_length" CHECK (char_length("articles"."title") between 1 and 200),
	CONSTRAINT "articles_revision_positive" CHECK ("articles"."revision" > 0),
	CONSTRAINT "articles_document_mode" CHECK ("articles"."document_mode" in ('local', 'collaborative'))
);
--> statement-breakpoint
ALTER TABLE "article_documents" ADD CONSTRAINT "article_documents_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "articles" ADD CONSTRAINT "articles_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "articles_owner_updated_idx" ON "articles" USING btree ("owner_id","updated_at","id");--> statement-breakpoint
CREATE INDEX "articles_owner_created_idx" ON "articles" USING btree ("owner_id","created_at","id");