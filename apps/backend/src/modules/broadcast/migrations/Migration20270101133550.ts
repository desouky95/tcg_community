import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20270101133550 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "broadcast" ("id" text not null, "status" text check ("status" in ('draft', 'sending', 'sent', 'failed')) not null default 'draft', "content" jsonb not null, "customer_ids" jsonb not null, "recipient_count" integer null, "resend_broadcast_id" text null, "error" text null, "sent_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "broadcast_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_broadcast_deleted_at" ON "broadcast" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "broadcast" cascade;`);
  }

}
