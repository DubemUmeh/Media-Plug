ALTER TABLE "messages" ADD COLUMN "read_by_customer_at" timestamp;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "read_by_admin_at" timestamp;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "deleted_by_customer_at" timestamp;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "deleted_by_admin_at" timestamp;