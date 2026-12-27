ALTER TABLE "imports" ALTER COLUMN "stats" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "imports" ADD COLUMN "headings" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "imports" ADD COLUMN "suggestions" jsonb DEFAULT '{}'::jsonb NOT NULL;